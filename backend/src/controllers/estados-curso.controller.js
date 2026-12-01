const { crearControladorCatalogo } = require('./catalogos-referenciados');

const normalizarCodigo = codigo => String(codigo).trim().toLocaleUpperCase('es');

module.exports = crearControladorCatalogo({
    nombreColeccion: 'estadosCurso',
    recurso: 'estado del curso',
    campoCurso: 'estado',
    articulo: 'el',
    camposAdicionales: { descripcion: 'La descripción es obligatoria.' },
    codigoValido: codigo => /^[A-Z0-9-]+$/i.test(codigo),
    mensajeCodigo: 'Ingrese un código válido.',
    normalizarCodigoCatalogo: normalizarCodigo,
    validarEliminacion({ registro }) {
        return registro.claveSistema
            ? 'No se puede eliminar un estado inicial protegido.'
            : null;
    }
});
