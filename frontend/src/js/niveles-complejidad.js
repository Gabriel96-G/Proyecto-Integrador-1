// HU-43 y HU-46: Registro y modificación de niveles de complejidad mediante la API.

const formulario = document.getElementById("formulario-nivel");
const campoCodigo = document.getElementById("codigo");
const campoNombre = document.getElementById("nombre");
const campoDescripcion = document.getElementById("descripcion");
const botonGuardar = document.getElementById("guardar-nivel");

const mensajeCodigo = document.getElementById("codigo-mensaje");
const mensajeNombre = document.getElementById("nombre-mensaje");
const mensajeDescripcion = document.getElementById("descripcion-mensaje");
const mensajeResultado = document.getElementById("mensaje-resultado");

let codigoOriginal = new URLSearchParams(window.location.search).get("codigo");
const modificando = codigoOriginal !== null;
let nivelOriginal = null;

function mostrarError(campo, lugarMensaje, texto) {
    campo.classList.add("is-invalid");
    campo.setAttribute("aria-invalid", "true");
    SGC.Idioma.texto(lugarMensaje, texto);
}

function mostrarAviso(texto, tipo) {
    SGC.Idioma.texto(mensajeResultado, texto);
    mensajeResultado.className = tipo === "error"
        ? "alert alert-danger aviso aviso--error"
        : "alert alert-success aviso aviso--confirmacion";
    mensajeResultado.hidden = false;
}

function limpiarMensajes() {
    formulario.querySelectorAll(".is-invalid").forEach(campo => {
        campo.classList.remove("is-invalid");
        campo.removeAttribute("aria-invalid");
    });
    SGC.Idioma.texto(mensajeCodigo, "");
    SGC.Idioma.texto(mensajeNombre, "");
    SGC.Idioma.texto(mensajeDescripcion, "");
    mensajeResultado.hidden = true;
}

async function cargarFormulario() {
    if (!modificando) return;
    botonGuardar.disabled = true;
    SGC.Idioma.texto(document.querySelector("title"), "Modificar nivel de complejidad");
    SGC.Idioma.texto(document.getElementById("titulo-nivel"), "Modificar nivel de complejidad");
    SGC.Idioma.texto(document.getElementById("ruta-nivel"), "Catálogos / Niveles de complejidad / Modificar registro");
    SGC.Idioma.texto(botonGuardar, "Guardar cambios");

    try {
        nivelOriginal = (await SGC.NivelesComplejidad.listar()).find(registro =>
            String(registro.codigo).trim() === codigoOriginal.trim()
        );

        if (!nivelOriginal) {
            mostrarAviso("No se encontró el nivel. Vuelva al listado.", "error");
            return;
        }

        campoCodigo.value = nivelOriginal.codigo;
        campoNombre.value = nivelOriginal.nombre;
        campoDescripcion.value = nivelOriginal.descripcion || "";
        botonGuardar.disabled = false;
    } catch (error) {
        mostrarAviso("No se pudieron cargar los datos. Vuelva al listado y revise los registros.", "error");
    }
}

cargarFormulario();

async function guardar() {
    if (botonGuardar.disabled) return;
    limpiarMensajes();

    const codigo = campoCodigo.value.trim();
    const nombre = campoNombre.value.trim();
    const descripcion = campoDescripcion.value.trim();
    let hayErrores = false;

    if (!/^\d+$/.test(codigo)) {
        mostrarError(campoCodigo, mensajeCodigo, "Ingrese un código numérico válido.");
        hayErrores = true;
    }
    if (!nombre) {
        mostrarError(campoNombre, mensajeNombre, "Ingrese el nombre.");
        hayErrores = true;
    }
    if (!descripcion) {
        mostrarError(campoDescripcion, mensajeDescripcion, "Ingrese la descripción.");
        hayErrores = true;
    }

    if (hayErrores) {
        mostrarAviso("Revise los campos señalados.", "error");
        formulario.querySelector(".is-invalid").focus();
        return;
    }

    botonGuardar.disabled = true;
    try {
        const niveles = await SGC.NivelesComplejidad.listar();
        const indice = modificando ? niveles.findIndex(nivel =>
            String(nivel.id) === String(nivelOriginal?.id)
        ) : -1;

        if (modificando && indice === -1) {
            mostrarAviso("El nivel ya no está disponible. Vuelva al listado.", "error");
            return;
        }

        const codigoRepetido = niveles.some((nivel, posicion) =>
            posicion !== indice && String(nivel.codigo).trim() === codigo
        );
        const nombreRepetido = niveles.some((nivel, posicion) =>
            posicion !== indice && nivel.nombre.trim().toLowerCase() === nombre.toLowerCase()
        );

        if (codigoRepetido) {
            mostrarError(campoCodigo, mensajeCodigo, "Ya existe un nivel con este código.");
            hayErrores = true;
        }
        if (nombreRepetido) {
            mostrarError(campoNombre, mensajeNombre, "Ya existe un nivel con este nombre.");
            hayErrores = true;
        }
        if (hayErrores) {
            mostrarAviso("Revise los campos señalados.", "error");
            formulario.querySelector(".is-invalid").focus();
            botonGuardar.disabled = false;
            return;
        }

        await SGC.NivelesComplejidad.guardar({ codigo, nombre, descripcion }, nivelOriginal);
        mostrarMensajeExito(
            modificando ? "Los cambios del nivel se guardaron correctamente." :
                "El nivel de complejidad se registró correctamente.",
            "niveles-complejidad-listado.html"
        );
    } catch (error) {
        mostrarAviso(error.status === 409 ? error.message : "No se pudo guardar el nivel. Intente nuevamente.", "error");
        botonGuardar.disabled = false;
    }
}

formulario.addEventListener("submit", evento => {
    evento.preventDefault();
    if (navigator.locks) navigator.locks.request("sgc-cursos", guardar);
    else guardar();
});
formulario.addEventListener("input", limpiarMensajes);
