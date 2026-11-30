/*
 * HU-38 y HU-41 - Registro y modificación de metodologías de aprendizaje
 * Proyecto Integrador 1 - Universidad CENFOTEC
 */

document.addEventListener("DOMContentLoaded", async () => {
  const formulario = document.getElementById("formulario-metodologia");
  const botonGuardar = document.getElementById("boton-guardar-metodologia");
  const mensajeResultado = document.getElementById("mensaje-resultado");
  const campos = ["codigo", "nombre", "descripcion"];
  const parametros = new URLSearchParams(window.location.search);
  const referencia = parametros.get("id") ?? parametros.get("codigo");
  let id = null;

  function mostrarAviso(texto) {
    SGC.Idioma.texto(mensajeResultado, texto);
    mensajeResultado.className = "alert aviso aviso--error alert-danger";
    mensajeResultado.hidden = false;
  }

  function limpiarMensajes() {
    for (const campo of campos) {
      formulario.elements[campo].removeAttribute("aria-invalid");
      SGC.Idioma.texto(document.getElementById("error-" + campo), "");
    }
    mensajeResultado.hidden = true;
  }

  function mostrarError(campo, mensaje) {
    SGC.Idioma.texto(document.getElementById("error-" + campo), mensaje);
    formulario.elements[campo].setAttribute("aria-invalid", "true");
  }

  if (referencia !== null) {
    const titulo = "Modificar metodología de aprendizaje";
    SGC.Idioma.texto(document.getElementById("titulo-metodologia"), titulo);
    SGC.Idioma.texto(document.querySelector("title"), titulo);
    SGC.Idioma.texto(botonGuardar, "Guardar cambios");
    SGC.Idioma.texto(document.getElementById("ruta-metodologia"),
      "Catálogos / Metodologías de aprendizaje / Modificar registro");

    botonGuardar.disabled = true;
    try {
      const registro = await SGC.Api.pedir("metodologias/" + encodeURIComponent(referencia));
      id = registro.id;
      for (const campo of campos) formulario.elements[campo].value = registro[campo] ?? "";
      botonGuardar.disabled = false;
    } catch (error) {
      if (error.status === 401) return SGC.Sesion.salir();
      mostrarAviso(error.message);
      return;
    }
  }

  formulario.addEventListener("submit", async evento => {
    evento.preventDefault();
    if (botonGuardar.disabled) return;
    limpiarMensajes();

    const datos = Object.fromEntries(campos.map(campo => [campo, formulario.elements[campo].value.trim()]));
    const errores = {};
    if (!/^\d+$/.test(datos.codigo)) errores.codigo = "Ingrese un código numérico válido.";
    if (!datos.nombre) errores.nombre = "El nombre es obligatorio.";
    if (!datos.descripcion) errores.descripcion = "La descripción es obligatoria.";
    for (const [campo, mensaje] of Object.entries(errores)) mostrarError(campo, mensaje);
    if (Object.keys(errores).length) return;

    botonGuardar.disabled = true;
    try {
      await SGC.Api.pedir(id ? "metodologias/" + encodeURIComponent(id) : "metodologias",
        id ? "PATCH" : "POST", datos);
      mostrarMensajeExito(id
        ? "La metodología de aprendizaje se modificó con éxito."
        : "La metodología de aprendizaje se guardó con éxito.", "metodologias-listado.html");
    } catch (error) {
      if (error.status === 401) return SGC.Sesion.salir();
      if (campos.includes(error.campo)) mostrarError(error.campo, error.message);
      else mostrarAviso(error.message);
      botonGuardar.disabled = false;
    }
  });
  formulario.addEventListener("reset", limpiarMensajes);
});
