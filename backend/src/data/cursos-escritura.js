const { ObjectId } = require('mongodb');
const { esEditorCursos, esRevisorCursos, alcanceEdicionCursos } = require('./cursos-acceso');
const { normalizar } = require('../seguridad-cuentas');

const referencias = {
    estadoId: 'estadosCurso',
    areaSefiaId: 'areasSEFIA',
    tematicaId: 'tematicas',
    metodologiaId: 'metodologiasAprendizaje',
    nivelComplejidadId: 'nivelesComplejidad',
    casaCertificadoraId: 'casasCertificadoras'
};

const textos = {
    nombrePowerCampus: 40,
    descripcionCorta: 250,
    metadescripcion: 155,
    descripcionLarga: null,
    competencia: null,
    capacidadesEspecificas: null,
    requisitosIndispensables: null,
    requisitosDeseables: null,
    perfilIngreso: null,
    perfilSalida: null,
    palabrasClave: null,
    modalidad: null,
    periodoEcommerce: null,
    nombrePrograma: null,
    moneda: null,
    nombreCertificacion: null,
    metadata: null
};

class ErrorCurso extends Error {
    constructor(status, mensaje, campo) {
        super(mensaje);
        this.status = status;
        this.campo = campo;
    }
}

function invalido(campo, mensaje) {
    return new ErrorCurso(400, mensaje, campo);
}

function identificador(valor, campo) {
    if (valor == null || valor === '') return null;
    if (valor instanceof ObjectId) return valor;
    if (typeof valor !== 'string' || !ObjectId.isValid(valor)) {
        throw invalido(campo, 'Seleccione un identificador válido.');
    }
    return new ObjectId(valor);
}

function texto(valor, campo, limite = null) {
    if (valor == null) return '';
    if (typeof valor !== 'string') throw invalido(campo, 'Ingrese un texto válido.');
    const limpio = valor.trim();
    if (limite !== null && limpio.length > limite) {
        throw invalido(campo, 'Este campo admite un máximo de ' + limite + ' caracteres.');
    }
    return limpio;
}

function numero(valor, campo) {
    if (valor == null || valor === '') return null;
    if ((typeof valor !== 'number' && typeof valor !== 'string') ||
        (typeof valor === 'string' && !valor.trim()) ||
        !Number.isFinite(Number(valor)) || Number(valor) < 0) {
        throw invalido(campo, 'Ingrese un número válido mayor o igual a cero.');
    }
    return Number(valor);
}

function indicador(valor, campo) {
    if (valor == null || valor === '') return null;
    if (valor === true || valor === 'si') return true;
    if (valor === false || valor === 'no') return false;
    throw invalido(campo, 'Seleccione Sí o No.');
}

function leerDatos(entrada) {
    const escuelaId = identificador(entrada.escuelaId, 'escuelaId');
    const codigo = texto(entrada.codigo, 'codigo');
    const nombre = texto(entrada.nombre, 'nombre');
    if (!escuelaId) throw invalido('escuelaId', 'Seleccione una escuela.');
    if (!codigo) throw invalido('codigo', 'Ingrese el código del curso.');
    if (!nombre) throw invalido('nombre', 'Ingrese el nombre del curso.');

    const carreras = entrada.carreraIds ?? [];
    if (!Array.isArray(carreras)) throw invalido('carreraIds', 'Seleccione carreras válidas.');
    const carreraIds = carreras.map(valor => identificador(valor, 'carreraIds'));
    if (carreraIds.includes(null)) throw invalido('carreraIds', 'Seleccione carreras válidas.');

    const datos = { escuelaId, codigo, nombre, carreraIds };
    for (const campo of Object.keys(referencias)) {
        datos[campo] = identificador(entrada[campo], campo);
    }
    for (const [campo, limite] of Object.entries(textos)) {
        datos[campo] = texto(entrada[campo], campo, limite);
    }
    for (const campo of ['creditos', 'horasClase', 'horasExtraclase']) {
        datos[campo] = numero(entrada[campo], campo);
    }
    for (const campo of ['ecommerce', 'pertenecePrograma']) {
        datos[campo] = indicador(entrada[campo], campo);
    }
    datos.totalHoras = (datos.horasClase ?? 0) + (datos.horasExtraclase ?? 0);
    if (!Number.isFinite(datos.totalHoras)) {
        throw invalido('horasClase', 'La suma de horas debe ser un número válido.');
    }
    datos.cantidadCaracteres = datos.nombrePowerCampus.length;
    return datos;
}

