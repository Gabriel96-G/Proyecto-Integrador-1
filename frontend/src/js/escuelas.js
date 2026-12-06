// HU-13 y HU-16: Registro y modificación de escuelas mediante la API.

const formulario = document.getElementById("formulario-escuela");
const campoCodigo = document.getElementById("codigo");
const campoNombre = document.getElementById("nombre");
const campoDirector = document.getElementById("director-asociado");
const botonGuardar = document.getElementById("guardar-escuela");

const mensajeCodigo = document.getElementById("codigo-mensaje");
const mensajeNombre = document.getElementById("nombre-mensaje");
const mensajeDirector = document.getElementById("director-mensaje");
const mensajeResultado = document.getElementById("mensaje-resultado");

let codigoOriginal = new URLSearchParams(window.location.search).get("codigo");
const modificando = codigoOriginal !== null;
let escuelaOriginal = null;
let directoresActivos = [];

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
    SGC.Idioma.texto(mensajeDirector, "");
    mensajeResultado.hidden = true;
}

function agregarDirector(director) {
    const opcion = document.createElement("option");
    opcion.value = director.id;
    opcion.textContent = director.nombre;
    campoDirector.appendChild(opcion);
}

async function cargarFormulario() {
    botonGuardar.disabled = true;
    try {
        const usuarios = await SGC.Api.pedir("usuarios");
        directoresActivos = usuarios
            .filter(usuario => usuario.rol === "director" && usuario.estado === "activo")
            .map(usuario => ({
                id: usuario.id,
                nombre: [usuario.nombre, usuario.primerApellido, usuario.segundoApellido].filter(Boolean).join(" ")
            }));
        directoresActivos.forEach(agregarDirector);
        if (!modificando) {
            botonGuardar.disabled = false;
            return;
        }

        SGC.Idioma.texto(document.querySelector("title"), "Modificar escuela");
        SGC.Idioma.texto(document.getElementById("titulo-escuela"), "Modificar escuela");
        SGC.Idioma.texto(document.getElementById("ruta-escuela"), "Catálogos / Escuelas / Modificar registro");
        SGC.Idioma.texto(botonGuardar, "Guardar cambios");

        escuelaOriginal = (await SGC.Escuelas.listar()).find(registro =>
            String(registro.codigo).trim().toUpperCase() === codigoOriginal.trim().toUpperCase()
        );

        if (!escuelaOriginal) {
            mostrarAviso("No se encontró la escuela. Vuelva al listado.", "error");
            return;
        }

        campoCodigo.value = escuelaOriginal.codigo;
        campoNombre.value = escuelaOriginal.nombre;
        const coincidencias = directoresActivos.filter(director => escuelaOriginal.directorId
            ? director.id === escuelaOriginal.directorId
            : director.nombre === escuelaOriginal.directorAsociado);
        campoDirector.value = coincidencias.length === 1 ? coincidencias[0].id : "";
        botonGuardar.disabled = false;
    } catch (error) {
        mostrarAviso("No se pudieron cargar los datos. Vuelva al listado y revise los registros.", "error");
        botonGuardar.disabled = true;
    }
}

cargarFormulario();

formulario.addEventListener("submit", async function (evento) {
    evento.preventDefault();
    if (botonGuardar.disabled) return;
    limpiarMensajes();

    const codigo = campoCodigo.value.trim().toUpperCase();
    const nombre = campoNombre.value.trim();
    const director = directoresActivos.find(usuario => usuario.id === campoDirector.value);
    let hayErrores = false;

    if (!codigo) {
        mostrarError(campoCodigo, mensajeCodigo, "Ingrese el código.");
        hayErrores = true;
    }
    if (!nombre) {
        mostrarError(campoNombre, mensajeNombre, "Ingrese el nombre.");
        hayErrores = true;
    }
    if (!director) {
        mostrarError(campoDirector, mensajeDirector, "Seleccione un director activo.");
        hayErrores = true;
    }

    if (hayErrores) {
        mostrarAviso("Revise los campos señalados.", "error");
        formulario.querySelector(".is-invalid").focus();
        return;
    }

    botonGuardar.disabled = true;
    try {
        const datos = { codigo, nombre, directorId: director.id, directorAsociado: director.nombre };
        await SGC.Escuelas.guardar(datos, escuelaOriginal);
        mostrarMensajeExito(
            modificando ? "La escuela se modificó con éxito." : "La escuela se guardó con éxito.",
            "escuelas-listado.html"
        );
    } catch (error) {
        if (error.status === 409) mostrarError(campoCodigo, mensajeCodigo, error.message);
        if (error.campos?.directorAsociado) mostrarError(campoDirector, mensajeDirector, error.campos.directorAsociado);
        mostrarAviso(error.status === 409 ? error.message : "No se pudo guardar la escuela. Intente nuevamente.", "error");
        botonGuardar.disabled = false;
    }
});

formulario.addEventListener("input", limpiarMensajes);
