const { Router } = require('express');
const { ObjectId } = require('mongodb');
const { obtenerDb } = require('../db');
const { exigirUsuario } = require('../usuario-autenticado');
const { alcanceCursos } = require('../data/cursos-acceso');

const router = Router();
const eventosPorRol = {
    desarrollo: ['enviadoRevision'],
    director: ['cursoAprobado'],
    vicerrectoria: ['cursoAprobado']
};
const fasesPorEvento = {
    enviadoRevision: 'pendienteRevision',
    cursoAprobado: 'aprobado'
};

function eventosPermitidos(usuario) {
    return Object.hasOwn(eventosPorRol, usuario.rol) ? eventosPorRol[usuario.rol] : [];
}

router.use(exigirUsuario);

router.get('/', async (req, res) => {
    const eventos = eventosPermitidos(req.usuario);
    res.set('Cache-Control', 'no-store');
    if (!eventos.length) return res.json([]);

    const db = await obtenerDb();
    const alcance = await alcanceCursos(db, req.usuario);
    if (!alcance) return res.json([]);

    // Se conservan los avisos leídos como historial. Los avisos sin leer
    // solo aparecen mientras el curso está en la fase que los originó.
    // La consulta también respeta el acceso actual del usuario al curso.
    const avisos = await db.collection('notificaciones').aggregate([
        { $match: { destinatarioId: req.usuario._id, evento: { $in: eventos } } },
        { $lookup: {
            from: 'cursos', localField: 'cursoId', foreignField: '_id',
            pipeline: [{ $match: alcance }, { $project: { estadoElaboracion: 1 } }],
            as: 'curso'
        } },
        { $unwind: '$curso' },
        { $match: { $or: [
            { leida: true },
            { evento: 'enviadoRevision', 'curso.estadoElaboracion': 'pendienteRevision' },
            { evento: 'cursoAprobado', 'curso.estadoElaboracion': 'aprobado' }
        ] } },
        { $sort: { leida: 1, creado: -1, _id: -1 } },
        { $limit: 50 },
        { $project: { destinatarioId: 0, historialId: 0, curso: 0, correo: 0 } }
    ]).toArray();
    res.json(avisos);
});

router.patch('/:id/leer', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!/^[a-f0-9]{24}$/i.test(req.params.id)) {
        return res.status(404).json({ mensaje: 'La notificación no está disponible.' });
    }
    const eventos = eventosPermitidos(req.usuario);
    if (!eventos.length) return res.status(404).json({ mensaje: 'La notificación no está disponible.' });
    const db = await obtenerDb();
    const notificaciones = db.collection('notificaciones');
    const filtro = { _id: new ObjectId(req.params.id), destinatarioId: req.usuario._id,
        evento: { $in: eventos } };
    const aviso = await notificaciones.findOne(filtro);
    if (!aviso) return res.status(404).json({ mensaje: 'La notificación no está disponible.' });
    if (aviso.leida === true) return res.json({ redirigir: false });

    const alcance = await alcanceCursos(db, req.usuario);
    if (!alcance) return res.json({ redirigir: false });
    const curso = await db.collection('cursos').findOne({ $and: [alcance, {
        _id: aviso.cursoId, estadoElaboracion: fasesPorEvento[aviso.evento]
    }] }, { projection: { _id: 1 } });
    if (!curso) return res.json({ redirigir: false });

    // Solo la primera lectura puede autorizar la navegación, incluso con dos pestañas.
    const ahora = new Date();
    const leido = await notificaciones.findOneAndUpdate(
        { ...filtro, leida: { $ne: true } },
        { $set: { leida: true, fechaLectura: ahora, actualizado: ahora } },
        { returnDocument: 'after' }
    );
    if (!leido) return res.json({ redirigir: false });
    // Volver a comprobar la fase y el permiso por si el curso cambió durante la lectura.
    const vigente = await db.collection('cursos').findOne({ $and: [alcance, {
        _id: curso._id, estadoElaboracion: fasesPorEvento[aviso.evento]
    }] }, { projection: { _id: 1 } });
    return res.json(vigente ? { redirigir: true, cursoId: String(curso._id) } : { redirigir: false });
});

module.exports = router;
