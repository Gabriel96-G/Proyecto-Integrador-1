(async () => {
    await SGC.Datos.preparar();
    if (!SGC.Sesion.comprobar()) return;
    const buscar = document.getElementById('buscar');
    const tabla = document.getElementById('tabla-tematicas');
    const cuerpo = document.getElementById('registros');
    const cantidad = document.getElementById('cantidad');
    const vacio = document.getElementById('vacio');
    const agregarEliminar = SGC.EliminacionCatalogo.preparar('tematica', listar, buscar, {
        comprobar: false,
        eliminar: registro => SGC.Datos.eliminar('tematicas', registro.id)
    });
    const normalizar = texto => String(texto ?? '').trim().normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '').toLowerCase();

    function listar() {
        cuerpo.replaceChildren();
        SGC.Idioma.texto(cantidad, '');
        vacio.hidden = true;
        tabla.hidden = true;
        try {
            const registros = SGC.Datos.leer('tematicas');
            if (!Array.isArray(registros) || registros.some(r => !r ||
                typeof r.nombre !== 'string' || !Number.isSafeInteger(Number(r.codigo)) ||
                Number(r.codigo) < 1 || (r.descripcion != null && typeof r.descripcion !== 'string'))) {
                throw new Error('No se pudieron leer las temáticas. Los datos guardados se conservaron sin cambios.');
            }
            const criterio = normalizar(buscar.value);
            const visibles = registros.filter(r =>
                normalizar(r.codigo).includes(criterio) || normalizar(r.nombre).includes(criterio));
            visibles.forEach(tematica => {
                const fila = SGC.UI.elemento('tr');
                const acciones = SGC.UI.elemento('td', 'tabla__acciones-catalogo');
                if (tematica.id) {
                    const editar = SGC.UI.editar('tematicas-formulario.html', tematica.id);
                    SGC.Idioma.atributo(editar, 'aria-label', 'Editar temática ' + tematica.nombre);
                    acciones.append(editar);
                    agregarEliminar(acciones, tematica);
                } else SGC.Idioma.texto(acciones, 'Sin identificador');
                fila.append(
                    SGC.UI.elemento('td', '', tematica.codigo),
                    SGC.UI.elemento('td', 'tabla__nombre', tematica.nombre),
                    SGC.UI.elemento('td', '', tematica.descripcion || 'Sin descripción', !tematica.descripcion),
                    acciones
                );
                cuerpo.append(fila);
            });
            SGC.Idioma.texto(cantidad, visibles.length + (visibles.length === 1 ? ' registro' : ' registros'));
            vacio.hidden = visibles.length > 0;
            tabla.hidden = visibles.length === 0;
            SGC.Idioma.texto(vacio, registros.length ? 'No se encontraron coincidencias.' :
                'Todavía no hay temáticas registradas.');
            document.getElementById('aviso').hidden = true;
        } catch (error) {
            SGC.UI.fallo(error);
        }
    }

    buscar.addEventListener('input', listar);
    window.addEventListener('pageshow', listar);
    window.addEventListener('storage', evento => {
        if (evento.key === 'tematicas' || evento.key === null) listar();
    });
    listar();
})().catch(SGC.Datos.mostrarFallo);
