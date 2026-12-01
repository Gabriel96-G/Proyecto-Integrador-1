const { crearControladorCatalogo } = require('./catalogos-referenciados');

const normalizarCodigo = codigo => String(codigo).trim().toLocaleUpperCase('es');

module.exports = crearControladorCatalogo({
    nombreColeccion: 'escuelas',
    recurso: 'escuela',
    campoCurso: 'escuela',
    camposAdicionales: { directorAsociado: 'Seleccione un director asociado.' },
    codigoValido: codigo => /^[A-Z0-9-]+$/i.test(codigo),
    mensajeCodigo: 'Ingrese un código válido.',
    normalizarCodigoCatalogo: normalizarCodigo,
    async validarEliminacion({ db, referencias, session }) {
        const carrera = await db.collection('carreras').findOne({
            $or: [
                { escuelaId: { $in: referencias } },
                { escuela: { $in: referencias } }
            ]
        }, { session, projection: { _id: 1 } });
        return carrera ? 'No se puede eliminar la escuela porque tiene carreras asociadas.' : null;
    }
});
