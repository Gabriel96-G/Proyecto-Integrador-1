const { obtenerDb } = require('../db');
const { alcanceCursos } = require('../data/cursos-acceso');
const { filtrosCursos } = require('../data/cursos-filtros');

async function reporteCursos(req, res) {
    const { rol } = req.usuario;
    if (!['administrador', 'rectoria', 'vicerrectoria'].includes(rol)) {
        return res.status(403).json({ mensaje: 'No tiene permiso para consultar reportes.' });
    }
    const { desde, hasta, carreraId } = req.query;
    if (!desde || !hasta) return res.status(400).json({ mensaje: 'Seleccione ambas fechas.' });
    const filtros = filtrosCursos({ desde, hasta, carreraId });
    const db = await obtenerDb();
    // Los borradores no son cursos registrados. Vicerrectoría conserva su alcance de cursos aprobados y vigentes.
    const alcance = rol === 'vicerrectoria' ? await alcanceCursos(db, req.usuario)
        : { estadoElaboracion: { $ne: 'borrador' } };
    const [cursos, carreras] = await Promise.all([
        db.collection('cursos').find({ $and: [alcance, filtros] }, {
            projection: { _id: 0, codigo: 1, nombre: 1, creado: 1, carreraIds: 1 }
        }).sort({ creado: -1, codigo: 1 }).toArray(),
        db.collection('carreras').find({}, { projection: { nombre: 1 } }).sort({ nombre: 1, _id: 1 }).toArray()
    ]);
    const cantidades = new Map();
    for (const curso of cursos) {
        for (const id of new Set((curso.carreraIds || []).map(String))) {
            cantidades.set(id, (cantidades.get(id) || 0) + 1);
        }
    }
    const opciones = carreras.map(c => ({ id: String(c._id), nombre: c.nombre }));
    const resumen = opciones.filter(c => !filtros.carreraIds || c.id === String(filtros.carreraIds))
        .map(c => ({ nombre: c.nombre, cantidad: cantidades.get(c.id) || 0 }));
    res.set('Cache-Control', 'no-store').json({ carreras: opciones, cursos, resumen });
}

module.exports = { reporteCursos };
