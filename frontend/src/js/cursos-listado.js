(() => {
  "use strict";

  const panel = document.getElementById("panel-cursos");
  const tabla = document.getElementById("tabla-cursos");
  const aviso = document.getElementById("aviso-cursos");
  const buscar = document.getElementById("buscar-curso");
  const listado = document.getElementById("listado-cursos");
  const encabezados = Array.from(listado.tHead.rows[0].cells);
  const vacio = document.getElementById("vacio-cursos");
  const filtroArea = document.getElementById("filtro-area-sefia");
  const filtroTematica = document.getElementById("filtro-tematica");
  const filtroCarrera = document.getElementById("filtro-carrera");
  const filtroEscuela = document.getElementById("filtro-escuela");
  const filtroEstado = document.getElementById("filtro-estado");
  const filtroDesde = document.getElementById("filtro-desde");
  const filtroHasta = document.getElementById("filtro-hasta");
  const catalogosFiltros = new Map();
  const consulta = new URLSearchParams(location.search);
  const historial = consulta.get("vista") === "historial";
  const revision = consulta.get("revision");
  const pendientes = !historial && revision === "pendientes";
  const aprobados = !historial && revision === "aprobados";
  const enlaceAprobados = document.getElementById("enlace-aprobados");
  const enlaceRevision = document.getElementById("enlace-revision");
  const enlaceHistorial = document.getElementById("enlace-historial");
  let ultimaCarga = 0;

  function cargarFiltro(control, registros, textoTodas, textoNoDisponible) {
    const opciones = registros
      .filter((registro) => registro.id != null || registro.codigo != null)
      .map((registro) => [
        String(registro.id ?? registro.codigo),
        registro.nombre,
      ]);
    const firma = JSON.stringify(opciones);
    if (catalogosFiltros.get(control) === firma) return;

    const seleccion = control.value;
    const todas = new Option("", "");
    SGC.Idioma.texto(todas, textoTodas);
    control.replaceChildren(todas);
    opciones.forEach(([referencia, nombre]) => {
      control.add(new Option(nombre, referencia));
    });
    if (
      seleccion &&
      !opciones.some(([referencia]) => referencia === seleccion)
    ) {
      const noDisponible = new Option("", seleccion);
      SGC.Idioma.texto(noDisponible, textoNoDisponible);
      control.add(noDisponible);
    }
    control.value = seleccion;
    catalogosFiltros.set(control, firma);
  }

  function mostrarAviso(mensaje) {
    SGC.Idioma.texto(aviso, mensaje);
    aviso.hidden = false;
  }

  function crearCelda(fila, contenido) {
    const encabezado = encabezados[fila.cells.length];
    const celda = fila.insertCell();
    celda.setAttribute("role", "cell");

    const etiqueta = document.createElement("span");
    etiqueta.className = "tabla__etiqueta d-md-none";
    etiqueta.setAttribute("aria-hidden", "true");
    etiqueta.dataset.i18n = encabezado.dataset.i18n;
    etiqueta.textContent = SGC.Idioma.t(encabezado.dataset.i18n);

    const valor = document.createElement("div");
    valor.textContent = String(contenido ?? "");
    celda.append(etiqueta, valor);
    return valor;
  }

  function nombreEscuela(referencia, escuelas) {
    const escuela = escuelas.find(
      (registro) =>
        String(registro.id || registro.codigo) === String(referencia),
    );

    return escuela ? escuela.nombre : "Escuela no disponible";
  }

  // Muestra el nombre del estado aunque cambie su código en el catálogo.
  function nombreEstado(referencia, estados) {
    const estado = estados.find(
      (registro) =>
        String(registro.id || registro.codigo) === String(referencia),
    );

    return estado ? estado.nombre : referencia || "Sin definir";
  }

  function mostrarFecha(valor) {
    if (!valor) return "Sin registrar";

    const fecha = new Date(valor);

    if (Number.isNaN(fecha.getTime())) {
      return "Fecha no disponible";
    }

    return new Intl.DateTimeFormat("es-CR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(fecha);
  }

  function crearEnlace(texto, destino) {
    const enlace = document.createElement("a");
    SGC.Idioma.texto(enlace, texto);
    enlace.href = destino;
    enlace.className = "enlace-accion";
    return enlace;
  }

  function mostrarCursos(cursos, escuelas, estados, hayFiltros, escuelasEditables) {
    tabla.replaceChildren();
    SGC.Idioma.texto(
      document.getElementById("contador-cursos"),
      `${cursos.length} ${cursos.length === 1 ? "registro" : "registros"}`,
    );

    listado.hidden = cursos.length === 0;
    vacio.hidden = cursos.length > 0;
    let mensajeVacio = "No hay cursos registrados todavía.";
    if (historial) mensajeVacio = "No hay cursos inactivos.";
    if (pendientes) mensajeVacio = "No hay cursos pendientes de revisión.";
    if (aprobados) mensajeVacio = "No hay cursos aprobados.";
    SGC.Idioma.texto(vacio, hayFiltros ? "No se encontraron coincidencias." : mensajeVacio);

    cursos.forEach((curso) => {
      const fila = document.createElement("tr");
      fila.setAttribute("role", "row");

      crearCelda(fila, curso.codigo);

      const nombre = crearCelda(fila, curso.nombre);
      nombre.className = "tabla__nombre";
      if (["borrador", "pendienteRevision", "aprobado"].includes(curso.estadoElaboracion)) {
        nombre.append(document.createTextNode(" ("));
        const etapa = document.createElement("span");
        SGC.Idioma.texto(etapa, SGC.CursosDatos.etapaTexto(curso.estadoElaboracion));
        nombre.append(etapa, document.createTextNode(")"));
      }

      const escuela = crearCelda(fila, nombreEscuela(curso.escuela, escuelas));
      if (
        !escuelas.some(
          (e) => String(e.id || e.codigo) === String(curso.escuela),
        )
      ) {
        SGC.Idioma.texto(escuela, "Escuela no disponible");
      }

      const estado = crearCelda(fila, nombreEstado(curso.estado, estados));
      if (!curso.estado) SGC.Idioma.texto(estado, "Sin definir");

      const fecha = crearCelda(fila, "");
      if (
        !curso.actualizado ||
        Number.isNaN(new Date(curso.actualizado).getTime())
      ) {
        SGC.Idioma.texto(fecha, mostrarFecha(curso.actualizado));
      } else
        SGC.Idioma.fecha(fecha, curso.actualizado, {
          dateStyle: "short",
          timeStyle: "short",
        });

      const acciones = crearCelda(fila);
      const id = encodeURIComponent(curso.id);

      const consultar = crearEnlace("Consultar", `curso-detalle.html?id=${id}`);

      const editar = crearEnlace("Editar", `curso-formulario.html?id=${id}`);

      const enlaces = document.createElement("div");
      enlaces.className = "tabla__acciones";
      enlaces.append(consultar);
      if (!historial && curso.estadoElaboracion !== "pendienteRevision" && escuelasEditables.has(curso.escuela)) {
        enlaces.append(editar);
      }
      acciones.append(enlaces);

      tabla.appendChild(fila);
    });
  }

  async function iniciar() {
    const carga = ++ultimaCarga;
    tabla.replaceChildren();
    listado.hidden = true;
    vacio.hidden = true;
    aviso.hidden = true;
    try {
      const sesion = JSON.parse(
        sessionStorage.getItem("usuarioActual") || "null",
      );

      if (!sesion || !sesion.id) {
        window.location.replace("login.html");
        return;
      }

      const revisor = SGC.CursosDatos.esRevisor(sesion.rol);
      enlaceRevision.hidden = !revisor;
      enlaceAprobados.hidden = !revisor;
      enlaceHistorial.hidden = !revisor;
      const tituloListado = document.getElementById("titulo-listado");
      if (historial) {
        SGC.Idioma.texto(tituloListado, "Historial de cursos inactivos");
        SGC.Idioma.texto(enlaceHistorial, "Volver al listado");
        enlaceHistorial.href = "cursos.html";
        filtroEstado.closest("div").hidden = true;
      } else if (pendientes || aprobados) {
        const titulo = pendientes ? "Pendientes de revisión" : "Cursos aprobados";
        const enlace = pendientes ? enlaceRevision : enlaceAprobados;
        SGC.Idioma.texto(tituloListado, titulo);
        SGC.Idioma.texto(enlace, "Volver al listado");
        enlace.href = "cursos.html";
      }

      const parametros = new URLSearchParams({
        escuelaId: filtroEscuela.value,
        carreraId: filtroCarrera.value,
        estadoId: filtroEstado.value,
        areaSefiaId: filtroArea.value,
        tematicaId: filtroTematica.value,
        desde: filtroDesde.value,
        hasta: filtroHasta.value,
      });
      if (historial) {
        parametros.delete("estadoId");
        parametros.set("vista", "historial");
      } else if (pendientes || aprobados) {
        parametros.set("revision", revision);
      }
      const [registros, catalogos] = await Promise.all([
        SGC.Api.pedir("cursos?" + parametros),
        SGC.Api.pedir("cursos/catalogos"),
      ]);
      if (carga !== ultimaCarga) return;
      const cursos = registros.map(SGC.CursosDatos.desdeApi);
      const escuelas = catalogos.escuelas;
      const estados = catalogos.estadosCurso;
      cargarFiltro(
        filtroEstado,
        estados.filter(e => e.claveSistema !== "inactivo"),
        "Todos los estados",
        "Estado no disponible",
      );
      cargarFiltro(
        filtroEscuela,
        escuelas,
        "Todas las escuelas",
        "Escuela no disponible",
      );
      cargarFiltro(
        filtroArea,
        catalogos.areasSEFIA,
        "Todas las áreas",
        "Área no disponible",
      );
      cargarFiltro(
        filtroTematica,
        catalogos.tematicas,
        "Todas las temáticas",
        "Temática no disponible",
      );

      const carreras = catalogos.carreras;
      cargarFiltro(
        filtroCarrera,
        carreras,
        "Todas las carreras",
        "Carrera no disponible",
      );
      const criterio = SGC.Datos.normalizar(buscar.value);
      const visibles = cursos.filter(
        (curso) =>
          SGC.Datos.normalizar(curso.codigo).includes(criterio) ||
          SGC.Datos.normalizar(curso.nombre).includes(criterio),
      );
      const hayFiltros =
        Boolean(criterio) || Array.from(parametros).some(([clave, valor]) => clave !== "revision" && clave !== "vista" && valor);
      const escuelasEditables = new Set(catalogos.escuelasEditables);
      mostrarCursos(visibles, escuelas, estados, hayFiltros, escuelasEditables);

      document.getElementById("nuevo-curso").hidden = pendientes || aprobados || sesion.rol === "vicerrectoria";

      panel.hidden = false;
    } catch (error) {
      if (carga !== ultimaCarga) return;
      if (error.status === 401) {
        window.location.replace("login.html");
        return;
      }

      tabla.replaceChildren();

      mostrarAviso("No se pudieron cargar los cursos. " + error.message);

      document.getElementById("nuevo-curso").hidden = true;
      panel.hidden = false;
    }
  }

  buscar.addEventListener("input", iniciar);
  filtroArea.addEventListener("change", iniciar);
  filtroTematica.addEventListener("change", iniciar);
  filtroCarrera.addEventListener("change", iniciar);
  filtroEscuela.addEventListener("change", iniciar);
  filtroEstado.addEventListener("change", iniciar);
  filtroDesde.addEventListener("change", iniciar);
  filtroHasta.addEventListener("change", iniciar);
  window.addEventListener("pageshow", iniciar);
  window.addEventListener("storage", iniciar);
  iniciar();
})();
