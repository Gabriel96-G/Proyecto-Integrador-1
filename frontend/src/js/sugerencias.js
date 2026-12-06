// HU-57: cada campo conserva su propio borrador hasta que se acepta una sugerencia.
document.querySelectorAll('[data-sugerir]').forEach(campo => {
    const bloque = document.createElement('div');
    bloque.className = 'mt-2';
    bloque.innerHTML = `
        <button type="button" class="btn btn-outline-primary btn-sm" data-solicitar></button>
        <p class="my-1" role="status" data-aviso></p>
        <div hidden data-vista>
            <p class="mb-2 text-break" data-propuesta></p>
            <button type="button" class="btn btn-primary btn-sm" data-usar></button>
            <button type="button" class="btn btn-outline-secondary btn-sm" data-descartar></button>
        </div>`;
    campo.parentElement.appendChild(bloque);
    const buscar = selector => bloque.querySelector(selector);
    const solicitar = buscar('[data-solicitar]');
    const usar = buscar('[data-usar]');
    const descartar = buscar('[data-descartar]');
    const vista = buscar('[data-vista]');
    const propuesta = buscar('[data-propuesta]');
    const aviso = texto => SGC.Idioma.texto(buscar('[data-aviso]'), texto);
    SGC.Idioma.texto(solicitar, 'Sugerir mejora');
    SGC.Idioma.texto(usar, 'Usar sugerencia');
    SGC.Idioma.texto(descartar, 'Descartar');

    let version = 0;
    function limpiar() {
        version++;
        vista.hidden = true;
        propuesta.textContent = '';
        aviso('');
    }
    campo.addEventListener('input', limpiar);
    descartar.addEventListener('click', () => { limpiar(); campo.focus(); });
    usar.addEventListener('click', () => {
        if (vista.hidden || campo.disabled || campo.readOnly) return;
        campo.value = propuesta.textContent;
        campo.dispatchEvent(new Event('input', { bubbles: true }));
        campo.focus();
    });
    solicitar.addEventListener('click', async () => {
        if (campo.disabled || campo.readOnly) return;
        limpiar();
        const texto = campo.value;
        if (!texto.trim() || texto.trim().length > 2000) {
            aviso('Escriba entre 1 y 2000 caracteres para solicitar una sugerencia.');
            campo.focus();
            return;
        }
        const peticion = version;
        solicitar.disabled = true;
        aviso('Consultando a Gemini…');
        try {
            const datos = await SGC.Api.pedir('sugerencias', 'POST', { texto, contexto: campo.dataset.sugerir });
            if (peticion !== version || campo.value !== texto) return;
            if (!datos?.sugerencia?.trim()) throw new Error();
            propuesta.textContent = datos.sugerencia;
            vista.hidden = false;
            aviso('Sugerencia de Gemini:');
        } catch (error) {
            if (peticion === version) aviso(error.status ? error.message : 'No se pudo obtener la sugerencia. Inténtelo de nuevo.');
        } finally {
            solicitar.disabled = false;
        }
    });
});
