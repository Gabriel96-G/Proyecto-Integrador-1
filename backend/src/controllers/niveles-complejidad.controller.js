const { crearControladorCatalogo } = require('./catalogos-referenciados');

const iniciales = new Set(['1', '2', '3', '4', '5']);

module.exports = crearControladorCatalogo({
    nombreColeccion: 'nivelesComplejidad',
    recurso: 'nivel de complejidad',
    campoCurso: 'nivelComplejidad',
    articulo: 'el',
    camposAdicionales: { descripcion: 'La descripción es obligatoria.' },
    validarEliminacion({ registro }) {
        return registro.esInicial || iniciales.has(String(registro.codigo))
            ? 'No se puede eliminar un nivel inicial protegido.'
            : null;
    }
});
