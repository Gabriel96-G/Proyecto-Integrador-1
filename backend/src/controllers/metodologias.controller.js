const { asegurarIndicesCatalogo, crearControladorCatalogo } = require('./catalogos-referenciados');

module.exports = {
    ...crearControladorCatalogo({
        nombreColeccion: 'metodologiasAprendizaje',
        recurso: 'metodología',
        campoCurso: 'metodologia',
        camposAdicionales: { descripcion: 'La descripción es obligatoria.' }
    }),
    asegurarIndicesMetodologias: asegurarIndicesCatalogo
};
