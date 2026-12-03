const { ObjectId } = require('mongodb');
const { obtenerDb } = require('../db');
const { alcanceCursos, escuelasDelDirector, esEditorCursos, esRevisorCursos } = require('../data/cursos-acceso');
const { filtrosCursos } = require('../data/cursos-filtros');
const { ErrorCurso, guardarCurso, aprobarCurso } = require('../data/cursos-escritura');

async function listar(req, res) {
    const db = await obtenerDb();
    const alcance = await alcanceCursos(db, req.usuario);
    if (!alcance) {
        return res.status(403).json({ mensaje: 'No tiene permiso para consultar cursos.' });
    }

    const condiciones = [alcance, filtrosCursos(req.query)];
    const revision = req.query.revision;
    if (revision === 'pendientes' || revision === 'aprobados') {
        if (!esRevisorCursos(req.usuario)) {
            return res.status(403).json({ mensaje: 'No tiene permiso para consultar la lista de revisión.' });
        }
        condiciones.push({ estadoElaboracion: revision === 'pendientes' ? 'pendienteRevision' : 'aprobado' });
    }
    if (req.usuario.rol !== 'vicerrectoria') {
        const estadoInactivo = await db.collection('estadosCurso').findOne(
            { claveSistema: 'inactivo' },
            { projection: { _id: 1 } }
        );
        if (estadoInactivo) condiciones.push({ estadoId: { $ne: estadoInactivo._id } });
    }

    const cursos = await db.collection('cursos')
        .find({ $and: condiciones })
        .sort({ creado: -1, _id: 1 })
        .toArray();

    res.json(cursos);
}

async function consultar(req, res) {
    if (!ObjectId.isValid(req.params.id)) {
        return res.status(400).json({ mensaje: 'El identificador del curso no es válido.' });
    }

    const db = await obtenerDb();
    const alcance = await alcanceCursos(db, req.usuario);
    if (!alcance) {
        return res.status(403).json({ mensaje: 'No tiene permiso para consultar cursos.' });
    }

    const id = { _id: new ObjectId(req.params.id) };
    const coleccion = db.collection('cursos');
    const curso = await coleccion.findOne({ $and: [id, alcance] });
    if (curso) return res.json(curso);

    const existe = await coleccion.findOne(id, { projection: { _id: 1 } });
    if (existe) {
        return res.status(403).json({ mensaje: 'No tiene permiso para consultar este curso.' });
    }

    res.status(404).json({ mensaje: 'El curso no existe.' });
}

async function catalogos(req, res) {
    const db = await obtenerDb();
    const usuario = req.usuario;
    const alcance = await alcanceCursos(db, usuario);
    if (!alcance) {
        return res.status(403).json({ mensaje: 'No tiene permiso para consultar cursos.' });
    }

    const filtros = {};
    let escuelasPropias = [];
    if (usuario.rol === 'director') {
        const asignaciones = await Promise.all([
            escuelasDelDirector(db, usuario),
            db.collection('cursos').distinct('escuelaId', alcance),
            db.collection('cursos').distinct('carreraIds', alcance)
        ]);
        const [propias, escuelasVisibles, carrerasVisibles] = asignaciones;
        escuelasPropias = propias;
        filtros.escuelas = { _id: { $in: [...escuelasPropias, ...escuelasVisibles] } };
        filtros.carreras = {
            $or: [
                { escuelaId: { $in: escuelasPropias } },
                { _id: { $in: carrerasVisibles } }
            ]
        };
    }

    const colecciones = {
        escuelas: {},
        carreras: { escuelaId: 1 },
        estadosCurso: { claveSistema: 1 },
        areasSEFIA: {},
        tematicas: {},
        metodologiasAprendizaje: {},
        nivelesComplejidad: {},
        casasCertificadoras: {}
    };
    const resultados = await Promise.all(Object.entries(colecciones).map(async ([nombre, campos]) => {
        const registros = await db.collection(nombre)
            .find(filtros[nombre] ?? {}, { projection: { nombre: 1, ...campos } })
            .sort({ nombre: 1, _id: 1 })
            .toArray();
        return [nombre, registros.map(({ _id, ...registro }) => ({ ...registro, id: String(_id) }))];
    }));

    const datos = Object.fromEntries(resultados);
    const escuelasEditables = usuario.rol === 'director'
        ? escuelasPropias.map(String)
        : esEditorCursos(usuario) ? datos.escuelas.map(escuela => escuela.id) : [];
    res.json({ ...datos, escuelasEditables });
}

async function guardar(req, res) {
    return responderEscritura(res, req.method === 'POST' ? 201 : 200,
        db => guardarCurso(db, req.usuario, req.body, req.params.id));
}

async function enviar(req, res) {
    return responderEscritura(res, 200,
        db => guardarCurso(db, req.usuario, req.body ?? {}, req.params.id, { enviarRevision: true }));
}

async function corregir(req, res) {
    return responderEscritura(res, 200,
        db => guardarCurso(db, req.usuario, req.body, req.params.id, { corregirRevision: true }));
}

async function aprobar(req, res) {
    return responderEscritura(res, 200,
        db => aprobarCurso(db, req.usuario, req.params.id, req.body?.actualizado));
}

async function responderEscritura(res, estado, escribir) {
    try {
        const curso = await escribir(await obtenerDb());
        res.status(estado).json(curso);
    } catch (error) {
        if (!(error instanceof ErrorCurso)) throw error;
        res.status(error.status).json({ mensaje: error.message, campo: error.campo, errores: error.errores });
    }
}

module.exports = { listar, consultar, catalogos, guardar, enviar, corregir, aprobar };