async function validarCatalogos(db, datos, anterior, session) {
    const escuela = await db.collection('escuelas').findOne(
        { _id: datos.escuelaId }, { session, projection: { _id: 1 } }
    );
    if (!escuela) throw invalido('escuelaId', 'Seleccione una escuela registrada.');

    if (datos.carreraIds.length) {
        const ids = new Set(datos.carreraIds.map(String));
        const encontradas = await db.collection('carreras').countDocuments({
            _id: { $in: datos.carreraIds }, escuelaId: datos.escuelaId
        }, { session });
        if (encontradas !== ids.size) {
            throw invalido('carreraIds', 'Seleccione únicamente carreras de la escuela elegida.');
        }
        datos.carreraIds = [...ids].map(id => new ObjectId(id));
    }

    for (const [campo, coleccion] of Object.entries(referencias)) {
        const valor = datos[campo];
        if (!valor || valor.equals(anterior?.[campo])) continue;
        const existe = await db.collection(coleccion).findOne({ _id: valor }, { session, projection: { _id: 1 } });
        if (!existe) throw invalido(campo, 'La opción seleccionada ya no está disponible.');
    }
}

async function estadoInicial(db, ahora) {
    const estados = db.collection('estadosCurso');
    const filtro = { claveSistema: 'enDesarrollo' };
    const existente = await estados.findOne(filtro, { projection: { _id: 1 } });
    if (existente) return existente._id;

    await estados.createIndex({ claveSistema: 1 }, {
        unique: true, partialFilterExpression: { claveSistema: { $type: 'string' } }
    });
    try {
        const estado = await estados.findOneAndUpdate(filtro, {
            $setOnInsert: {
                codigo: 'DES',
                nombre: 'En desarrollo',
                nombreNormalizado: 'en desarrollo',
                creado: ahora,
                actualizado: ahora
            }
        }, { upsert: true, returnDocument: 'after', projection: { _id: 1 } });
        return estado._id;
    } catch (error) {
        if (error.code !== 11000) throw error;
        const estado = await estados.findOne(filtro, { projection: { _id: 1 } });
        if (!estado) throw error;
        return estado._id;
    }
}

function asegurarIndiceCodigo(cursos) {
    return cursos.createIndex({ codigo: 1 }, {
        name: 'codigo_curso_unico',
        unique: true,
        collation: { locale: 'es', strength: 1 },
        partialFilterExpression: { codigo: { $type: 'string' } }
    });
}

async function validarCursoCompleto(db, datos, mensaje, session) {
    const errores = {};
    const estado = datos.estadoId && await db.collection('estadosCurso').findOne(
        { _id: datos.estadoId }, { session, projection: { claveSistema: 1 } }
    );
    if (!estado || estado.claveSistema === 'inactivo') errores.estadoId = 'Seleccione un estado de curso válido.';
    if (!datos.carreraIds.length) errores.carreraIds = 'Seleccione al menos una carrera.';
    if (!['presencial', 'virtual', 'hibrida'].includes(datos.modalidad)) errores.modalidad = 'Seleccione una modalidad.';
    if (!datos.descripcionCorta) errores.descripcionCorta = 'Ingrese la descripción corta.';
    if (datos.ecommerce && !datos.periodoEcommerce) errores.periodoEcommerce = 'Ingrese el periodo de e-commerce.';
    if (datos.pertenecePrograma && !datos.nombrePrograma) errores.nombrePrograma = 'Ingrese el nombre del programa.';
    if (datos.casaCertificadoraId && !datos.nombreCertificacion) errores.nombreCertificacion = 'Ingrese el nombre de la certificación.';

    if (Object.keys(errores).length) {
        const error = new ErrorCurso(400, mensaje);
        error.errores = errores;
        throw error;
    }
}

