// HU-49: Listado de casas certificadoras
// Incluye búsqueda por código o nombre.

document.addEventListener("DOMContentLoaded", function () {
  const tabla = document.getElementById("tabla-casas-certificadoras");
  const cuerpoTabla = document.getElementById("cuerpo-tabla-casas");
  const mensajeListado = document.getElementById("mensaje-listado");

  const campoBusqueda = document.getElementById("buscar-casas-certificadoras");
  const agregarEliminar = SGC.EliminacionCatalogo.preparar("casaCertificadora", cargarCasasCertificadoras, campoBusqueda, {
    comprobar: false,
    eliminar: ({ id }) => SGC.Api.pedir("casas-certificadoras/" + encodeURIComponent(id), "DELETE"),
  });
  let registros = null;
  let cargaActual = 0;

  // Normalizar texto para realizar búsquedas.
  function normalizarTexto(texto) {
    return String(texto ?? "").trim().normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
  }

  // Ocultar la tabla y limpiar los resultados anteriores.
  function limpiarListado() {
    tabla.hidden = true;

    cuerpoTabla.innerHTML = "";

    SGC.Idioma.texto(mensajeListado, "");
    mensajeListado.hidden = true;
  }

  // Mostrar un mensaje informativo o de error.
  function mostrarMensaje(texto, tipo) {
    SGC.Idioma.texto(mensajeListado, texto);
    mensajeListado.className = tipo === "error" ? "alert alert-danger" : "alert estado-vacio";
    mensajeListado.setAttribute("role", tipo === "error" ? "alert" : "status");
    mensajeListado.hidden = false;
    tabla.hidden = true;
  }

  async function cargarCasasCertificadoras() {
    const carga = ++cargaActual;
    try {
      const resultado = await SGC.Api.pedir("casas-certificadoras");
      if (carga !== cargaActual) return;
      registros = resultado;
      mostrarCasasCertificadoras();
    } catch (error) {
      if (carga !== cargaActual) return;
      registros = null;
      if (error.status === 401) return SGC.Sesion.salir();
      mostrarMensaje(error.message || "No fue posible cargar las casas certificadoras.", "error");
    }
  }

  function mostrarCasasCertificadoras() {
    if (!registros) return;
    limpiarListado();
    if (registros.length === 0) {
      mostrarMensaje("No hay casas certificadoras registradas.");
      return;
    }

    const busqueda = campoBusqueda
      ? normalizarTexto(campoBusqueda.value)
      : "";

    const casasFiltradas = registros.filter(function (casa) {
      return normalizarTexto(casa.codigo).includes(busqueda) ||
        normalizarTexto(casa.nombre).includes(busqueda);
    });

    // HU-50: Mostrar aviso cuando no hay coincidencias.
    if (casasFiltradas.length === 0) {
      mostrarMensaje(
        "No se encontraron coincidencias.",
      );
      return;
    }

    // Generar las filas de la tabla.
    casasFiltradas.forEach(function (casa) {
      const fila = document.createElement("tr");

      const celdaCodigo = document.createElement("td");
      celdaCodigo.className = "tabla__codigo";
      celdaCodigo.textContent = casa.codigo;

      const celdaNombre = document.createElement("td");
      celdaNombre.textContent = casa.nombre;

      // HU-51: Opción para modificar una casa certificadora.
      const celdaAcciones = document.createElement("td");

      const enlaceEditar = document.createElement("a");
      SGC.Idioma.texto(enlaceEditar, "Editar");
      enlaceEditar.className = "enlace-accion";
      enlaceEditar.href =
        "casas-certificadoras-formulario.html?id=" + encodeURIComponent(casa.id);
      SGC.Idioma.atributo(enlaceEditar, "aria-label", "Editar casa certificadora " + casa.nombre);

      celdaAcciones.appendChild(enlaceEditar);
      agregarEliminar(celdaAcciones, casa);

      fila.appendChild(celdaCodigo);
      fila.appendChild(celdaNombre);
      fila.appendChild(celdaAcciones);

      cuerpoTabla.appendChild(fila);
    });

    // Mostrar la tabla con los resultados.
    tabla.hidden = false;
  }

  campoBusqueda.addEventListener("input", mostrarCasasCertificadoras);
  window.addEventListener("pageshow", evento => {
    if (evento.persisted) cargarCasasCertificadoras();
  });

  cargarCasasCertificadoras();
});
