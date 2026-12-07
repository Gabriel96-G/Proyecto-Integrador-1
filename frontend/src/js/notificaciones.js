// Campana compartida por las pantallas autenticadas.
(() => {
    const contenedor = document.getElementById("notificaciones-cabecera");
    if (!contenedor || !window.SGC?.Sesion || !SGC.Api || !SGC.Idioma) return;
    const usuario = SGC.Sesion.comprobar();
    if (!usuario || !["desarrollo", "director", "vicerrectoria"].includes(usuario.rol)) return;

    const boton = document.getElementById("boton-notificaciones");
    const panel = document.getElementById("panel-notificaciones");
    const punto = document.getElementById("punto-notificaciones");
    const lista = document.getElementById("lista-notificaciones");
    const estado = document.getElementById("estado-notificaciones");
    let firma = null;
    let solicitud = 0;
    let abriendo = false;

    function estadoPanel(mensaje) {
        estado.hidden = !mensaje;
        SGC.Idioma.texto(estado, mensaje || "");
    }

    function actualizarIndicador(avisos) {
        const hayNuevas = avisos.some(aviso => aviso.leida !== true);
        punto.hidden = !hayNuevas;
        SGC.Idioma.atributo(boton, "aria-label", hayNuevas ? "Notificaciones sin leer" : "Notificaciones");
    }

    function mostrar(avisos) {
        actualizarIndicador(avisos);
        estadoPanel(avisos.length ? "" : "No hay notificaciones.");
        const actual = JSON.stringify(avisos);
        if (actual === firma) return;
        firma = actual;
        lista.replaceChildren();
        for (const aviso of avisos) {
            const elemento = document.createElement("li");
            const sinLeer = aviso.leida !== true;
            const fila = document.createElement(sinLeer ? "button" : "div");
            fila.className = "notificaciones__fila" + (sinLeer ? " notificaciones__fila--nueva" : "");
            if (sinLeer) {
                fila.type = "button";
                fila.addEventListener("click", () => abrirAviso(aviso, fila));
            }
            const mensaje = document.createElement("span");
            SGC.Idioma.texto(mensaje, aviso.mensaje);
            const datos = document.createElement("span");
            datos.className = "notificaciones__datos";
            const fecha = new Date(aviso.creado);
            if (aviso.creado && !Number.isNaN(fecha.getTime())) {
                const hora = document.createElement("time");
                hora.dateTime = fecha.toISOString();
                SGC.Idioma.fecha(hora, fecha, { dateStyle: "short", timeStyle: "short" });
                datos.append(hora);
            }
            if (sinLeer) {
                const marca = document.createElement("span");
                marca.className = "notificaciones__punto-fila";
                marca.setAttribute("aria-hidden", "true");
                const etiqueta = document.createElement("span");
                etiqueta.className = "visually-hidden";
                SGC.Idioma.texto(etiqueta, "Sin leer");
                datos.append(marca, etiqueta);
            }
            fila.append(mensaje, datos);
            elemento.append(fila);
            lista.append(elemento);
        }
    }

    async function cargar() {
        if (abriendo) return;
        const actual = ++solicitud;
        try {
            const avisos = await SGC.Api.pedir("notificaciones");
            if (actual !== solicitud || abriendo) return;
            mostrar(avisos);
        } catch (error) {
            if (actual !== solicitud || abriendo) return;
            if (error.status === 401) return SGC.Sesion.salir();
            firma = null;
            lista.replaceChildren();
            actualizarIndicador([]);
            estadoPanel("No se pudieron cargar los avisos de cursos.");
        }
    }

    async function abrirAviso(aviso, fila) {
        if (abriendo) return;
        abriendo = true;
        ++solicitud;
        fila.disabled = true;
        let refrescar = false;
        try {
            const resultado = await SGC.Api.pedir(`notificaciones/${encodeURIComponent(aviso._id)}/leer`, "PATCH");
            if (resultado.redirigir && resultado.cursoId) {
                location.assign(`curso-detalle.html?id=${encodeURIComponent(resultado.cursoId)}`);
                return;
            }
            // Ya leída en otra pestaña o el curso dejó de estar pendiente.
            refrescar = true;
        } catch (error) {
            if (error.status === 401) return SGC.Sesion.salir();
            estadoPanel("No se pudo abrir la notificación. Inténtelo de nuevo.");
        } finally {
            abriendo = false;
            fila.disabled = false;
            if (refrescar) cargar();
        }
    }

    function cerrar(devolverFoco = false) {
        panel.hidden = true;
        boton.setAttribute("aria-expanded", "false");
        if (devolverFoco) boton.focus();
    }

    boton.addEventListener("click", () => {
        if (!panel.hidden) return cerrar();
        panel.hidden = false;
        boton.setAttribute("aria-expanded", "true");
        cargar();
    });
    document.addEventListener("click", evento => {
        if (!panel.hidden && !contenedor.contains(evento.target)) cerrar();
    });
    document.addEventListener("keydown", evento => {
        if (evento.key === "Escape" && !panel.hidden) cerrar(true);
    });

    contenedor.hidden = false;
    estadoPanel("Cargando notificaciones...");
    cargar();
    // No se necesitan sockets, correo ni servicios adicionales.
    window.setInterval(() => { if (!document.hidden) cargar(); }, 10000);
    window.addEventListener("focus", cargar);
    window.addEventListener("pageshow", cargar);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) cargar(); });
})();
