SGC.Escuelas = (() => {
    const recurso = "escuelas";

    async function listar() {
        const escuelas = await SGC.Api.pedir(recurso);
        if (!Array.isArray(escuelas)) throw new Error("Se esperaba una lista de escuelas.");
        return escuelas;
    }

    async function guardar(datos, anterior) {
        if (!anterior) return SGC.Api.pedir(recurso, "POST", datos);
        const id = anterior._id ?? anterior.id ?? anterior.codigo;
        return SGC.Api.pedir(recurso + "/" + encodeURIComponent(id), "PUT", datos);
    }

    async function eliminar(escuela) {
        const id = escuela._id ?? escuela.id ?? escuela.codigo;
        return SGC.Api.pedir(recurso + "/" + encodeURIComponent(id), "DELETE");
    }

    return { listar, guardar, eliminar };
})();
