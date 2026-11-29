SGC.NivelesComplejidad = (() => {
    const recurso = "niveles-complejidad";
    const claveCompatible = "nivelesComplejidad";

    function actualizarCache(niveles) {
        localStorage.setItem(claveCompatible, JSON.stringify(niveles));
    }

    async function listar() {
        const niveles = await SGC.Api.pedir(recurso);
        if (!Array.isArray(niveles)) throw new Error("Se esperaba una lista de niveles de complejidad.");
        // Mantiene disponibles los niveles para el formulario de cursos mientras ese módulo se migra.
        actualizarCache(niveles);
        return niveles;
    }

    async function guardar(datos, anterior) {
        const resultado = anterior
            ? await SGC.Api.pedir(recurso + "/" + encodeURIComponent(anterior._id ?? anterior.id ?? anterior.codigo), "PUT", datos)
            : await SGC.Api.pedir(recurso, "POST", datos);
        await listar();
        return resultado;
    }

    async function eliminar(nivel) {
        const id = nivel._id ?? nivel.id ?? nivel.codigo;
        await SGC.Api.pedir(recurso + "/" + encodeURIComponent(id), "DELETE");
        await listar();
    }

    return { listar, guardar, eliminar };
})();
