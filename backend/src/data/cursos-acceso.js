const { ObjectId } = require('mongodb');

function esEditorCursos(usuario) {
    return ['administrador', 'desarrollo', 'director'].includes(usuario.rol);
}

function esRevisorCursos(usuario) {
    return ['administrador', 'desarrollo'].includes(usuario.rol);
}

function borradoresPermitidos(usuario) {
    return {
        $or: [
            { estadoElaboracion: { $ne: 'borrador' } },
            { propietarioId: usuario._id }
        ]
    };
}

function escuelasDelDirector(db, usuario) {
    return db.collection('escuelas').distinct('_id', { directorId: usuario._id });
}

async function alcanceEdicionCursos(db, usuario) {
    if (!esEditorCursos(usuario)) return null;
    const filtro = borradoresPermitidos(usuario);
    if (usuario.rol === 'director') {
        filtro.escuelaId = { $in: await escuelasDelDirector(db, usuario) };
    }
    return filtro;
}

async function alcanceCursos(db, usuario) {
    if (usuario.rol === 'vicerrectoria') {
        const inactivo = await db.collection('estadosCurso').findOne(
            { claveSistema: 'inactivo' },
            { projection: { _id: 1 } }
        );
        return inactivo
            ? { estadoElaboracion: 'aprobado', estadoId: { $ne: inactivo._id } }
            : { estadoElaboracion: 'aprobado' };
    }
    if (!esEditorCursos(usuario)) return null;

    const borradores = borradoresPermitidos(usuario);
    if (usuario.rol !== 'director') return borradores;

    const escuelas = await escuelasDelDirector(db, usuario);
    const carreras = Array.isArray(usuario.carreraIds) ? usuario.carreraIds : [];
    const carreraIds = carreras.filter(id => ObjectId.isValid(id)).map(id => new ObjectId(id));
    return {
        $and: [
            borradores,
            { $or: [{ escuelaId: { $in: escuelas } }, { carreraIds: { $in: carreraIds } }] }
        ]
    };
}

module.exports = { alcanceCursos, alcanceEdicionCursos, escuelasDelDirector, esEditorCursos, esRevisorCursos };
