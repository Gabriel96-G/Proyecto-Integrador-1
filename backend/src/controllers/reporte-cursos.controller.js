const { obtenerDb } = require('../db');
const { alcanceCursos } = require('../data/cursos-acceso');
const { filtrosCursos } = require('../data/cursos-filtros');

async function reporteCursos(req, res) {
    const { rol } = req.usuario;
    if (!['administrador', 'rectoria', 'vicerrectoria'].includes(rol)) {
        return res.status(403).json({ mensaje: 'No tiene permiso para consultar reportes.' });
    }
    const { desde, hasta, desde2, hasta2, carreraId } = req.query;
    if (!desde || !hasta) return res.status(400).json({ mensaje: 'Seleccione ambas fechas.' });
    const sinCarrera = carreraId === 'sin-carrera';
    const id = sinCarrera ? undefined : carreraId;
    const filtros = filtrosCursos({ desde, hasta, carreraId: id });
    const comparar = desde2 !== undefined || hasta2 !== undefined;
    if (comparar && (!desde2 || !hasta2)) return res.status(400).json({ mensaje: 'Complete las fechas del segundo periodo.' });
    const filtros2 = comparar && filtrosCursos({ desde: desde2, hasta: hasta2, carreraId: id });
    const db = await obtenerDb();
    // Los borradores no son cursos registrados. Vicerrectoría conserva su alcance de cursos aprobados y vigentes.
    const alcance = rol === 'vicerrectoria' ? await alcanceCursos(db, req.usuario)
        : { estadoElaboracion: { $ne: 'borrador' } };
    const catalogo = await db.collection('carreras').find({}, { projection: { nombre: 1 } })
        .sort({ nombre: 1, _id: 1 }).toArray();
    const carreras = catalogo.map(c => ({ id: String(c._id), nombre: c.nombre }));
    const condiciones = [alcance];
    if (sinCarrera) {
        // El detalle considera asociadas las carreras presentes en el catálogo.
        const ids = catalogo.flatMap(c => [c._id, String(c._id)]);
        condiciones.push({ carreraIds: { $nin: ids } });
    }
    res.set('Cache-Control', 'no-store');
    if (comparar) {
        const coleccion = db.collection('cursos');
        const [primero, segundo] = await Promise.all([
            coleccion.countDocuments({ $and: [...condiciones, filtros] }),
            coleccion.countDocuments({ $and: [...condiciones, filtros2] })
        ]);
        return res.json({ carreras, primero, segundo });
    }
    const cursos = await db.collection('cursos').find({ $and: [...condiciones, filtros] }, {
        projection: { _id: 0, codigo: 1, nombre: 1, creado: 1, carreraIds: 1 }
    }).sort({ creado: -1, codigo: 1 }).toArray();
    const cantidades = new Map();
    for (const curso of cursos) {
        for (const id of new Set((curso.carreraIds || []).map(String))) {
            cantidades.set(id, (cantidades.get(id) || 0) + 1);
        }
    }
    const resumen = carreras.filter(c => !carreraId || c.id === carreraId)
        .map(c => ({ nombre: c.nombre, cantidad: cantidades.get(c.id) || 0 }));
    res.json({ carreras, cursos, resumen });
}

module.exports = { reporteCursos };