async function registrarTransicion(db, anterior, curso, usuario, transicion, session) {
    const { accion, evento, mensaje, destinatarios } = transicion;
    const estado = ({ estadoElaboracion, estadoId }) => ({ estadoElaboracion, estadoId });
    const { insertedId } = await db.collection('historialCursos').insertOne({
        cursoId: curso._id,
        usuarioId: usuario._id,
        accion,
        datosAntes: estado(anterior),
        datosDespues: estado(curso),
        creado: curso.actualizado
    }, { session });
    if (destinatarios.length) {
        await db.collection('notificaciones').insertMany(destinatarios.map(({ _id }) => ({
            destinatarioId: _id,
            cursoId: curso._id,
            historialId: insertedId,
            evento,
            mensaje,
            leida: false,
            correo: {
                estado: 'pendiente',
                intentos: 0,
                proximoIntento: curso.actualizado,
                codigoCurso: curso.codigo,
                nombreCurso: curso.nombre
            },
            creado: curso.actualizado,
            actualizado: curso.actualizado
        })), { session });
    }
}

async function registrarEnvio(db, anterior, curso, usuario, session) {
    const destinatarios = await db.collection('usuarios')
        .find({ rol: 'desarrollo', estado: 'activo' }, { session, projection: { _id: 1 } })
        .toArray();
    return registrarTransicion(db, anterior, curso, usuario, {
        accion: 'enviado',
        evento: 'enviadoRevision',
        mensaje: curso.codigo + ' está pendiente de revisión.',
        destinatarios
    }, session);
}

async function destinatariosAprobacion(db, curso, session) {
    const escuela = await db.collection('escuelas').findOne(
        { _id: curso.escuelaId }, { session, projection: { directorId: 1, directorAsociado: 1 } }
    );
    const usuarios = db.collection('usuarios');
    const destinatarios = await usuarios.find(
        { rol: 'vicerrectoria', estado: 'activo' }, { session, projection: { _id: 1 } }
    ).toArray();
    if (ObjectId.isValid(escuela?.directorId)) {
        const director = await usuarios.findOne({
            _id: new ObjectId(escuela.directorId), rol: 'director', estado: 'activo'
        }, { session, projection: { _id: 1 } });
        if (director) destinatarios.push(director);
    } else if (escuela?.directorAsociado) {
        const nombre = normalizar(escuela.directorAsociado);
        const directores = await usuarios.find(
            { rol: 'director', estado: 'activo' },
            { session, projection: { nombre: 1, primerApellido: 1, segundoApellido: 1 } }
        ).toArray();
        const coincidencias = directores.filter(({ nombre: primero, primerApellido, segundoApellido }) =>
            normalizar([primero, primerApellido, segundoApellido].filter(Boolean).join(' ')) === nombre
        );
        if (coincidencias.length === 1) destinatarios.push(coincidencias[0]);
    }
    return destinatarios;
}

function fechaModificacion(curso) {
    const anterior = curso?.actualizado instanceof Date ? curso.actualizado.getTime() : 0;
    return new Date(Math.max(Date.now(), anterior + 1));
}

