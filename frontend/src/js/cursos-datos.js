window.SGC = window.SGC || {};

SGC.CursosDatos = (() => {
  const referenciasApi = {
    escuela: "escuelaId",
    estado: "estadoId",
    areaSefia: "areaSefiaId",
    tematica: "tematicaId",
    metodologia: "metodologiaId",
    nivelComplejidad: "nivelComplejidadId",
    casaCertificadora: "casaCertificadoraId",
  };

  function desdeApi(registro) {
    const curso = { ...registro, id: registro._id };
    for (const [campo, referencia] of Object.entries(referenciasApi)) {
      curso[campo] = registro[referencia];
    }
    for (const campo of ["ecommerce", "pertenecePrograma"]) {
      if (typeof curso[campo] === "boolean") curso[campo] = curso[campo] ? "si" : "no";
    }
    return curso;
  }

  function campoFormulario(campoApi) {
    return Object.keys(referenciasApi).find(campo => referenciasApi[campo] === campoApi) ?? campoApi;
  }

  function etapaTexto(etapa) {
    return {
      borrador: "Borrador",
      registrado: "Registrado",
      pendienteRevision: "Pendiente de revisión",
      aprobado: "Aprobado",
    }[etapa];
  }

  function esRevisor(rol) {
    return ["administrador", "desarrollo"].includes(rol);
  }

  async function guardarApi(entrada, borrador, enviarRevision = false, corregir = false) {
    const { id, ...datos } = entrada;
    for (const [campo, referencia] of Object.entries(referenciasApi)) {
      datos[referencia] = datos[campo];
      delete datos[campo];
    }
    const ruta = id ? "cursos/" + encodeURIComponent(id) : "cursos";
    if (corregir) return desdeApi(await SGC.Api.pedir(ruta + "/corregir", "PATCH", datos));
    if (enviarRevision) return desdeApi(await SGC.Api.pedir(ruta + "/enviar", "POST", datos));
    return desdeApi(await SGC.Api.pedir(ruta, id ? "PATCH" : "POST", { ...datos, borrador }));
  }

  return {
    desdeApi,
    campoFormulario,
    etapaTexto,
    esRevisor,
    guardarApi,
  };
})();
