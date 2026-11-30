// HU-48 y HU-51 - Registro y modificación de casas certificadoras.

document.addEventListener("DOMContentLoaded", async () => {
  const formulario = document.getElementById("formulario-casa-certificadora");
  const botonGuardar = document.getElementById("boton-guardar-casa");
  const mensajeResultado = document.getElementById("mensaje-registro");
  const parametros = new URLSearchParams(window.location.search);
  const referencia = parametros.get("id") ?? parametros.get("codigo");
  const campos = ["codigo", "nombre"];
  let id = null;

  function mostrarError(campo, mensaje) {
    const control = formulario.elements[campo];
    control.classList.add("error");
    control.setAttribute("aria-invalid", "true");
    SGC.Idioma.texto(document.getElementById("error-" + campo), mensaje);
  }

  function mostrarAviso(texto) {
    SGC.Idioma.texto(mensajeResultado, texto);
    mensajeResultado.className = "alert aviso aviso--error alert-danger";
    mensajeResultado.hidden = false;
  }

  function limpiarMensajes() {
    for (const campo of campos) {
      const control = formulario.elements[campo];
      control.classList.remove("error");
      control.removeAttribute("aria-invalid");
      SGC.Idioma.texto(document.getElementById("error-" + campo), "");
    }
    mensajeResultado.hidden = true;
  }

  if (referencia !== null) {
    botonGuardar.disabled = true;
    try {
      const casa = await SGC.Api.pedir("casas-certificadoras/" + encodeURIComponent(referencia));
      id = casa.id;
      for (const campo of campos) formulario.elements[campo].value = casa[campo] ?? "";
      SGC.Idioma.texto(document.getElementById("titulo-casa-certificadora"), "Modificar casa certificadora");
      SGC.Idioma.texto(document.getElementById("ruta-casa-certificadora"),
        "Catálogos / Casas certificadoras / Modificar registro");
      SGC.Idioma.texto(botonGuardar, "Guardar cambios");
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
    if (!datos.nombre) errores.nombre = "Ingrese el nombre.";
    for (const [campo, mensaje] of Object.entries(errores)) mostrarError(campo, mensaje);
    if (Object.keys(errores).length) {
      mostrarAviso("Revise los campos señalados.");
      return;
    }

    botonGuardar.disabled = true;
    try {
      await SGC.Api.pedir(id ? "casas-certificadoras/" + encodeURIComponent(id) : "casas-certificadoras",
        id ? "PATCH" : "POST", datos);
      mostrarMensajeExito(id ? "La casa certificadora se modificó con éxito." :
        "La casa certificadora se guardó con éxito.", "casas-certificadoras-listado.html");
    } catch (error) {
      if (error.status === 401) return SGC.Sesion.salir();
      if (campos.includes(error.campo)) {
        mostrarError(error.campo, error.message);
        mostrarAviso("Revise los campos señalados.");
      } else {
        mostrarAviso(error.message);
      }
    } finally {
      botonGuardar.disabled = false;
    }
  });

  formulario.addEventListener("input", limpiarMensajes);
  formulario.addEventListener("reset", limpiarMensajes);
});
