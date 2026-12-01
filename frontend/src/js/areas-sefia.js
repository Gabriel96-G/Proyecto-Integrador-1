(async () => {
    await SGC.Datos.preparar();
    if (!SGC.Sesion.comprobar()) return;
    const { aviso, fallo, errores, limpiar } = SGC.UI;
    const formulario = document.getElementById('catalogo-form');
    const codigo = document.getElementById('codigo');
    const guardar = document.getElementById('guardar');
    const parametros = new URLSearchParams(location.search);
    const modificando = parametros.has('id');
    let actual = null;
    let guardado = false;
    function comprobarAdministrador() {
        const sesion = JSON.parse(sessionStorage.getItem('usuarioActual'));
        const administrador = sesion && SGC.Datos.leer('usuarios').find(usuario =>
            SGC.Datos.normalizar(usuario.correo) === SGC.Datos.normalizar(sesion.correo));
        if (!administrador || administrador.rol !== 'administrador' ||
            (administrador.estado && administrador.estado !== 'activo')) {
            throw new Error('Solo un administrador activo puede guardar áreas S.E.F.I.A.');
        }
    }
    try {
        comprobarAdministrador();
        if (modificando) {
            SGC.Idioma.texto(document.querySelector('title'), 'Modificar área S.E.F.I.A | SGC');
            SGC.Idioma.texto(document.getElementById('titulo'), 'Modificar área S.E.F.I.A');
            SGC.Idioma.texto(document.getElementById('ruta'), 'Catálogos / Áreas S.E.F.I.A / Modificación');
            SGC.Idioma.texto(guardar, 'Guardar cambios');
            actual = SGC.Datos.leer('sefia').find(area => area.id === parametros.get('id'));
            if (!actual) throw new Error('No se encontró el área solicitada. Vuelva al listado.');
            codigo.value = actual.codigo;
            document.getElementById('nombre').value = actual.nombre;
            document.getElementById('descripcion').value = actual.descripcion || '';
        } else SGC.Idioma.texto(codigo, 'Se asigna al guardar');
    }
    catch (error) { fallo(error); guardar.disabled = true; }
    window.addEventListener('storage', () => {
        if (modificando) return;
        try { SGC.Idioma.texto(codigo, 'Se asigna al guardar'); }
        catch (error) { fallo(error); guardar.disabled = true; }
    });
    formulario.addEventListener('input', () => {
        if (guardado) { document.getElementById('aviso').hidden = true; guardado = false; }
    });
    formulario.addEventListener('submit', async evento => {
        evento.preventDefault();
        if (guardar.disabled) return;
        try {
            comprobarAdministrador();
            // Conserva el código y los demás datos del área que se está editando.
            const entrada = { ...actual, nombre: document.getElementById('nombre').value.trim(),
                descripcion: document.getElementById('descripcion').value.trim() };
            if (!errores(formulario, SGC.Validacion.sefia(entrada, SGC.Datos.leer('sefia')))) return;
            guardar.disabled = true;
            const registro = await SGC.Datos.guardar('sefia', entrada);
            if (modificando) actual = registro;
            else formulario.reset();
            limpiar(formulario);
            if (modificando) codigo.value = registro.codigo;
            else SGC.Idioma.texto(codigo, 'Se asigna al guardar');
            aviso(modificando ? 'Los cambios del área S.E.F.I.A se guardaron correctamente.' :
                'El área S.E.F.I.A se guardó correctamente con el código ' + registro.codigo + '.', 'confirmacion');
            guardado = true;
            mostrarMensajeExito(modificando ? 'El área S.E.F.I.A se modificó con éxito.' :
                'El área S.E.F.I.A se guardó con éxito.', 'areas-sefia-listado.html');
        } catch (error) { if (error.campos) errores(formulario, error.campos); else fallo(error); }
        finally { guardar.disabled = false; }
    });
})().catch(SGC.Datos.mostrarFallo);
