const { mejorarTexto } = require('../services/gemini');
const { esEditorCursos } = require('../data/cursos-acceso');

const contextosCurso = {
    'la descripción corta de un curso': 250,
    'la metadescripción de un curso': 155,
    'la descripción larga de un curso': 2000,
    'la competencia de un curso': 2000,
    'las capacidades específicas de un curso': 2000,
    'los requisitos indispensables de un curso': 2000,
    'los requisitos deseables de un curso': 2000,
    'el perfil de ingreso de un curso': 2000,
    'el perfil de salida de un curso': 2000,
    'la metadata descriptiva de un curso': 2000
};
const contextosCatalogo = [
    'la descripción de un estado del curso',
    'la descripción de un nivel de complejidad',
    'la descripción de un área S.E.F.I.A.',
    'la descripción de una temática',
    'la descripción de una metodología de aprendizaje'
];

async function sugerir(req, res) {
    const { texto, contexto } = req.body || {};
    const curso = Object.hasOwn(contextosCurso, contexto);
    if (!curso && !contextosCatalogo.includes(contexto)) {
        return res.status(400).json({ mensaje: 'El contexto no es válido.' });
    }
    if (curso ? !esEditorCursos(req.usuario) : req.usuario.rol !== 'administrador') {
        return res.status(403).json({ mensaje: curso
            ? 'No tiene permiso para editar cursos.'
            : 'Solo Administración puede solicitar esta sugerencia.' });
    }
    if (typeof texto !== 'string' || !texto.trim() || texto.trim().length > 2000) {
        return res.status(400).json({ mensaje: 'Escriba entre 1 y 2000 caracteres para solicitar una sugerencia.' });
    }
    const maximo = curso ? contextosCurso[contexto] : 2000;
    if (texto.trim().length > maximo) {
        return res.status(400).json({ mensaje: 'El texto supera el límite del campo.' });
    }
    if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODELO) {
        return res.status(503).json({ mensaje: 'El servicio de sugerencias no está configurado.' });
    }
    try {
        const sugerencia = await mejorarTexto(texto.trim(), contexto, maximo);
        if (sugerencia.length > maximo) {
            return res.status(502).json({ mensaje: 'La sugerencia supera el límite del campo. Inténtelo de nuevo.' });
        }
        res.json({ sugerencia });
    } catch (error) {
        if (Number(error.status ?? error.code) === 429) {
            return res.status(429).json({ mensaje: 'Se alcanzó la cuota de Gemini. Inténtelo más tarde.' });
        }
        res.status(502).json({ mensaje: 'No se pudo obtener la sugerencia. Inténtelo de nuevo.' });
    }
}

module.exports = { sugerir };
