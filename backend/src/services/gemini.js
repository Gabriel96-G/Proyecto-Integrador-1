const { GoogleGenAI } = require('@google/genai');

const instrucciones = [
    'Mejore la redacción en español: corrija ortografía, gramática y puntuación.',
    'Conserve el sentido, los nombres propios y los datos; no agregue información.',
    'Devuelva únicamente el texto mejorado.'
].join(' ');

async function mejorarTexto(texto, contexto, maximo = 2000) {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const respuesta = await ai.interactions.create({
        model: process.env.GEMINI_MODELO,
        system_instruction: instrucciones + ' Use como máximo ' + maximo + ' caracteres.',
        input: 'Este texto es ' + contexto + ':\n\n' + texto,
        store: false
    }, { timeout_ms: 30000 });
    const sugerencia = respuesta.output_text?.trim();
    if (!sugerencia) throw new Error('Respuesta vacía');
    return sugerencia;
}

module.exports = { mejorarTexto };