async function aprobarCurso(db, usuario, id, actualizado) {
    if (!esRevisorCursos(usuario)) {
        throw new ErrorCurso(403, 'No tiene permiso para aprobar cursos.');
    }
    const _id = identificador(id, 'id');
    if (!_id) throw invalido('id', 'El identificador del curso no es válido.');
    const fechaRevisada = typeof actualizado === 'string' ? Date.parse(actualizado) : NaN;
    if (actualizado !== undefined && !Number.isFinite(fechaRevisada)) {
        throw invalido('actualizado', 'La fecha de modificación del curso no es válida.');
    }

    const cursos = db.collection('cursos');
    return db.client.withSession(session => session.withTransaction(async () => {
        const anterior = await cursos.findOne({ _id }, { session });
        if (!anterior) throw new ErrorCurso(404, 'El curso no existe.');
        if (anterior.estadoElaboracion !== 'pendienteRevision') {
            throw new ErrorCurso(409, 'Solo puede aprobar cursos pendientes de revisión.');
        }
        const fechaGuardada = anterior.actualizado instanceof Date ? anterior.actualizado.getTime() : NaN;
        if (actualizado !== undefined && fechaRevisada !== fechaGuardada) {
            throw new ErrorCurso(409, 'El curso cambió desde la última consulta. Volvé a abrirlo antes de aprobarlo.');
        }

        const datos = leerDatos(anterior);
        await validarCursoCompleto(db, datos, 'Corrija los campos señalados para aprobar el curso.', session);
        await validarCatalogos(db, datos, null, session);

        // Coordina el nuevo estado con las bajas concurrentes del catálogo.
        const estado = await db.collection('estadosCurso').findOneAndUpdate(
            { claveSistema: 'enProduccion' },
            { $inc: { versionAsociaciones: 1 } },
            { session, returnDocument: 'after', projection: { _id: 1 } }
        );
        if (!estado) {
            throw new ErrorCurso(409, 'Configure el estado En producción del catálogo antes de aprobar el curso.', 'estadoId');
        }

        const ahora = fechaModificacion(anterior);
        const curso = await cursos.findOneAndUpdate(
            { _id, estadoElaboracion: 'pendienteRevision' },
            { $set: {
                estadoElaboracion: 'aprobado',
                estadoId: estado._id,
                aprobadoPorId: usuario._id,
                fechaAprobacion: ahora,
                actualizado: ahora
            } },
            { session, returnDocument: 'after' }
        );
        if (!curso) throw new ErrorCurso(409, 'El estado del curso cambió durante la aprobación.');
        const destinatarios = await destinatariosAprobacion(db, curso, session);
        await registrarTransicion(db, anterior, curso, usuario, {
            accion: 'aprobado',
            evento: 'cursoAprobado',
            mensaje: curso.codigo + ' fue aprobado.',
            destinatarios
        }, session);
        return curso;
    }));
}

