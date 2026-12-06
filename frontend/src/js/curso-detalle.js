(() => {
  "use strict";

  const panel = document.getElementById("panel-detalle");
  const contenido = document.getElementById("contenido-detalle");
  const aviso = document.getElementById("aviso-detalle");
  const nombreCurso = document.getElementById("nombre-curso");
  const editarCurso = document.getElementById("editar-curso");
  const aprobarCurso = document.getElementById("aprobar-curso");

  const baja = document.getElementById("desactivar-curso");
  const volver = document.querySelector('#contenido-detalle a[href="cursos.html"][data-i18n="volverAlListado"]');
  const parametros = new URLSearchParams(window.location.search);
  const idCurso = parametros.get("id");
  let catalogosApi = {};
  let actualizado;

  const secciones = {
    identificacion: [
      ["Escuela", "escuela"],
      ["Carreras", "carreraIds"],
      ["Código", "codigo"],
      ["Nombre del curso", "nombre"],
    ],
    clasificacion: [
      ["Estado del curso", "estado"],
      ["Estado de elaboración", "estadoElaboracion"],
      ["Área S.E.F.I.A", "areaSefia"],
      ["Temática", "tematica"],
      ["Metodología de aprendizaje", "metodologia"],
      ["Nivel de complejidad", "nivelComplejidad"],
      ["Modalidad", "modalidad"],
    ],
    carga: [
      ["Créditos", "creditos"],
      ["Horas de clase", "horasClase"],
      ["Horas extraclase", "horasExtraclase"],
      ["Total de horas", "totalHoras"],
    ],
    "power-campus": [
      ["Nombre en Power Campus", "nombrePowerCampus"],
      ["Cantidad de caracteres", "cantidadCaracteres"],
    ],
    descriptiva: [
      ["Descripción corta", "descripcionCorta"],
      ["Metadescripción", "metadescripcion"],
      ["Descripción larga", "descripcionLarga"],
      ["Competencia", "competencia"],
      ["Capacidades específicas", "capacidadesEspecificas"],
      ["Requisitos indispensables", "requisitosIndispensables"],
      ["Requisitos deseables", "requisitosDeseables"],
      ["Perfil de ingreso", "perfilIngreso"],
      ["Perfil de salida", "perfilSalida"],
      ["Palabras clave", "palabrasClave"],
    ],
    administrativa: [
      ["Disponible en e-commerce", "ecommerce"],
      ["Período de e-commerce", "periodoEcommerce"],
      ["Pertenece a un programa", "pertenecePrograma"],
      ["Nombre del programa", "nombrePrograma"],
      ["Moneda", "moneda"],
    ],
    certificacion: [
      ["Casa certificadora", "casaCertificadora"],
      ["Nombre de la certificación", "nombreCertificacion"],
    ],
    complementaria: [
      ["Metadata", "metadata"],
      ["Fecha de creación", "creado"],
      ["Fecha de aprobación", "fechaAprobacion"],
      ["Última modificación", "actualizado"],
      ["Última modificación de metadata", "fechaModificacionMetadata"],
    ],
  };

  const clavesCatalogos = {
    estado: ["estadosCurso", "estadosCursos", "estados-curso"],
    areaSefia: ["areasSEFIA"],
    tematica: ["tematicas"],
    metodologia: ["metodologiasAprendizaje"],
    nivelComplejidad: ["nivelesComplejidad", "niveles-complejidad"],
    modalidad: ["modalidades"],
    moneda: ["monedas"],
    casaCertificadora: ["casasCertificadoras", "casas-certificadoras"],
  };

  function mostrarAviso(mensaje) {
    SGC.Idioma.texto(aviso, mensaje);
    aviso.hidden = false;
  }

  function obtenerCatalogo(claves) {
    for (const clave of claves) {
      const registros = catalogosApi[clave];
      if (Array.isArray(registros)) return registros;
    }
    return [];
  }

  function obtenerNombreCatalogo(valor, registros) {
    const registro = registros.find(
      (elemento) =>
        elemento && String(elemento.id ?? elemento.codigo) === String(valor),
    );

    return registro ? registro.nombre : String(valor);
  }

  function formatearFecha(valor) {
    if (!valor) return "Sin registrar";

    const fecha = new Date(valor);

    if (Number.isNaN(fecha.getTime())) {
      return "Fecha no disponible";
    }

    return new Intl.DateTimeFormat("es-CR", {
      dateStyle: "long",
      timeStyle: "short",
    }).format(fecha);
  }

  function obtenerValor(curso, propiedad, escuelas) {
    const valor = curso[propiedad];

    if (valor === undefined || valor === null || valor === "") {
      return "Sin registrar";
    }

    if (
      ["creado", "actualizado", "fechaAprobacion", "fechaModificacionMetadata"].includes(propiedad)
    ) {
      return formatearFecha(valor);
    }

    if (propiedad === "estadoElaboracion") {
      return SGC.CursosDatos.etapaTexto(valor) ?? valor;
    }
    if (propiedad === "escuela") {
      return obtenerNombreCatalogo(valor, escuelas);
    }

    if (propiedad === "carreraIds") {
      return valor.length
        ? valor.map((referencia) => obtenerNombreCatalogo(referencia, catalogosApi.carreras ?? [])).join(", ")
        : "Sin registrar";
    }

    if (clavesCatalogos[propiedad]) {
      const registros = obtenerCatalogo(clavesCatalogos[propiedad]);

      return obtenerNombreCatalogo(valor, registros);
    }

    if (propiedad === "ecommerce" || propiedad === "pertenecePrograma") {
      if (valor === "si") return "Sí";
      if (valor === "no") return "No";
    }

    return String(valor);
  }

  function agregarDato(contenedor, etiqueta, valor, curso, propiedad) {
    const grupo = document.createElement("div");
    grupo.className = "formulario__campo";

    const termino = document.createElement("dt");
    termino.className = "formulario__etiqueta";
    SGC.Idioma.texto(termino, etiqueta);

    const descripcion = document.createElement("dd");
    const original = curso[propiedad];
    if (
      propiedad === "estadoElaboracion" ||
      original === undefined ||
      original === null ||
      original === "" ||
      (["ecommerce", "pertenecePrograma"].includes(propiedad) &&
        ["si", "no"].includes(original))
    ) {
      SGC.Idioma.texto(descripcion, valor);
    } else if (
      ["creado", "actualizado", "fechaAprobacion", "fechaModificacionMetadata"].includes(propiedad)
    ) {
      if (Number.isNaN(new Date(original).getTime()))
        SGC.Idioma.texto(descripcion, "Fecha no disponible");
      else
        SGC.Idioma.fecha(descripcion, original, {
          dateStyle: "long",
          timeStyle: "short",
        });
    } else descripcion.textContent = valor;
    descripcion.style.margin = "0";
    descripcion.style.whiteSpace = "pre-wrap";

    grupo.appendChild(termino);
    grupo.appendChild(descripcion);

    contenedor.appendChild(grupo);
  }

  function mostrarSeccion(nombre, campos, curso, escuelas) {
    const contenedor = document.getElementById(`detalle-${nombre}`);

    contenedor.replaceChildren();

    campos.forEach(([etiqueta, propiedad]) => {
      agregarDato(
        contenedor,
        etiqueta,
        obtenerValor(curso, propiedad, escuelas),
        curso,
        propiedad,
      );
    });
  }

  function mostrarDetalle(curso, escuelas) {
    nombreCurso.textContent = curso.nombre;

    Object.entries(secciones).forEach(([nombre, campos]) => {
      mostrarSeccion(nombre, campos, curso, escuelas);
    });

    contenido.hidden = false;
  }

  async function iniciar() {
    try {
      const sesion = JSON.parse(
        sessionStorage.getItem("usuarioActual") || "null",
      );

      if (!sesion || !sesion.id) {
        window.location.replace("login.html");
        return;
      }

      if (!idCurso) {
        throw new Error("No se indicó el curso que desea consultar.");
      }

      const registro = await SGC.Api.pedir(
        `cursos/${encodeURIComponent(idCurso)}`,
      );
      const curso = SGC.CursosDatos.desdeApi(registro);
      actualizado = curso.actualizado;
      catalogosApi = await SGC.Api.pedir("cursos/catalogos");
      const { escuelas, escuelasEditables } = catalogosApi;
      const inactivo = catalogosApi.estadosCurso.some(e => e.claveSistema === "inactivo" && e.id === curso.estado);
      const pendiente = curso.estadoElaboracion === "pendienteRevision";
      const revisor = SGC.CursosDatos.esRevisor(sesion.rol);
      baja.hidden = !revisor || inactivo;
      if (inactivo && revisor) {
        volver.href = "cursos.html?vista=historial";
        SGC.Idioma.texto(volver, "Historial de cursos inactivos");
      }

      editarCurso.hidden = inactivo || (pendiente ? !revisor : !escuelasEditables.includes(curso.escuela));
      editarCurso.href = `curso-formulario.html?id=${encodeURIComponent(curso.id)}`;
      if (!inactivo && pendiente && revisor) {
        editarCurso.href += "&revision=corregir";
        SGC.Idioma.texto(editarCurso, "Corregir curso");
      }
      aprobarCurso.hidden = inactivo || !pendiente || !revisor;
      mostrarDetalle(curso, escuelas);
      panel.hidden = false;
    } catch (error) {
      if (error.status === 401) {
        window.location.replace("login.html");
        return;
      }

      mostrarAviso("No se pudo consultar el curso. " + error.message);

      panel.hidden = false;
    }
  }

  const dialogoAprobacion = document.getElementById("confirmar-aprobacion");
  aprobarCurso.addEventListener("click", () => {
    if (aprobarCurso.disabled || dialogoAprobacion.open) return;
    dialogoAprobacion.returnValue = "";
    dialogoAprobacion.showModal();
  });

  dialogoAprobacion.addEventListener("close", async () => {
    if (dialogoAprobacion.returnValue !== "aprobar" || aprobarCurso.disabled) return;
    aprobarCurso.disabled = true;
    try {
      await SGC.Api.pedir(`cursos/${encodeURIComponent(idCurso)}/aprobar`, "POST", { actualizado });
      window.location.assign("cursos.html?revision=aprobados");
    } catch (error) {
      if (error.status === 401) {
        window.location.replace("login.html");
        return;
      }
      const errores = Object.values(error.errores ?? {});
      mostrarAviso([error.message, ...errores].join(" "));
      aprobarCurso.disabled = false;
    }
  });

  const dialogoBaja = document.getElementById("confirmar-baja");
  baja.addEventListener("click", () => {
    if (baja.disabled || dialogoBaja.open) return;
    document.getElementById("pregunta-baja").textContent =
      SGC.Idioma.t("confirmarDesactivarCurso", { nombre: nombreCurso.textContent });
    dialogoBaja.returnValue = "";
    dialogoBaja.showModal();
  });

  dialogoBaja.addEventListener("close", async () => {
    if (dialogoBaja.returnValue !== "desactivar" || baja.disabled) return;
    baja.disabled = true;
    try {
      await SGC.Api.pedir("cursos/" + encodeURIComponent(idCurso) + "/desactivar", "POST");
      baja.hidden = editarCurso.hidden = aprobarCurso.hidden = true;
      await iniciar();
      mostrarAviso("El curso se desactivó correctamente.");
    } catch (error) {
      if (error.status === 401) return window.location.replace("login.html");
      mostrarAviso(error.message);
    } finally {
      baja.disabled = false;
    }
  });

  iniciar();
})();
