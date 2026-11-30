(() => {
    const formulario = document.getElementById('formulario-login');
    if (!formulario) return;
    const boton = formulario.querySelector('button[type="submit"]');
    const aviso = document.getElementById('mensaje-login');
    formulario.addEventListener('submit', async evento => {
        evento.preventDefault();
        if (boton.disabled || !formulario.reportValidity()) return;
        boton.disabled = true; aviso.hidden = true;
        try {
            const usuario = await SGC.Api.pedir('sesion', 'POST', { correo: formulario.elements.correo.value.trim(), contrasena: formulario.elements.contrasena.value });
            sessionStorage.setItem('usuarioActual', JSON.stringify({ ...usuario, origen: 'api' }));
            location.href = 'inicio.html';
        } catch (error) {
            SGC.Idioma.texto(aviso, error instanceof TypeError ? 'No se pudo conectar con la API. Inténtelo de nuevo.' : error.message);
            aviso.hidden = false;
        } finally { boton.disabled = false; }
    });
})();
