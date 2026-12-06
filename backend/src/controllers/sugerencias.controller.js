const { mejorarTexto } = require('../services/gemini');

async function sugerir(req, res) {
    if (req.usuario.rol !== 'administrador') {
        return res.status(403).json({ mensaje: 'Solo Administración puede solicitar esta sugerencia.' });
    }
    const { texto, contexto } = req.body || {};
    if (typeof texto !== 'string' || !texto.trim() || texto.trim().length > 2000) {
        return res.status(400).json({ mensaje: 'Escriba entre 1 y 2000 caracteres para solicitar una sugerencia.' });
    }
    if (!['la descripción de un estado del curso', 'la descripción de un nivel de complejidad'].includes(contexto)) {
        return res.status(400).json({ mensaje: 'El contexto no es válido.' });
    }
    if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODELO) {
        return res.status(503).json({ mensaje: 'El servicio de sugerencias no está configurado.' });
    }
    try {
        const sugerencia = await mejorarTexto(texto.trim(), contexto);
        res.json({ sugerencia });
    } catch (error) {
        if (Number(error.status ?? error.code) === 429) {
            return res.status(429).json({ mensaje: 'Se alcanzó la cuota de Gemini. Inténtelo más tarde.' });
        }
        res.status(502).json({ mensaje: 'No se pudo obtener la sugerencia. Inténtelo de nuevo.' });
    }
}

module.exports = { sugerir };
