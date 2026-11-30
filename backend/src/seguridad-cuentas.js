const argon2 = require('argon2');
const { ObjectId } = require('mongodb');
const normalizar = valor => String(valor ?? '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const claveValida = clave => typeof clave === 'string' && /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)\S{8,15}$/.test(clave);
const error = (status, mensaje, campos) => Object.assign(new Error(mensaje), { status, campos });
const texto = (datos, campo) => typeof datos?.[campo] === 'string' ? datos[campo].trim() : '';
function identificador(valor, campo = 'id') {
    if (valor instanceof ObjectId) return valor;
    if (typeof valor !== 'string' || !/^[a-f0-9]{24}$/i.test(valor)) throw error(400, 'Seleccione un identificador válido.', { [campo]: 'Seleccione un registro disponible.' });
    return new ObjectId(valor);
}
function publico(registro) {
    const datos = { ...registro, id: String(registro._id) };
    for (const campo of Object.keys(datos)) {
        if (['_id', 'contrasenaHash', 'claveVersion', 'versionAsociaciones'].includes(campo) || campo.endsWith('Normalizado') || campo.endsWith('Clave')) delete datos[campo];
    }
    if (registro.escuelaId) datos.escuela = String(registro.escuelaId);
    return datos;
}
async function administrador(req, res, next) {
    if (req.usuario.rol !== 'administrador') throw error(403, 'Solo un administrador puede realizar esta operación.');
    next();
}
module.exports = { normalizar, claveValida, error, texto, identificador, publico, administrador,
    cifrar: clave => argon2.hash(clave, { type: argon2.argon2id }) };
