// Reglas del panel para las pantallas disponibles en esta iteración.
window.SGC = window.SGC || {};
SGC.Sesion = (() => {
    const roles = ["administrador", "director", "desarrollo", "rectoria", "vicerrectoria"];
    const cursos = ["cursos.html", "curso-detalle.html", "curso-formulario.html"];

    function permite(rol, pagina) {
        if (!roles.includes(rol)) return false;
        if (rol === "administrador") return true;
        if (["inicio.html", "cambiar-contrasena.html"].includes(pagina)) return true;
        if (pagina === "reportes.html") return ["rectoria", "vicerrectoria"].includes(rol);
        if (rol === "vicerrectoria") {
    return ["cursos.html", "curso-detalle.html"].includes(pagina);
}
        return ["director", "desarrollo"].includes(rol) && cursos.includes(pagina);
    }

    function salir() {
        sessionStorage.removeItem("usuarioActual");
        location.replace("login.html");
    }

    function comprobar() {
        try {
            const usuario = JSON.parse(sessionStorage.getItem("usuarioActual"));
            if (!usuario?.id || usuario.origen !== "api" || !roles.includes(usuario.rol) ||
                (usuario.estado && usuario.estado !== "activo")) return salir();

            const pagina = location.pathname.split("/").pop();
            if (!permite(usuario.rol, pagina)) {
                location.replace("inicio.html");
                return;
            }

            document.querySelectorAll("nav a[href], .modulos a[href]").forEach(enlace => {
                if (enlace.closest(".navegacion__salir")) return;
                if (!permite(usuario.rol, enlace.pathname.split("/").pop())) {
                    (enlace.closest(".modulo, li") || enlace).hidden = true;
                }
            });
            return usuario;
        } catch {
            salir();
        }
    }

    return { roles, comprobar, salir };
})();

if (!document.getElementById("formulario-login")) {
    SGC.Sesion.comprobar();
    window.addEventListener("pageshow", async () => {
    const usuario = SGC.Sesion.comprobar();
    if (usuario?.origen !== "api") return;

    try {
        const base = window.SGC_API_URL || "/api";
        const respuesta = await fetch(`${base}/sesion`, { cache: "no-store" });

        if (!respuesta.ok) {
            SGC.Sesion.salir();
            return;
        }

        const sesion = await respuesta.json();
        if (sesion.id !== usuario.id || sesion.rol !== usuario.rol) {
            SGC.Sesion.salir();
        }
    } catch {
        SGC.Sesion.salir();
    }
});
    document.addEventListener("click", async evento => {
        if (evento.target.closest("a.navegacion__salir")) {
            evento.preventDefault();
            if (SGC.Sesion.comprobar()?.origen === "api") {
    try {
        const base = window.SGC_API_URL || "/api";
        const respuesta = await fetch(`${base}/sesion`, { method: "DELETE" });
        if (!respuesta.ok && respuesta.status !== 401) {
            throw new Error("El servidor rechazó el cierre de sesión.");
        }
    } catch {
        window.alert("No se pudo cerrar la sesión. Volvé a intentarlo.");
        return;
    }
}
            SGC.Sesion.salir();
        }
    });
}
