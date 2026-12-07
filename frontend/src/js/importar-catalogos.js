(async () => {
    await SGC.Datos.preparar();
    if (!SGC.Sesion.comprobar()) return;
    const formulario = document.getElementById('importar-form');
    const campos = document.getElementById('importar-campos');
    const catalogo = document.getElementById('catalogo');
    const archivo = document.getElementById('archivo');
    const resultado = document.getElementById('resultado-importacion');
    const automatico = { encabezados: 'nombre,descripcion',
        ayuda: 'Encabezados: nombre,descripcion. El nombre es obligatorio y la descripción opcional. El código se asigna al guardar.' };
    const numerico = { encabezados: 'codigo,nombre,descripcion',
        ayuda: 'Encabezados: codigo,nombre,descripcion. Todos son obligatorios; el código debe ser numérico.' };
    const configuraciones = {
        'areas-sefia': automatico,
        tematicas: automatico,
        'casas-certificadoras': { encabezados: 'codigo,nombre',
            ayuda: 'Encabezados: codigo,nombre. Ambos son obligatorios; el código debe ser numérico.' },
        'estados-curso': { encabezados: 'codigo,nombre,descripcion',
            ayuda: 'Encabezados: codigo,nombre,descripcion. Todos son obligatorios; el código admite letras, números y guiones.' },
        'niveles-complejidad': numerico,
        metodologias: numerico
    };
    const enlaces = Object.fromEntries(Object.keys(configuraciones).map(clave => [clave, clave + '-listado.html']));
    const elegido = new URLSearchParams(location.search).get('catalogo');
    if (Object.hasOwn(enlaces, elegido)) catalogo.value = elegido;
    function actualizarAyuda() {
        SGC.Idioma.texto(document.getElementById('columnas-ayuda'), configuraciones[catalogo.value].ayuda);
    }
    catalogo.addEventListener('change', () => {
        actualizarAyuda();
        archivo.value = '';
        resultado.hidden = true;
        document.getElementById('aviso').hidden = true;
    });
    document.getElementById('descargar-plantilla').addEventListener('click', () => {
        const encabezados = configuraciones[catalogo.value].encabezados;
        const url = URL.createObjectURL(new Blob(['\uFEFF' + encabezados + '\r\n'], { type: 'text/csv;charset=utf-8' }));
        const enlace = document.createElement('a');
        enlace.href = url; enlace.download = 'plantilla-' + catalogo.value + '.csv';
        enlace.click(); URL.revokeObjectURL(url);
    });
    formulario.addEventListener('submit', async evento => {
        evento.preventDefault();
        if (campos.disabled) return;
        const fichero = archivo.files[0];
        resultado.hidden = true;
        if (!fichero?.size || !/\.(csv|xlsx)$/i.test(fichero.name)) {
            SGC.UI.aviso('Seleccione un archivo CSV o XLSX con datos.'); archivo.focus(); return;
        }
        if (fichero.size > 2 * 1024 * 1024) {
            SGC.UI.aviso('El archivo supera el tamaño permitido.'); archivo.focus(); return;
        }
        campos.disabled = true;
        formulario.setAttribute('aria-busy', 'true');
        SGC.UI.aviso('Importando archivo. Espere a que termine.', 'advertencia');
        try {
            const datos = await SGC.Api.pedir('importaciones/' + catalogo.value + '?archivo=' + encodeURIComponent(fichero.name), 'POST', fichero);
            document.getElementById('aviso').hidden = true;
            SGC.Idioma.texto(document.getElementById('resumen-importacion'),
                'Registros agregados: ' + datos.insertados + '. Filas rechazadas: ' + datos.rechazados.length + '.');
            const cuerpo = document.getElementById('errores-importacion');
            cuerpo.replaceChildren();
            for (const rechazo of datos.rechazados) {
                const fila = document.createElement('tr');
                const detalle = document.createElement('td');
                for (const mensaje of Object.values(rechazo.campos || {}).length ? Object.values(rechazo.campos) : [rechazo.mensaje]) {
                    detalle.append(SGC.UI.elemento('p', 'mb-1', mensaje, true));
                }
                fila.append(SGC.UI.elemento('th', '', rechazo.fila), detalle);
                fila.firstChild.scope = 'row';
                cuerpo.append(fila);
            }
            document.getElementById('filas-rechazadas').hidden = !datos.rechazados.length;
            document.getElementById('ver-catalogo').href = enlaces[catalogo.value];
            resultado.hidden = false;
            archivo.value = '';
        } catch (error) {
            if (error.status === 401) return SGC.Datos.mostrarFallo(error);
            SGC.UI.aviso(error instanceof TypeError ? 'No se pudo conectar con la API. Inténtelo de nuevo.' : error.message);
        } finally { campos.disabled = false; formulario.removeAttribute('aria-busy'); }
    });
    actualizarAyuda();
    campos.disabled = false;
})().catch(SGC.Datos.mostrarFallo);
