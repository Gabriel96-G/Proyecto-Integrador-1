(() => {
  "use strict";

  const formulario = document.getElementById("curso-form");
  const guardar = document.getElementById("guardar");
  const botonBorrador = document.getElementById("guardar-borrador");
  const botonEnviar = document.getElementById("enviar-revision");
  const aviso = document.getElementById("aviso");
  const panel = document.getElementById("panel-formulario");
  const parametros = new URLSearchParams(window.location.search);
  const idCurso = parametros.get("id");

  let cursoActual = null;
  let corrigiendo = false;
  let catalogosApi = {};
  let escuelas = [];
  let formularioListo = false;
  let guardando = false;

  const campo = (id) => document.getElementById(id);
  const catalogos = {
    estado: "estadosCurso",
    areaSefia: "areasSEFIA",
    tematica: "tematicas",
    metodologia: "metodologiasAprendizaje",
    nivelComplejidad: "nivelesComplejidad",
    casaCertificadora: "casasCertificadoras",
  };
  const modalidades = [
    { id: "presencial", nombre: "Presencial" },
    { id: "virtual", nombre: "Virtual" },
    { id: "hibrida", nombre: "Híbrida" },
  ];
  const monedas = [
    { id: "CRC", nombre: "Colones (CRC)" },
    { id: "USD", nombre: "Dólares (USD)" },
  ];

  function mostrarAviso(mensaje, tipo = "confirmacion") {
    SGC.Idioma.texto(aviso, mensaje);
    const variante = tipo === "confirmacion" ? "success" : "warning";
    aviso.className = `alert alert-${variante} aviso aviso--${tipo}`;
    aviso.hidden = false;
  }

  function mostrarFecha(id, valor) {
    const elemento = campo(id);

    if (!valor) {
      SGC.Idioma.texto(elemento, "Aún sin registrar");
      elemento.removeAttribute("datetime");
      return;
    }

    const fecha = new Date(valor);

    if (Number.isNaN(fecha.getTime())) {
      SGC.Idioma.texto(elemento, "Fecha no disponible");
      return;
    }

    SGC.Idioma.fecha(elemento, fecha, { dateStyle: 'short', timeStyle: 'short' });
    elemento.dateTime = fecha.toISOString();
  }

  function cargarOpciones(id, registros) {
    const select = campo(id);
    const textoInicial = SGC.Idioma.original(select.options[0]);

    select.replaceChildren(new Option(textoInicial, ""));
    SGC.Idioma.texto(select.options[0], textoInicial);

    registros.forEach((registro) => {
      const referencia = registro.id ?? registro.codigo;

      if (referencia === undefined || referencia === null) {
        return;
      }

      select.add(new Option(registro.nombre, String(referencia)));
    });
  }
  function actualizarCarreras() {
    const selector = campo("carreraIds");
    const escuela = campo("escuela").value;
    const seleccionadas = new Set(
      Array.from(selector.selectedOptions, (opcion) => opcion.value),
    );
    selector.replaceChildren();
    for (const carrera of catalogosApi.carreras ?? []) {
      if (carrera.escuelaId === escuela) {
        selector.add(new Option(carrera.nombre, carrera.id, false, seleccionadas.has(carrera.id)));
      }
    }
  }

  function cargarCatalogos() {
    const permitidas = new Set(catalogosApi.escuelasEditables);
    escuelas = catalogosApi.escuelas.filter((escuela) => permitidas.has(escuela.id));
    cargarOpciones("escuela", escuelas);
    for (const [id, nombre] of Object.entries(catalogos)) {
      cargarOpciones(id, id === "estado" ? catalogosApi[nombre].filter(e => e.claveSistema !== "inactivo") : catalogosApi[nombre]);
    }
    cargarOpciones("modalidad", modalidades);
    cargarOpciones("moneda", monedas);
    campo("estado").value =
      catalogosApi.estadosCurso.find((estado) => estado.claveSistema === "enDesarrollo")?.id ?? "";
    actualizarCarreras();
  }

  function calcularTotalHoras() {
    const horasClase = campo("horasClase").value;
    const horasExtraclase = campo("horasExtraclase").value;

    if (horasClase === "" && horasExtraclase === "") {
      campo("totalHoras").textContent = "0";
      return;
    }

    const total = Number(horasClase || 0) + Number(horasExtraclase || 0);

    campo("totalHoras").textContent = Number.isFinite(total)
      ? String(total)
      : "0";
  }

  function contarCaracteres() {
    campo("cantidadCaracteres").textContent = String(
      campo("nombrePowerCampus").value.length,
    );
  }

  function limpiarErrores() {
    formulario.querySelectorAll("[data-error-for]").forEach((elemento) => {
      SGC.Idioma.texto(elemento, "");
    });

    formulario.querySelectorAll("[aria-invalid]").forEach((elemento) => {
      elemento.removeAttribute("aria-invalid");
    });
  }

  function mostrarErrores(errores) {
    limpiarErrores();

    let primerCampo = null;

    Object.entries(errores).forEach(([nombre, mensaje]) => {
      const control = campo(nombre);
      const mensajeError = campo(`${nombre}-mensaje`);

      if (mensajeError) {
        SGC.Idioma.texto(mensajeError, mensaje);
      }

      if (control) {
        control.setAttribute("aria-invalid", "true");
        if (!primerCampo) primerCampo = control;
      }
    });

    if (primerCampo) primerCampo.focus();

    return Object.keys(errores).length === 0;
  }

  function actualizarTitulo() {
    const modificando = Boolean(cursoActual);

    SGC.Idioma.texto(document.querySelector('title'), modificando
      ? "Modificar curso | SGC"
      : "Registrar curso | SGC");

    SGC.Idioma.texto(campo("titulo"), modificando
      ? "Modificar curso"
      : "Registrar curso");

    SGC.Idioma.texto(campo("ruta"), modificando
      ? "Cursos / Modificación"
      : "Cursos / Nuevo registro");

    SGC.Idioma.texto(guardar, modificando ? "Guardar cambios" : "Guardar curso");
    if (corrigiendo) {
      SGC.Idioma.texto(campo("titulo"), "Corregir curso");
      SGC.Idioma.texto(campo("ruta"), "Cursos / Corrección");
    }
  }

  function cargarCurso(curso) {
    formulario.querySelectorAll("[name]").forEach((control) => {
      if (control.name in curso && "value" in control) {
        const valor = curso[control.name] ?? "";
        if (control.tagName === "SELECT" && !control.multiple && valor &&
            !Array.from(control.options).some((opcion) => opcion.value === String(valor))) {
          control.add(new Option("Valor no disponible", String(valor)));
        }
        if (!control.multiple) control.value = valor;
      }
    });
    actualizarCarreras();
    const carrerasGuardadas = new Set((curso.carreraIds ?? []).map(String));
    for (const opcion of campo("carreraIds").options) {
      opcion.selected = carrerasGuardadas.has(opcion.value);
    }

    mostrarFecha("fechaModificacion", curso.actualizado);
    mostrarFecha("fechaModificacionMetadata", curso.fechaModificacionMetadata);

    calcularTotalHoras();
    contarCaracteres();
  }

  function obtenerDatos() {
    const datos = Object.fromEntries(new FormData(formulario).entries());
    for (const clave of Object.keys(datos)) datos[clave] = String(datos[clave]).trim();
    datos.carreraIds = Array.from(campo("carreraIds").selectedOptions, (opcion) => opcion.value);
    if (cursoActual) datos.id = cursoActual.id;
    return datos;
  }

  function ajustarControles() {
    const etapa = cursoActual?.estadoElaboracion;
    const pendiente = etapa === "pendienteRevision";
    const soloLectura = pendiente && !corrigiendo;
    guardar.disabled = !formularioListo || guardando || soloLectura;
    guardar.hidden = soloLectura;
    botonBorrador.disabled = guardar.disabled;
    botonBorrador.hidden = pendiente || etapa === "aprobado";
    botonEnviar.disabled = guardar.disabled;
    botonEnviar.hidden = !cursoActual || !["borrador", "registrado"].includes(etapa ?? "registrado");
    campo("estado").disabled = !cursoActual || soloLectura;
    if (soloLectura) {
      formulario.querySelectorAll("input, select, textarea").forEach(control => { control.disabled = true; });
    }
    const estado = campo("estado-elaboracion");
    estado.hidden = !cursoActual;
    if (cursoActual) SGC.Idioma.texto(estado, SGC.CursosDatos.etapaTexto(etapa) ?? "Registrado");
  }

  async function iniciar() {
    ajustarControles();
    try {
      catalogosApi = await SGC.Api.pedir("cursos/catalogos");
      cargarCatalogos();

      if (idCurso !== null) {
        const registro = await SGC.Api.pedir("cursos/" + encodeURIComponent(idCurso));
        if (!escuelas.some((escuela) => escuela.id === registro.escuelaId)) {
          throw new Error("No tiene permiso para modificar este curso.");
        }
        if (catalogosApi.estadosCurso.some(e => e.claveSistema === "inactivo" && e.id === registro.estadoId)) {
          throw new Error("El curso inactivo es de solo lectura.");
        }
        const sesion = JSON.parse(sessionStorage.getItem("usuarioActual") || "null");
        corrigiendo = parametros.get("revision") === "corregir" &&
          registro.estadoElaboracion === "pendienteRevision" &&
          SGC.CursosDatos.esRevisor(sesion?.rol);
        cursoActual = SGC.CursosDatos.desdeApi(registro);
        cargarCurso(cursoActual);
      }

      formularioListo = escuelas.length > 0;
      actualizarTitulo();
      if (!formularioListo) {
        mostrarAviso("No tiene escuelas disponibles en MongoDB para registrar cursos.", "advertencia");
      }
    } catch (error) {
      if (error.status === 401) {
        SGC.Sesion.salir();
        return;
      }
      mostrarAviso(error.message, "advertencia");
    }
    ajustarControles();
    panel.hidden = false;
  }

  async function guardarFormulario(borrador, enviarRevision = false) {
    if (guardar.disabled || (enviarRevision && botonEnviar.hidden)) return;

    const datos = obtenerDatos();
    const errores = SGC.CursosValidacion.validar(datos, [], escuelas, catalogosApi.carreras);
    if (!mostrarErrores(errores)) {
      mostrarAviso("Revise los campos señalados antes de guardar.", "advertencia");
      return;
    }

    guardando = true;
    ajustarControles();
    try {
      const modificando = Boolean(cursoActual);
      cursoActual = await SGC.CursosDatos.guardarApi(datos, borrador, enviarRevision, corrigiendo);
      const url = new URL(window.location.href);
      url.searchParams.set("id", cursoActual.id);
      window.history.replaceState(null, "", url);

      if (!modificando && cursoActual.estado &&
          !Array.from(campo("estado").options).some((opcion) => opcion.value === cursoActual.estado)) {
        campo("estado").add(new Option("En desarrollo", cursoActual.estado));
      }
      cargarCurso(cursoActual);
      actualizarTitulo();
      limpiarErrores();
      const mensaje = enviarRevision
        ? "El curso se envió a revisión correctamente."
        : borrador
          ? "El curso se guardó como borrador correctamente."
          : modificando
            ? "Los cambios del curso se guardaron correctamente."
            : "El curso se registró correctamente.";
      mostrarAviso(mensaje);
    } catch (error) {
      if (error.status === 401) {
        SGC.Sesion.salir();
        return;
      }
      const erroresApi = error.errores ?? (error.campo ? { [error.campo]: error.message } : null);
      if (erroresApi) {
        mostrarErrores(Object.fromEntries(Object.entries(erroresApi).map(
          ([campoApi, mensaje]) => [SGC.CursosDatos.campoFormulario(campoApi), mensaje],
        )));
      }
      mostrarAviso(error.message, "advertencia");
    } finally {
      guardando = false;
      ajustarControles();
    }
  }

  campo("escuela").addEventListener("change", actualizarCarreras);
  campo("horasClase").addEventListener("input", calcularTotalHoras);
  campo("horasExtraclase").addEventListener("input", calcularTotalHoras);
  campo("nombrePowerCampus").addEventListener("input", contarCaracteres);
  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    guardarFormulario(false);
  });
  botonBorrador.addEventListener("click", () => guardarFormulario(true));
  botonEnviar.addEventListener("click", () => guardarFormulario(false, true));

  document.addEventListener("DOMContentLoaded", () => {
    if (SGC.Sesion.comprobar()) iniciar();
  });
})();
