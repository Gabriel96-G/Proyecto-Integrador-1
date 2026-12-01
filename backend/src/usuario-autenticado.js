const { ObjectId } = require('mongodb');
const { obtenerDb } = require('./db');

async function exigirUsuario(req, res, next) {
    const id = req.session?.usuarioId;
    if (!id || !ObjectId.isValid(id)) {
        return res.status(401).json({ mensaje: 'Inicie sesión para continuar.' });
    }

    const db = await obtenerDb();
    const usuario = await db.collection('usuarios').findOne(
        { _id: new ObjectId(id), estado: 'activo' },
        { projection: { rol: 1, carreraIds: 1, claveVersion: 1 } }
    );

    if (!usuario || (req.session.claveVersion ?? 0) !== (usuario.claveVersion ?? 0)) {
        return res.status(401).json({ mensaje: 'La sesión ya no es válida.' });
    }

    req.usuario = usuario;
    next();
}

module.exports = { exigirUsuario };
