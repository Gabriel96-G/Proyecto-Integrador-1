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

  const formatoFechaRegistro = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Costa_Rica",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  function coincideFechaRegistro(curso) {
    const desde = filtroDesde.value;
    const hasta = filtroHasta.value;
    if (!desde && !hasta) return true;

    const fecha = new Date(curso.creado);
    if (!curso.creado || Number.isNaN(fecha.getTime())) return false;

    const partes = Object.fromEntries(
      formatoFechaRegistro
        .formatToParts(fecha)
        .map(({ type, value }) => [type, value]),
    );
    const dia = `${partes.year}-${partes.month}-${partes.day}`;

    return (!desde || dia >= desde) && (!hasta || dia <= hasta);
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

  function mostrarCursos(cursos, escuelas, estados, total) {
    tabla.replaceChildren();
    SGC.Idioma.texto(
      document.getElementById("contador-cursos"),
      `${cursos.length} ${cursos.length === 1 ? "registro" : "registros"}`,
    );

    listado.hidden = cursos.length === 0;
    vacio.hidden = cursos.length > 0;
    SGC.Idioma.texto(
      vacio,
      total
        ? "No se encontraron coincidencias."
        : "No hay cursos registrados todavía.",
    );

    cursos.forEach((curso) => {
      const fila = document.createElement("tr");
      fila.setAttribute("role", "row");

      crearCelda(fila, curso.codigo);

      const nombre = crearCelda(fila, curso.nombre);
      nombre.className = "tabla__nombre";
      if (curso.estadoElaboracion === "borrador") {
        nombre.append(document.createTextNode(" ("));
        const borrador = document.createElement("span");
        SGC.Idioma.texto(borrador, "Borrador");
        nombre.append(borrador, document.createTextNode(")"));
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
      enlaces.append(consultar, editar);
      acciones.append(enlaces);

      tabla.appendChild(fila);
    });
  }

  function iniciar() {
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

      const cursos = SGC.CursosDatos.leer();
      const escuelas = SGC.CursosDatos.leerEscuelas();
      const estados = SGC.Datos.leer("estadosCurso");
      cargarFiltro(
        filtroEstado,
        estados,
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
        SGC.Datos.leer("sefia"),
        "Todas las áreas",
        "Área no disponible",
      );
      cargarFiltro(
        filtroTematica,
        SGC.Datos.leer("tematicas"),
        "Todas las temáticas",
        "Temática no disponible",
      );

      const carreras = SGC.Datos.leer("carreras").filter((carrera) =>
        escuelas.some(
          (escuela) =>
            SGC.Datos.referenciaEscuela(escuela) === String(carrera.escuela),
        ),
      );
      cargarFiltro(
        filtroCarrera,
        carreras,
        "Todas las carreras",
        "Carrera no disponible",
      );
      const criterio = SGC.Datos.normalizar(buscar.value);
      const visibles = cursos.filter(
        (curso) =>
          (SGC.Datos.normalizar(curso.codigo).includes(criterio) ||
            SGC.Datos.normalizar(curso.nombre).includes(criterio)) &&
          coincideFechaRegistro(curso) &&
          (!filtroEstado.value ||
            String(curso.estado ?? "") === filtroEstado.value) &&
          (!filtroEscuela.value ||
            String(curso.escuela ?? "") === filtroEscuela.value) &&
          (!filtroArea.value ||
            String(curso.areaSefia ?? "") === filtroArea.value) &&
          (!filtroTematica.value ||
            String(curso.tematica ?? "") === filtroTematica.value) &&
          (!filtroCarrera.value ||
            (Array.isArray(curso.carreraIds) &&
              curso.carreraIds.some(
                (id) => String(id) === filtroCarrera.value,
              ))),
      );
      mostrarCursos(visibles, escuelas, estados, cursos.length);
      document.getElementById("nuevo-curso").hidden = false;

      panel.hidden = false;
    } catch (error) {
      if (/sesión|permisos|iniciar sesión|inactivo/i.test(error.message)) {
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
