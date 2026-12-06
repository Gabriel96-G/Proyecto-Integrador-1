// Un solo panel: la sesión determina qué módulos aparecen.
(() => {
    const usuario = SGC.Sesion.comprobar();
    if (!usuario) return;
    document.getElementById("nombre-usuario").textContent = usuario.nombre;
    SGC.Idioma.rol(document.getElementById("rol-usuario"), usuario.rol);
    const soloReportes = ["rectoria", "vicerrectoria"].includes(usuario.rol);
    document.getElementById("aviso-reportes").hidden = !soloReportes;
    document.getElementById("elegir-modulo").hidden = soloReportes;
    document.getElementById("panel-inicio").hidden = false;

    const panelAvisos = document.getElementById("avisos-cursos");
    const listaAvisos = document.getElementById("lista-avisos-cursos");

    async function cargarAvisos() {
        try {
            const avisos = await SGC.Api.pedir("notificaciones");
            for (const aviso of avisos) {
                const elemento = document.createElement("li");
                const enlace = document.createElement("a");
                enlace.href = `curso-detalle.html?id=${encodeURIComponent(aviso.cursoId)}`;
                enlace.className = "link-light text-decoration-underline";
                const mensaje = document.createElement("span");
                SGC.Idioma.texto(mensaje, aviso.mensaje);
                enlace.append(mensaje);
                elemento.append(enlace, " ");
                const fecha = new Date(aviso.creado);
                if (aviso.creado && !Number.isNaN(fecha.getTime())) {
                    const hora = document.createElement("time");
                    hora.dateTime = fecha.toISOString();
                    SGC.Idioma.fecha(hora, fecha, { dateStyle: "short", timeStyle: "short" });
                    elemento.append(hora);
                }
                listaAvisos.append(elemento);
            }
            panelAvisos.hidden = avisos.length === 0;
        } catch (error) {
            if (error.status === 401) {
                SGC.Sesion.salir();
                return;
            }
            document.getElementById("aviso-carga-notificaciones").hidden = false;
            panelAvisos.hidden = false;
        }
    }

    cargarAvisos();
})();
