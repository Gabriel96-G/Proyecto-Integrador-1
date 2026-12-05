const { GoogleGenAI } = require('@google/genai');

const instrucciones = [
    'Mejore la redacción en español: corrija ortografía, gramática y puntuación.',
    'Conserve el sentido, los nombres propios y los datos; no agregue información.',
    'Devuelva únicamente el texto mejorado.'
].join(' ');

async function mejorarTexto(texto, contexto) {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const respuesta = await ai.interactions.create({
        model: process.env.GEMINI_MODELO,
        system_instruction: instrucciones,
        input: 'Este texto es ' + contexto + ':\n\n' + texto,
        store: false
    });
    const sugerencia = respuesta.output_text?.trim();
    if (!sugerencia) throw new Error('Respuesta vacía');
    return sugerencia;
}

module.exports = { mejorarTexto };
