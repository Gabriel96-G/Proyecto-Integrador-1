// Cliente compartido por las pantallas. La dirección puede cambiarse antes de cargar este archivo.
window.SGC = window.SGC || {};

SGC.Api = (() => {
    const base = window.SGC_API_URL || "/api";

    async function pedir(ruta, metodo = "GET", datos) {
        const opciones = {
            method: metodo,
            headers: { Accept: "application/json" },
            cache: metodo === "GET" ? "no-store" : "default"
        };

        if (datos instanceof Blob) {
            opciones.headers["Content-Type"] = "application/octet-stream";
            opciones.body = datos;
        } else if (datos !== undefined) {
            opciones.headers["Content-Type"] = "application/json";
            opciones.body = JSON.stringify(datos);
        }

        const respuesta = await fetch(
            base + "/" + ruta.replace(/^\/+/, ""),
            opciones
        );

        const texto = await respuesta.text();
        let resultado = null;

        if (texto.trim()) {
            try {
                resultado = JSON.parse(texto);
            } catch {
                if (respuesta.ok) {
                    throw new Error(
                        "El servidor no devolvió JSON. Revise la ruta de la API."
                    );
                }
            }
        }

        if (!respuesta.ok) {
            const error = new Error(
                resultado?.mensaje ||
                resultado?.message ||
                "Error HTTP " + respuesta.status
            );
            error.status = respuesta.status;
            error.campo = resultado?.campo;
            error.errores = resultado?.errores;
            error.campos = resultado?.campos;
            throw error;
        }

        return resultado;
    }

    return { pedir };
})();
