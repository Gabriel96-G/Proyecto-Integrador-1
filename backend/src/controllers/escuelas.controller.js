const { ObjectId } = require('mongodb');
const { crearControladorCatalogo } = require('./catalogos-referenciados');
const { error, normalizar } = require('../seguridad-cuentas');

const normalizarCodigo = codigo => String(codigo).trim().toLocaleUpperCase('es');
const nombreDirector = usuario =>
    [usuario.nombre, usuario.primerApellido, usuario.segundoApellido].filter(Boolean).join(' ');

async function datosDirector(db, entrada, campos) {
    const usuarios = db.collection('usuarios');
    const filtro = { rol: 'director', estado: 'activo' };
    const opciones = { projection: { nombre: 1, primerApellido: 1, segundoApellido: 1 } };
    let director;
    if (entrada.directorId !== undefined) {
        if (typeof entrada.directorId === 'string' && ObjectId.isValid(entrada.directorId)) {
            director = await usuarios.findOne({ ...filtro, _id: new ObjectId(entrada.directorId) }, opciones);
        }
    } else {
        const nombre = normalizar(campos.directorAsociado);
        const coincidencias = (await usuarios.find(filtro, opciones).toArray())
            .filter(usuario => normalizar(nombreDirector(usuario)) === nombre);
        if (coincidencias.length === 1) [director] = coincidencias;
    }
    if (!director) {
        const mensaje = 'Seleccione un director activo.';
        throw error(400, mensaje, { directorAsociado: mensaje });
    }
    return { directorId: director._id, directorAsociado: nombreDirector(director) };
}

module.exports = crearControladorCatalogo({
    nombreColeccion: 'escuelas',
    recurso: 'escuela',
    campoCurso: 'escuela',
    camposAdicionales: { directorAsociado: 'Seleccione un director asociado.' },
    camposLectura: ['directorId'],
    completarDatos: datosDirector,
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
