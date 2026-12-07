(async () => {
    const formulario = document.querySelector('#formulario-login, #cambiar-clave, #recuperar-clave');
    if (!formulario) return;
    const login = formulario.id === 'formulario-login';
    const cambio = formulario.id === 'cambiar-clave';
    const boton = formulario.querySelector('button[type="submit"]');
    const aviso = document.getElementById('mensaje-login') || document.getElementById('aviso');
    const campo = nombre => formulario.elements.namedItem(nombre);
    let restableciendo = false;
    let correoRecuperacion = '';
    function mostrar(texto, correcto = false) {
        SGC.Idioma.texto(aviso, texto);
        aviso.className = 'alert ' + (correcto ? 'alert-success' : 'alert-danger');
        aviso.setAttribute('role', correcto ? 'status' : 'alert');
        aviso.hidden = false;
    }
    if (cambio) {
        await SGC.Datos.preparar();
        if (!SGC.Sesion.comprobar()) return;
    }
    formulario.addEventListener('submit', async evento => {
        evento.preventDefault();
        if (boton.disabled) return;
        aviso.hidden = true;
        if (!formulario.checkValidity()) return;
        if (!login && (cambio || restableciendo) && campo('nuevaContrasena').value !== campo('confirmarContrasena').value) {
            mostrar('Las contraseñas no coinciden.'); campo('confirmarContrasena').focus(); return;
        }
        boton.disabled = true;
        formulario.setAttribute('aria-busy', 'true');
        try {
            if (login) {
                const resultado = await SGC.Api.pedir('sesion', 'POST', {
                    correo: campo('correo').value.trim(), contrasena: campo('contrasena').value
                });
                sessionStorage.setItem('usuarioActual', JSON.stringify({ ...resultado, origen: 'api' }));
                location.href = 'inicio.html';
            } else if (cambio) {
                const resultado = await SGC.Api.pedir('auth/cambiar-contrasena', 'POST', {
                    contrasenaActual: campo('contrasenaActual').value, nuevaContrasena: campo('nuevaContrasena').value
                });
                formulario.reset(); mostrar(resultado.mensaje, true);
            } else if (!restableciendo) {
                const correo = campo('correo').value.trim();
                const resultado = await SGC.Api.pedir('auth/recuperar', 'POST', { correo });
                correoRecuperacion = correo;
                restableciendo = true;
                campo('correo').readOnly = true;
                const panel = document.getElementById('restablecer-panel');
                panel.hidden = false; panel.disabled = false;
                SGC.Idioma.texto(boton, 'Restablecer contraseña');
                document.getElementById('reenviar-codigo').hidden = false;
                mostrar(resultado.mensaje, true); campo('codigo').focus();
            } else {
                const resultado = await SGC.Api.pedir('auth/restablecer', 'POST', {
                    correo: correoRecuperacion, codigo: campo('codigo').value.trim(), nuevaContrasena: campo('nuevaContrasena').value
                });
                formulario.reset(); formulario.hidden = true;
                sessionStorage.removeItem('usuarioActual');
                mostrar(resultado.mensaje, true);
                document.querySelector('a[href="login.html"]').focus();
            }
        } catch (error) {
            if (cambio && error.status === 401) return SGC.Datos.mostrarFallo(error);
            mostrar(error instanceof TypeError ? 'No se pudo conectar con la API. Inténtelo de nuevo.' : error.message);
        } finally { boton.disabled = false; formulario.removeAttribute('aria-busy'); }
    });
    // El evento invalid se convierte en una alerta roja desde la cabecera compartida.
    formulario.noValidate = true;
    const reenviar = document.getElementById('reenviar-codigo');
    reenviar?.addEventListener('click', async () => {
        reenviar.disabled = true;
        try {
            const resultado = await SGC.Api.pedir('auth/recuperar', 'POST', { correo: correoRecuperacion });
            mostrar(resultado.mensaje, true);
        } catch (error) { mostrar(error.message); }
        finally { reenviar.disabled = false; }
    });
})().catch(error => SGC.Datos ? SGC.Datos.mostrarFallo(error) : console.error(error));
