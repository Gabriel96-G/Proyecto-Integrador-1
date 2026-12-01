// HU-44, HU-45 y HU-46: Listado, búsqueda y acceso a la edición de niveles.

const tablaNiveles = document.getElementById("tabla-niveles");
const cuerpoTabla = document.getElementById("cuerpo-tabla-niveles");
const mensajeListado = document.getElementById("mensaje-listado");
const campoBusqueda = document.getElementById("buscar-nivel");
let niveles = [];

// Permite buscar sin distinguir mayúsculas ni tildes.
function normalizarTexto(texto) {
    return String(texto ?? "").trim().toLowerCase()
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function agregarFila(nivel) {
    const fila = document.createElement("tr");

    const codigo = document.createElement("td");
    codigo.className = "tabla__codigo";
    codigo.textContent = nivel.codigo;

    const nombre = document.createElement("td");
    nombre.textContent = nivel.nombre;

    const descripcion = document.createElement("td");
    descripcion.textContent = nivel.descripcion;

    const accion = document.createElement("td");
    const editar = document.createElement("a");
    editar.className = "enlace-accion";
    SGC.Idioma.texto(editar, "Editar");
    editar.href = "niveles-complejidad-formulario.html?codigo=" + encodeURIComponent(nivel.codigo);
    SGC.Idioma.atributo(editar, "aria-label", "Editar nivel " + nivel.nombre);
    accion.appendChild(editar);
    agregarEliminarNivel(accion, nivel);

    fila.append(codigo, nombre, descripcion, accion);
    cuerpoTabla.appendChild(fila);
}

function mostrarNiveles() {
    const texto = normalizarTexto(campoBusqueda.value);
    const filtrados = niveles.filter(nivel =>
        normalizarTexto(nivel.codigo).includes(texto) ||
        normalizarTexto(nivel.nombre).includes(texto)
    );

    cuerpoTabla.replaceChildren();
    tablaNiveles.hidden = !filtrados.length;
    mensajeListado.hidden = !!filtrados.length;

    if (!filtrados.length) {
        SGC.Idioma.texto(mensajeListado, niveles.length
            ? "No se encontraron niveles con ese código o nombre."
            : "No existen niveles de complejidad registrados.");
        return;
    }

    filtrados.forEach(agregarFila);
}

async function cargarNiveles() {
    try {
        niveles = await SGC.NivelesComplejidad.listar();
        mostrarNiveles();
    } catch (error) {
        tablaNiveles.hidden = true;
        mensajeListado.hidden = false;
        SGC.Idioma.texto(mensajeListado, "No se pudieron cargar los niveles de complejidad.");
    }
}

const agregarEliminarNivel = SGC.EliminacionCatalogo.preparar(
    "nivelComplejidad",
    cargarNiveles,
    campoBusqueda,
    {
        comprobar: false,
        eliminar: ({ id }) => SGC.Api.pedir("niveles-complejidad/" + encodeURIComponent(id), "DELETE")
    }
);

campoBusqueda.addEventListener("input", mostrarNiveles);
window.addEventListener("pageshow", cargarNiveles);
