const { ObjectId } = require('mongodb');
const { obtenerDb } = require('../db');

const normalizarCodigo = codigo => String(codigo).replace(/^0+(?=\d)/, '');
const normalizarNombre = nombre => nombre.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');

function asegurarIndicesCatalogo(coleccion) {
    return Promise.all(['codigoNormalizado', 'nombreNormalizado'].map(campo =>
        coleccion.createIndex({ [campo]: 1 }, {
            unique: true,
            partialFilterExpression: { [campo]: { $type: 'string' } }
        })
    ));
}

function crearControladorCatalogo({
    nombreColeccion,
    recurso,
    campoCurso,
    camposAdicionales = {},
    camposLectura = [],
    completarDatos,
    articulo = 'la',
    codigoValido = codigo => /^\d+$/.test(codigo),
    mensajeCodigo = 'Ingrese un código numérico válido.',
    normalizarCodigoCatalogo = normalizarCodigo,
    validarEliminacion
}) {
    const femenino = articulo === 'la';
    const campoReferencia = campoCurso + 'Id';
    const errores = {
        codigo: mensajeCodigo,
        nombre: 'El nombre es obligatorio.',
        ...camposAdicionales
    };
    const camposPublicos = Object.fromEntries([...Object.keys(errores), ...camposLectura].map(campo => [campo, 1]));
    const inexistente = articulo[0].toUpperCase() + articulo.slice(1) + ' ' + recurso +
        (femenino ? ' seleccionada' : ' seleccionado') + ' no existe.';
    const idInvalido = 'El identificador de ' + articulo + ' ' + recurso + ' no es válido.';
    const vinculada = 'No se puede eliminar ' + articulo + ' ' + recurso + ' porque está ' +
        (femenino ? 'asociada' : 'asociado') + ' a uno o más cursos.';

    function presentar(registro) {
        const datos = Object.fromEntries(Object.keys(camposPublicos).map(campo => [campo, registro[campo]]));
        return { id: String(registro._id), ...datos };
    }

    async function listar(req, res) {
        const db = await obtenerDb();
        const registros = await db.collection(nombreColeccion).find({}, { projection: camposPublicos })
            .sort({ nombre: 1, _id: 1 }).toArray();
        res.json(registros.map(presentar));
    }

    async function consultar(req, res) {
        const db = await obtenerDb();
        const valor = req.params.id;
        const filtros = [];
        if (ObjectId.isValid(valor)) filtros.push({ _id: new ObjectId(valor) });
        const codigo = normalizarCodigoCatalogo(valor);
        if (codigo) filtros.push({ codigoNormalizado: codigo });
        if (/^\d+$/.test(valor)) {
            filtros.push({ codigo: new RegExp('^0*' + normalizarCodigo(valor) + '$') });
            if (Number.isSafeInteger(Number(codigo))) filtros.push({ codigo: Number(codigo) });
        }
        const registro = filtros.length && await db.collection(nombreColeccion)
            .findOne({ $or: filtros }, { projection: camposPublicos });
        if (!registro) return res.status(404).json({ mensaje: inexistente });
        res.json(presentar(registro));
    }

    // Reutilizar la misma validación para formularios e importaciones.
    async function guardarRegistro(entrada, id, db) {
        const responder = (status, body) => ({ status, body });
        if (id && !ObjectId.isValid(id)) {
            return responder(400, { mensaje: idInvalido });
        }
        const campos = {};
        for (const [campo, mensaje] of Object.entries(errores)) {
            const valor = entrada?.[campo];
            const texto = typeof valor === 'string' ? valor.trim() : '';
            if (!texto || (campo === 'codigo' && !codigoValido(texto))) {
                return responder(400, { mensaje, campo });
            }
            campos[campo] = texto;
        }

        db ??= await obtenerDb();
        const coleccion = db.collection(nombreColeccion);
        await asegurarIndicesCatalogo(coleccion);
        const datos = {
            ...campos,
            codigoNormalizado: normalizarCodigoCatalogo(campos.codigo),
            nombreNormalizado: normalizarNombre(campos.nombre),
            actualizado: new Date()
        };
        if (completarDatos) Object.assign(datos, await completarDatos(db, entrada, campos));
        const duplicado = campo => responder(409, {
            campo,
            mensaje: 'Ya existe ' + articulo + ' ' + recurso + ' con este ' + (campo === 'codigo' ? 'código.' : 'nombre.')
        });

        const filtrarId = id ? { _id: { $ne: new ObjectId(id) } } : {};
        const anteriores = await coleccion.find({
            ...filtrarId,
            $or: [{ codigoNormalizado: { $exists: false } }, { nombreNormalizado: { $exists: false } }]
        }, { projection: camposPublicos }).toArray();
        if (anteriores.some(registro => normalizarCodigoCatalogo(registro.codigo) === datos.codigoNormalizado)) {
            return duplicado('codigo');
        }
        if (anteriores.some(registro => normalizarNombre(registro.nombre ?? '') === datos.nombreNormalizado)) {
            return duplicado('nombre');
        }

        try {
            if (!id) {
                const { insertedId } = await coleccion.insertOne({ ...datos, creado: datos.actualizado });
                return responder(201, presentar({ ...datos, _id: insertedId }));
            }
            const registro = await coleccion.findOneAndUpdate({ _id: new ObjectId(id) }, { $set: datos }, {
                returnDocument: 'after',
                projection: camposPublicos
            });
            if (!registro) return responder(404, { mensaje: inexistente });
            return responder(200, presentar(registro));
        } catch (error) {
            if (error.code !== 11000) throw error;
            return duplicado(error.keyPattern?.codigoNormalizado ? 'codigo' : 'nombre');
        }
    }

    async function guardar(req, res) {
        const resultado = await guardarRegistro(req.body, req.params.id);
        return res.status(resultado.status).json(resultado.body);
    }

    async function eliminar(req, res) {
        const id = req.params.id;
        if (!ObjectId.isValid(id)) return res.status(400).json({ mensaje: idInvalido });
        const db = await obtenerDb();
        const _id = new ObjectId(id);
        const enUso = new Error(vinculada);
        try {
            const registro = await db.client.withSession(session => session.withTransaction(async () => {
                const anterior = await db.collection(nombreColeccion).findOneAndDelete({ _id }, { session });
                if (!anterior) return null;
                const referencias = [_id, id, anterior.codigo, anterior.id].filter(valor => valor != null && valor !== '');
                const curso = await db.collection('cursos').findOne({
                    $or: [
                        { [campoReferencia]: { $in: [_id, id] } },
                        { [campoCurso]: { $in: referencias } }
                    ]
                }, { session, projection: { _id: 1 } });
                if (curso) throw enUso;
                const motivo = await validarEliminacion?.({ db, registro: anterior, referencias, session });
                if (motivo) {
                    enUso.message = motivo;
                    throw enUso;
                }
                return anterior;
            }));
            if (!registro) return res.status(404).json({ mensaje: inexistente });
            res.sendStatus(204);
        } catch (error) {
            if (error !== enUso) throw error;
            res.status(409).json({ mensaje: error.message });
        }
    }

    return { listar, consultar, guardar, guardarRegistro, eliminar };
}

module.exports = { asegurarIndicesCatalogo, crearControladorCatalogo };
