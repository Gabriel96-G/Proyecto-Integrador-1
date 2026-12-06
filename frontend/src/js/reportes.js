// HU-63: reporte de cursos por fecha de registro y carrera.
(() => {
    if (!SGC.Sesion.comprobar()) return;
    const porId = id => document.getElementById(id);
    const formulario = porId('filtros-reporte');
    const carrera = porId('carrera');
    const desde = porId('desde');
    const hasta = porId('hasta');
    const boton = formulario.querySelector('button');
    const comparar = porId('comparar');
    const segundoPeriodo = porId('segundo-periodo');
    let solicitud = 0;

    function fila(cuerpo, valores) {
        const fila = cuerpo.insertRow();
        for (const valor of valores) fila.insertCell().textContent = valor;
        return fila;
    }

    async function generar() {
        const turno = ++solicitud;
        const parametros = new URLSearchParams(new FormData(formulario));
        porId('error-reporte').hidden = true;
        porId('resultado').hidden = true;
        porId('comparacion').hidden = true;
        boton.disabled = true;
        try {
            const datos = await SGC.Api.pedir('cursos/reporte?' + parametros);
            if (turno !== solicitud) return;
            const nombres = new Map(datos.carreras.map(c => [c.id, c.nombre]));
            carrera.replaceChildren(carrera.options[0], carrera.options[1], ...datos.carreras.map(c => new Option(c.nombre, c.id)));
            carrera.value = parametros.get('carreraId');
            if (comparar.checked) {
                const filas = porId('filas-comparacion');
                filas.replaceChildren();
                function agregarPeriodo(nombre, inicio, fin, cantidad) {
                    const tr = fila(filas, ['', '', '', cantidad]);
                    SGC.Idioma.texto(tr.cells[0], nombre);
                    SGC.Idioma.fecha(tr.cells[1], inicio + 'T12:00:00-06:00', { timeZone: 'America/Costa_Rica' });
                    SGC.Idioma.fecha(tr.cells[2], fin + 'T12:00:00-06:00', { timeZone: 'America/Costa_Rica' });
                }
                agregarPeriodo('Primer periodo', parametros.get('desde'), parametros.get('hasta'), datos.primero);
                agregarPeriodo('Segundo periodo', parametros.get('desde2'), parametros.get('hasta2'), datos.segundo);
                const diferencia = datos.segundo - datos.primero;
                SGC.Idioma.texto(porId('diferencia'), 'Diferencia (segundo menos primero): ' + (diferencia > 0 ? '+' : '') + diferencia);
                porId('comparacion').hidden = false;
                return;
            }
            const resumen = porId('resumen');
            resumen.replaceChildren();
            for (const c of datos.resumen) fila(resumen, [c.nombre, c.cantidad]);

            const cuerpo = porId('cursos-reporte');
            cuerpo.replaceChildren();
            let sinCarrera = 0;
            for (const c of datos.cursos) {
                const programas = [...new Set(c.carreraIds || [])].map(id => nombres.get(id)).filter(Boolean);
                const tr = fila(cuerpo, [c.codigo, c.nombre, programas.join(', '), '']);
                if (!programas.length) {
                    sinCarrera++;
                    SGC.Idioma.texto(tr.cells[2], 'Sin carreras asociadas');
                }
                SGC.Idioma.fecha(tr.cells[3], c.creado, { timeZone: 'America/Costa_Rica' });
            }
            if (!carrera.value || carrera.value === 'sin-carrera') {
                const tr = fila(resumen, ['', sinCarrera]);
                SGC.Idioma.texto(tr.cells[0], 'Sin carreras asociadas');
            }
            SGC.Idioma.texto(porId('total'), 'Total de cursos: ' + datos.cursos.length);
            porId('detalle').hidden = !datos.cursos.length;
            porId('vacio').hidden = !!datos.cursos.length;
            porId('resultado').hidden = false;
        } catch (error) {
            if (turno !== solicitud) return;
            const aviso = porId('error-reporte');
            SGC.Idioma.texto(aviso, error.status === 403 ? error.message : 'No se pudo generar el reporte. Vuelva a intentarlo.');
            aviso.hidden = false;
        } finally {
            if (turno === solicitud) boton.disabled = false;
        }
    }

    // Inicia con el mes en curso, usando el mismo día calendario que los filtros de la API.
    hasta.value = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Costa_Rica' }).format(new Date());
    desde.value = hasta.value.slice(0, 8) + '01';
    hasta.min = desde.value;
    formulario.addEventListener('input', () => {
        solicitud++;
        segundoPeriodo.hidden = segundoPeriodo.disabled = !comparar.checked;
        porId('hasta2').min = porId('desde2').value;
        boton.disabled = false;
        hasta.min = desde.value;
        porId('resultado').hidden = true;
        porId('comparacion').hidden = true;
        porId('error-reporte').hidden = true;
    });
    formulario.addEventListener('submit', evento => { evento.preventDefault(); generar(); });
    porId('panel-reportes').hidden = false;
    generar();
})();
