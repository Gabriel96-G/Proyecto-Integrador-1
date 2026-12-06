// HU-14, HU-15 y HU-17: listado, búsqueda y eliminación de escuelas.
const tablaEscuelas = document.getElementById("tabla-escuelas");
const cuerpoTabla = document.getElementById("cuerpo-tabla-escuelas");
const mensajeListado = document.getElementById("mensaje-listado");
const campoBusqueda = document.getElementById("buscar-escuela");
const aviso = document.getElementById("aviso-escuela");
const dialogo = document.getElementById("confirmar-eliminar");
const { normalizar } = SGC.Datos;
let listado;
let cargaActual = 0;
let pendiente = null;

function avisar(texto, exito = false) {
    SGC.Idioma.texto(aviso, texto);
    aviso.className = exito ? "alert alert-success" : "alert alert-warning";
    aviso.hidden = false;
}

function asociadas(carreras, escuela) {
    return carreras.filter(carrera => {
        const referencia = String(carrera.escuelaId ?? carrera.escuela ?? "");
        return referencia !== "" && (referencia === escuela.id || referencia === String(escuela.codigo));
    });
}

function agregarFila(escuela, carreras) {
    const fila = cuerpoTabla.insertRow();
    fila.insertCell().textContent = escuela.codigo;
    fila.cells[0].className = "tabla__codigo";
    fila.insertCell().textContent = escuela.nombre;
    fila.insertCell().textContent = escuela.directorAsociado;
    const nombres = asociadas(carreras, escuela).map(c => c.nombre);
    const celda = fila.insertCell();
    if (nombres.length) celda.textContent = nombres.join(", ");
    else SGC.Idioma.texto(celda, "Sin carreras asociadas");

    const accion = fila.insertCell();
    const editar = document.createElement("a");
    editar.className = "enlace-accion";
    editar.href = "escuelas-formulario.html?codigo=" + encodeURIComponent(escuela.codigo);
    SGC.Idioma.texto(editar, "Editar");
    SGC.Idioma.atributo(editar, "aria-label", "Editar escuela " + escuela.nombre);

    const eliminar = document.createElement("button");
    eliminar.type = "button";
    eliminar.className = "btn btn-outline-danger btn-sm ms-2";
    SGC.Idioma.texto(eliminar, "Eliminar");
    eliminar.addEventListener("click", () => prepararEliminacion(escuela));
    accion.append(editar, eliminar);
}

function mostrarEscuelas() {
    if (!listado) return;
    const { escuelas, carreras } = listado;
    cuerpoTabla.replaceChildren();
    const texto = normalizar(campoBusqueda.value);
    const visibles = escuelas.filter(e =>
        normalizar(e.codigo).includes(texto) || normalizar(e.nombre).includes(texto)
    );

    visibles.forEach(e => agregarFila(e, carreras));
    tablaEscuelas.hidden = !visibles.length;
    mensajeListado.hidden = !!visibles.length;
    if (!visibles.length) SGC.Idioma.texto(mensajeListado, escuelas.length
        ? "No se encontraron escuelas con ese código o nombre."
        : "No existen escuelas registradas.");
}

async function listarEscuelas() {
    const carga = ++cargaActual;
    try {
        const [escuelas, carreras] = await Promise.all([
            SGC.Escuelas.listar(),
            SGC.Api.pedir("carreras")
        ]);
        if (carga !== cargaActual) return;
        if (!Array.isArray(carreras)) throw new Error("Se esperaba una lista de carreras.");
        listado = { escuelas, carreras };
        mostrarEscuelas();
    } catch (error) {
        if (carga !== cargaActual) return;
        listado = null;
        tablaEscuelas.hidden = true;
        mensajeListado.hidden = false;
        SGC.Idioma.texto(mensajeListado, "No se pudo cargar el listado de escuelas.");
    }
}

function prepararEliminacion(escuela) {
    pendiente = escuela;
    aviso.hidden = true;
    document.getElementById("escuela-elegida").textContent = escuela.codigo + " · " + escuela.nombre;
    dialogo.returnValue = "";
    dialogo.showModal();
}

dialogo.addEventListener("close", async () => {
    const escuela = pendiente;
    pendiente = null;
    if (!escuela || dialogo.returnValue !== "eliminar") return;

    try {
        await SGC.Escuelas.eliminar(escuela);
        await listarEscuelas();
        avisar("Se eliminó la escuela.", true);
        campoBusqueda.focus();
    } catch (error) {
        avisar(error.message || "No se pudo eliminar la escuela.");
    }
});

campoBusqueda.addEventListener("input", mostrarEscuelas);
window.addEventListener("pageshow", listarEscuelas);
