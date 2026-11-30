/*
 * HU-39 - Listado de metodologías de aprendizaje
 * HU-40 - Búsqueda de metodologías
 * Proyecto Integrador 1 - Universidad CENFOTEC
 */

document.addEventListener("DOMContentLoaded", function () {
  const tabla = document.getElementById("tabla-metodologias");
  const cuerpoTabla = document.getElementById("cuerpo-tabla-metodologias");
  const mensajeListado = document.getElementById("mensaje-listado");
  const campoBusqueda = document.getElementById("buscar-metodologias");
  const agregarEliminar = SGC.EliminacionCatalogo.preparar("metodologia", cargarMetodologias, campoBusqueda, {
    comprobar: false,
    eliminar: ({ id }) => SGC.Api.pedir("metodologias/" + encodeURIComponent(id), "DELETE"),
  });
  let cargaActual = 0;
  let registros = null;

  function mostrarMensaje(texto, error = false) {
    tabla.hidden = true;
    mensajeListado.className = error ? "alert alert-danger" : "alert estado-vacio";
    mensajeListado.setAttribute("role", error ? "alert" : "status");
    SGC.Idioma.texto(mensajeListado, texto);
    mensajeListado.hidden = false;
  }

  // HU-40: Buscar metodologías por código o nombre.
  function filtrarMetodologias(metodologias) {
    const busqueda = campoBusqueda.value.trim().toLowerCase();

    return metodologias.filter(function (metodologia) {
      const codigo = String(metodologia.codigo ?? "").toLowerCase();
      const nombre = String(metodologia.nombre ?? "").toLowerCase();

      // CP-093: Buscar por código o nombre.
      return codigo.includes(busqueda) || nombre.includes(busqueda);
    });
  }

  async function cargarMetodologias() {
    const carga = ++cargaActual;
    try {
      const resultado = await SGC.Api.pedir("metodologias");
      if (carga !== cargaActual) return;
      registros = resultado;
      mostrarListado();
    } catch (error) {
      if (carga !== cargaActual) return;
      registros = null;
      if (error.status === 401) return SGC.Sesion.salir();
      mostrarMensaje(error.message, true);
    }
  }

  function mostrarListado() {
    if (!registros) return;
    cuerpoTabla.replaceChildren();
    const metodologias = registros;
    // CP-092: Mostrar mensaje cuando no existen registros.
      if (metodologias.length === 0) {
        mostrarMensaje("No existen metodologías de aprendizaje registradas.");

        return;
      }

      // HU-40: Aplicar la búsqueda por código o nombre.
      const metodologiasFiltradas = filtrarMetodologias(metodologias);

      // CP-095: Mostrar mensaje cuando no hay coincidencias.
      if (metodologiasFiltradas.length === 0) {
        mostrarMensaje("No se encontraron metodologías que coincidan con la búsqueda.");

        return;
      }

      // CP-091: Mostrar las metodologías registradas.
      tabla.hidden = false;
      mensajeListado.hidden = true;
      SGC.Idioma.texto(mensajeListado, "");

      metodologiasFiltradas.forEach(function (metodologia) {
        const fila = document.createElement("tr");

        const celdaCodigo = document.createElement("td");
        celdaCodigo.className = "tabla__codigo";
        celdaCodigo.textContent = metodologia.codigo ?? "";

        const celdaNombre = document.createElement("td");
        celdaNombre.textContent = metodologia.nombre ?? "";

        const celdaDescripcion = document.createElement("td");
        celdaDescripcion.textContent = metodologia.descripcion ?? "";

        // HU-41: Enlace para editar la metodología.
        const celdaAccion = document.createElement("td");
        const enlaceEditar = document.createElement("a");

        SGC.Idioma.texto(enlaceEditar, "Editar");
        enlaceEditar.className = "enlace-accion";

        enlaceEditar.href =
          "metodologias-formulario.html?id=" + encodeURIComponent(metodologia.id);

        SGC.Idioma.atributo(enlaceEditar, 'aria-label', "Editar metodología " + metodologia.nombre);

        celdaAccion.appendChild(enlaceEditar);
        agregarEliminar(celdaAccion, metodologia);

        fila.appendChild(celdaCodigo);
        fila.appendChild(celdaNombre);
        fila.appendChild(celdaDescripcion);
        fila.appendChild(celdaAccion);

        cuerpoTabla.appendChild(fila);
      });
  }

  campoBusqueda.addEventListener("input", mostrarListado);
  window.addEventListener("pageshow", cargarMetodologias);
});
