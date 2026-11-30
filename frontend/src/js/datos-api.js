// Las colecciones migradas se consultan en la API. La caché solo dura esta página.
(() => {
    const anteriores = SGC.Datos;
    const recursos = { usuarios: 'usuarios', carreras: 'carreras', sefia: 'areas-sefia',
        areasSEFIA: 'areas-sefia', tematicas: 'tematicas', cursos: 'cursos', escuelas: 'escuelas' };
    const claves = { sefia: 'areasSEFIA' };
    let datos;
    let pendiente;
    async function refrescar() {
        datos = await SGC.Api.pedir('contexto');
        sessionStorage.setItem('usuarioActual', JSON.stringify({ ...datos.usuario, origen: 'api' }));
        return datos;
    }
    async function preparar() {
        if (!sessionStorage.getItem('usuarioActual')) throw Object.assign(new Error('Debe iniciar sesión.'), { status: 401 });
        if (datos) return datos;
        if (!pendiente) pendiente = refrescar().finally(() => { pendiente = null; });
        return pendiente;
    }
    function leer(tipo) {
        if (!recursos[tipo]) return anteriores.leer(tipo);
        if (!datos) throw new Error('No se han cargado los datos de la API.');
        return datos[claves[tipo] || tipo];
    }
    async function guardar(tipo, entrada) {
        if (!recursos[tipo]) return anteriores.guardar(tipo, entrada);
        const ruta = recursos[tipo] + (entrada.id ? '/' + encodeURIComponent(entrada.id) : '');
        const registro = await SGC.Api.pedir(ruta, entrada.id ? 'PATCH' : 'POST', entrada);
        const registros = leer(tipo);
        const indice = registros.findIndex(r => r.id === registro.id);
        if (indice < 0) registros.push(registro); else registros[indice] = registro;
        return registro;
    }
    async function eliminar(tipo, id) {
        await SGC.Api.pedir(recursos[tipo] + '/' + encodeURIComponent(id), 'DELETE');
        const clave = claves[tipo] || tipo;
        datos[clave] = datos[clave].filter(r => String(r.id) !== String(id));
    }
    function mostrarFallo(error) {
        if (error.status === 401) {
            sessionStorage.removeItem('sgcToken');
            sessionStorage.removeItem('usuarioActual');
            location.replace('login.html');
            return;
        }
        let aviso = document.getElementById('aviso') || document.getElementById('error-api');
        if (!aviso) {
            aviso = document.createElement('p'); aviso.id = 'error-api';
            (document.querySelector('main') || document.body).prepend(aviso);
        }
        aviso.className = 'alert alert-danger'; aviso.setAttribute('role', 'alert');
        SGC.Idioma.texto(aviso, 'No se pudo cargar la información. Compruebe que la API está disponible e intente recargar.');
        aviso.hidden = false;
        document.querySelectorAll('form button[type="submit"]').forEach(b => { b.disabled = true; });
    }
    SGC.Datos = { ...anteriores, leer, guardar, preparar, refrescar, eliminar, mostrarFallo,
        siguienteCodigo: () => leer('sefia').reduce((m, r) => Math.max(m, Number(r.codigo) || 0), 0) + 1 };
})();
