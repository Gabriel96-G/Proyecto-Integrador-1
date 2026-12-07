// Se ejecuta antes de idioma.js y sesion.js: ambos necesitan estos elementos.
(() => {
    const cabecera = document.querySelector("header[data-raiz]");
    if (!cabecera) return;
    const menu = document.querySelector("nav[data-seccion]");
    const raiz = cabecera.dataset.raiz; // "./" desde index; "../" desde pages.

    cabecera.innerHTML = `
        <a class="cabecera__marca" href="${menu ? "inicio.html" : raiz + "index.html"}">
            <img class="cabecera__logo" src="${raiz}img/logo-cenfotec.png" alt="Universidad CENFOTEC">
        </a>
        <span class="cabecera__nombre" data-i18n="gestionCurricular">Gestión curricular</span>
        ${menu ? `<button class="navbar-toggler" type="button"
            data-bs-toggle="collapse" data-bs-target="#menu-principal"
            aria-controls="menu-principal" aria-expanded="false" data-i18n="menu">Menú</button>` :
        '<span class="cabecera__institucion">Universidad CENFOTEC</span>'}
        ${menu ? `<div class="notificaciones" id="notificaciones-cabecera" hidden>
            <button type="button" class="btn notificaciones__boton" id="boton-notificaciones"
                aria-controls="panel-notificaciones" aria-expanded="false"
                aria-label="Notificaciones" data-i18n-aria-label="campanaNotificaciones">
                <svg class="icono" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"></path>
                    <path d="M10 21a2 2 0 0 0 4 0"></path>
                </svg>
                <span id="punto-notificaciones" class="notificaciones__punto-campana" aria-hidden="true" hidden></span>
            </button>
            <section class="notificaciones__panel" id="panel-notificaciones" aria-labelledby="titulo-notificaciones" hidden>
                <h2 id="titulo-notificaciones" data-i18n="campanaNotificaciones">Notificaciones</h2>
                <p id="estado-notificaciones" class="notificaciones__estado" role="status" hidden></p>
                <ul id="lista-notificaciones" class="notificaciones__lista"></ul>
            </section>
        </div>` : ""}
        <form id="formulario-idioma" class="selector-idioma">
            <label for="idioma" data-i18n="idioma">Idioma</label>
            <select class="form-select" id="idioma" name="idioma">
                <option value="es" lang="es">Español</option>
                <option value="en" lang="en">English</option>
            </select>
            <button class="btn" type="submit" data-i18n="aplicarIdioma">Aplicar</button>
            <span id="estado-idioma" class="visually-hidden selector-idioma__estado" role="status" aria-live="polite"></span>
        </form>`;

    if (!menu) return; // Las pantallas públicas no tienen menú ni cierre de sesión.
    const opciones = [
        ["inicio", "Inicio"], ["usuarios", "Usuarios"],
        ["catalogos", "Catálogos"], ["cursos", "Cursos"], ["reportes", "Reportes", "cursos"]
    ];
    const enlaces = opciones.map(([clave, nombre, icono = clave]) => `
        <li class="nav-item navegacion__item">
            <a class="nav-link navegacion__enlace" href="${clave}.html"
               ${clave === menu.dataset.seccion ? 'aria-current="page"' : ""}>
                <img class="icono-menu" src="${raiz}img/${icono}.svg" alt="">
                <span data-i18n="${clave}">${nombre}</span>
            </a>
        </li>`).join("");
    menu.innerHTML = `
        <div class="collapse navbar-collapse flex-column align-items-stretch gap-3" id="menu-principal">
            <ul class="nav navegacion__lista">${enlaces}</ul>
            <a class="navegacion__salir" href="login.html">
                <img class="icono-menu" src="${raiz}img/cerrar.svg" alt="">
                <span data-i18n="cerrarSesion">Cerrar sesión</span>
            </a>
        </div>`;

    const panel = document.getElementById("menu-principal");
    const boton = cabecera.querySelector(".navbar-toggler");
    // Escape cierra el menú móvil y devuelve el foco al botón que lo abrió.
    document.addEventListener("keydown", evento => {
        if (evento.key === "Escape" && panel.classList.contains("show") &&
            boton.offsetWidth && (panel.contains(evento.target) || evento.target === boton)) {
            bootstrap.Collapse.getInstance(panel)?.hide();
            boton.focus();
        }
    });

    // Si el CDN no responde, mostrar los enlaces para que se pueda navegar y salir.
    document.addEventListener("DOMContentLoaded", () => {
        if (!window.bootstrap?.Collapse) {
            panel.classList.remove("collapse");
            boton.hidden = true;
        }
        // Todas las pantallas autenticadas comparten esta cabecera.
        const script = document.createElement("script");
        script.src = raiz + "js/notificaciones.js";
        document.head.append(script);
    });
})();
