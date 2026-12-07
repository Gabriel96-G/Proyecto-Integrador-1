// Convierte los avisos nativos del navegador en alertas del sistema, sin omitir sus restricciones.
(() => {
    const estados = new Map();
    let siguienteId = 0;

    function etiqueta(campo) {
        return campo.labels?.[0]?.textContent.trim().replace(/\s*\*\s*$/, '') || campo.name || campo.id || '';
    }

    function mensaje(campo) {
        const v = campo.validity;
        const nombre = etiqueta(campo);
        if (v.valueMissing) return `Complete el campo ${nombre}.`;
        if (v.typeMismatch && campo.type === 'email') return 'Ingrese un correo electrónico válido.';
        if (campo.autocomplete === 'one-time-code') return 'Ingrese un código de recuperación de seis dígitos.';
        if (v.tooShort) return `El campo ${nombre} debe tener al menos ${campo.minLength} caracteres.`;
        if (v.tooLong) return `El campo ${nombre} admite hasta ${campo.maxLength} caracteres.`;
        if (v.rangeUnderflow) return `El campo ${nombre} debe ser mayor o igual que ${campo.min}.`;
        if (v.rangeOverflow) return `El campo ${nombre} debe ser menor o igual que ${campo.max}.`;
        return `Revise el valor del campo ${nombre}.`;
    }

    function estado(formulario) {
        if (estados.has(formulario)) return estados.get(formulario);
        // En autenticación se reutiliza la misma alerta que muestra las respuestas de la API.
        const cuenta = ['formulario-login', 'cambiar-clave', 'recuperar-clave'].includes(formulario.id);
        let aviso = cuenta && (formulario.querySelector('#mensaje-login') || document.getElementById('aviso'));
        if (!aviso) {
            aviso = document.createElement('p');
            aviso.id = 'aviso-validacion-' + ++siguienteId;
            aviso.hidden = true;
            formulario.prepend(aviso);
        }
        const datos = { formulario, aviso, campos: new Map(), pendiente: false, ultimo: null };
        estados.set(formulario, datos);
        return datos;
    }

    function marcar(campo, datos) {
        if (!datos.campos.has(campo)) {
            const descripciones = (campo.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
            datos.campos.set(campo, {
                clase: campo.classList.contains('is-invalid'), aria: campo.getAttribute('aria-invalid'),
                descripcion: descripciones.includes(datos.aviso.id)
            });
            if (!descripciones.includes(datos.aviso.id)) {
                campo.setAttribute('aria-describedby', [...descripciones, datos.aviso.id].join(' '));
            }
        }
        campo.classList.add('is-invalid');
        campo.setAttribute('aria-invalid', 'true');
    }

    function desmarcar(campo, datos) {
        const anterior = datos.campos.get(campo);
        if (!anterior) return;
        if (!anterior.clase) campo.classList.remove('is-invalid');
        if (anterior.aria === null) campo.removeAttribute('aria-invalid');
        else campo.setAttribute('aria-invalid', anterior.aria);
        if (!anterior.descripcion) {
            const descripciones = (campo.getAttribute('aria-describedby') || '').split(/\s+/)
                .filter(id => id && id !== datos.aviso.id);
            if (descripciones.length) campo.setAttribute('aria-describedby', descripciones.join(' '));
            else campo.removeAttribute('aria-describedby');
        }
        datos.campos.delete(campo);
    }

    function esNuestroAviso(datos) {
        const original = window.SGC?.Idioma?.original(datos.aviso) ?? datos.aviso.textContent;
        return datos.ultimo !== null && original === datos.ultimo;
    }

    function limpiar(datos) {
        for (const campo of datos.campos.keys()) desmarcar(campo, datos);
        if (esNuestroAviso(datos)) datos.aviso.hidden = true;
        datos.ultimo = null;
    }

    function actualizar(datos, enfocar = false) {
        for (const campo of datos.campos.keys()) {
            if (!campo.willValidate || campo.validity.valid) desmarcar(campo, datos);
        }
        const campos = [...datos.campos.keys()];
        if (!campos.length) { limpiar(datos); return; }
        if (!enfocar && !esNuestroAviso(datos)) { limpiar(datos); return; }
        const primero = campos.find(campo => campo.getClientRects().length) || campos[0];
        datos.ultimo = mensaje(primero);
        datos.aviso.className = 'alert alert-danger aviso aviso--error';
        datos.aviso.setAttribute('role', 'alert');
        if (window.SGC?.Idioma) SGC.Idioma.texto(datos.aviso, datos.ultimo);
        else datos.aviso.textContent = datos.ultimo;
        datos.aviso.hidden = false;
        if (enfocar) primero.focus();
    }

    // invalid no burbujea: se escucha en captura, tanto al enviar como al usar checkValidity().
    document.addEventListener('invalid', evento => {
        const campo = evento.target;
        if (!campo.form || !campo.validity) return;
        evento.preventDefault(); // Evita el globo nativo, pero el formulario sigue siendo inválido.
        const datos = estado(campo.form);
        marcar(campo, datos);
        if (datos.pendiente) return;
        datos.pendiente = true;
        setTimeout(() => {
            datos.pendiente = false;
            actualizar(datos, true);
        }, 0);
    }, true);

    for (const tipo of ['input', 'change']) {
        document.addEventListener(tipo, evento => {
            const datos = estados.get(evento.target.form);
            if (datos?.campos.has(evento.target) && !datos.pendiente) actualizar(datos);
        }, true);
    }
    document.addEventListener('submit', evento => {
        const datos = estados.get(evento.target);
        if (datos && !datos.pendiente) limpiar(datos);
    }, true);
    document.addEventListener('reset', evento => {
        const datos = estados.get(evento.target);
        if (datos) limpiar(datos);
    }, true);
    window.addEventListener('idioma:cambiado', () => {
        for (const datos of estados.values()) if (datos.campos.size && !datos.pendiente) actualizar(datos);
    });
})();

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