async function guardarCurso(db, usuario, entrada, id, { enviarRevision = false, corregirRevision = false } = {}) {
    if (corregirRevision && !esRevisorCursos(usuario)) {
        throw new ErrorCurso(403, 'No tiene permiso para corregir cursos en revisión.');
    }
    if (!esEditorCursos(usuario)) {
        throw new ErrorCurso(403, 'No tiene permiso para registrar o modificar cursos.');
    }
    if (!entrada || Array.isArray(entrada) || typeof entrada !== 'object') {
        throw new ErrorCurso(400, 'Envíe los datos del curso.');
    }
    if (entrada.borrador !== undefined && typeof entrada.borrador !== 'boolean') {
        throw invalido('borrador', 'Indique si desea guardar como borrador.');
    }

    const alcance = await alcanceEdicionCursos(db, usuario);
    const cursos = db.collection('cursos');
    let anterior = null;
    if (id !== undefined) {
        const _id = identificador(id, 'id');
        if (!_id) throw invalido('id', 'El identificador del curso no es válido.');
        anterior = await cursos.findOne({ _id });
        if (!anterior) throw new ErrorCurso(404, 'El curso no existe.');
        const editable = await cursos.findOne({ $and: [{ _id }, alcance] }, { projection: { _id: 1 } });
        if (!editable) throw new ErrorCurso(403, 'No tiene permiso para modificar este curso.');
    }

    const datos = leerDatos({
        ...anterior,
        ...entrada,
        estadoId: anterior ? (enviarRevision ? entrada.estadoId ?? anterior.estadoId : entrada.estadoId || anterior.estadoId) : null
    });
    if (usuario.rol === 'director' && !alcance.escuelaId.$in.some(id => id.equals(datos.escuelaId))) {
        throw new ErrorCurso(403, 'Solo puede guardar cursos de las escuelas a su cargo.', 'escuelaId');
    }
    if (anterior) {
        const inactivo = await db.collection('estadosCurso').findOne({ claveSistema: 'inactivo' }, { projection: { _id: 1 } });
        if (inactivo?._id.equals(anterior.estadoId)) throw new ErrorCurso(409, 'El curso inactivo es de solo lectura.');
        if (inactivo?._id.equals(datos.estadoId)) throw invalido('estadoId', 'Utilice la acción Desactivar curso.');
    }
    const faseAnterior = anterior?.estadoElaboracion;
    if (enviarRevision && (!anterior || !['borrador', 'registrado'].includes(faseAnterior ?? 'registrado'))) {
        throw new ErrorCurso(409, 'Solo puede enviar a revisión cursos en borrador o registrados.');
    }
    if (corregirRevision && faseAnterior !== 'pendienteRevision') {
        throw new ErrorCurso(409, 'Solo puede corregir en revisión cursos pendientes.');
    }
    if (!corregirRevision && faseAnterior === 'pendienteRevision') {
        throw new ErrorCurso(409, 'El curso está pendiente de revisión y no puede modificarse.');
    }

    if (corregirRevision && entrada.borrador) {
        throw new ErrorCurso(409, 'No puede guardar como borrador un curso en revisión.');
    }
    if (enviarRevision || corregirRevision) {
        const mensaje = enviarRevision
            ? 'Complete los campos señalados para enviar el curso a revisión.'
            : 'Complete los campos señalados para guardar la corrección.';
        await validarCursoCompleto(db, datos, mensaje);
    }
    await validarCatalogos(db, datos, (enviarRevision || corregirRevision) ? null : anterior);

    let fase = faseAnterior ?? 'registrado';
    if (enviarRevision) {
        fase = 'pendienteRevision';
    } else if (entrada.borrador !== undefined) {
        if (entrada.borrador && faseAnterior === 'aprobado') {
            throw new ErrorCurso(409, 'Un curso aprobado no puede volver a borrador.');
        }
        if (!faseAnterior || ['borrador', 'registrado'].includes(faseAnterior)) {
            fase = entrada.borrador ? 'borrador' : 'registrado';
        }
    }

    const ahora = fechaModificacion(anterior);
    datos.actualizado = ahora;
    datos.estadoElaboracion = fase;
    if (!datos.estadoId) datos.estadoId = await estadoInicial(db, ahora);
    if (datos.metadata !== (anterior?.metadata ?? '')) datos.fechaModificacionMetadata = ahora;

    try {
        await asegurarIndiceCodigo(cursos);
        const asociaciones = [
            ['escuelaId', 'escuelas', datos.escuelaId],
            ['estadoId', 'estadosCurso', datos.estadoId],
            ['nivelComplejidadId', 'nivelesComplejidad', datos.nivelComplejidadId],
            ['metodologiaId', 'metodologiasAprendizaje', datos.metodologiaId],
            ['casaCertificadoraId', 'casasCertificadoras', datos.casaCertificadoraId],
            ['areaSefiaId', 'areasSEFIA', datos.areaSefiaId],
            ['tematicaId', 'tematicas', datos.tematicaId],
            ['propietarioId', 'usuarios', anterior?.propietarioId ?? usuario._id],
            ...datos.carreraIds.map(id => ['carreraIds', 'carreras', id])
        ];
        const escribir = async session => {
            const opciones = session ? { session } : {};
            for (const [campo, coleccion, _id] of asociaciones) {
                if (!_id) continue;
                // Coordina cada referencia con las bajas de catálogos y usuarios.
                const { matchedCount } = await db.collection(coleccion).updateOne(
                    { _id }, { $inc: { versionAsociaciones: 1 } }, opciones
                );
                if (!matchedCount) throw invalido(campo, 'La opción seleccionada ya no está disponible.');
            }

            if (!anterior) {
                const registro = {
                    ...datos,
                    propietarioId: usuario._id,
                    creado: ahora
                };
                const { insertedId } = await cursos.insertOne(registro, opciones);
                return { ...registro, _id: insertedId };
            }

            const actualizado = Object.hasOwn(anterior, 'actualizado')
                ? anterior.actualizado : { $exists: false };
            const registro = await cursos.findOneAndUpdate(
                { $and: [{ _id: anterior._id, actualizado }, alcance] },
                { $set: datos },
                { ...opciones, returnDocument: 'after' }
            );
            if (!registro) throw new ErrorCurso(409, 'El curso cambió durante el guardado. Volvé a abrirlo e intentá de nuevo.');
            if (enviarRevision) await registrarEnvio(db, anterior, registro, usuario, session);
            return registro;
        };

        return await db.client.withSession(session => session.withTransaction(() => escribir(session)));
    } catch (error) {
        if (error.code === 11000) {
            throw new ErrorCurso(409, 'Este código de curso ya está registrado.', 'codigo');
        }
        throw error;
    }
}

module.exports = { ErrorCurso, asegurarIndiceCodigo, guardarCurso, aprobarCurso };
