const express = require('express');
const argon2 = require('argon2');
const { obtenerDb } = require('../db');

const router = express.Router();

router.post('/', async (req, res, next) => {
    const { correo, contrasena } = req.body ?? {};

    if (typeof correo !== 'string' || !correo.trim() || correo.length > 254 ||
        typeof contrasena !== 'string' || !contrasena || contrasena.length > 256) {
        return res.status(400).json({ mensaje: 'Ingrese el correo y la contraseña.' });
    }

    const db = await obtenerDb();
    const usuario = await db.collection('usuarios').findOne({
        correo: correo.trim().toLowerCase(),
        estado: 'activo'
    });

    if (!usuario?.contrasenaHash || !await argon2.verify(usuario.contrasenaHash, contrasena)) {
        return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos.' });
    }

    req.session.regenerate(error => {
        if (error) return next(error);

        req.session.usuarioId = String(usuario._id);
        req.session.claveVersion = usuario.claveVersion ?? 0;
        req.session.save(errorGuardado => {
            if (errorGuardado) return next(errorGuardado);
            res.json({
                id: String(usuario._id),
                nombre: usuario.nombre,
                correo: usuario.correo,
                rol: usuario.rol
            });
        });
    });
});

router.delete('/', (req, res, next) => {
    req.session.destroy(error => {
        if (error) return next(error);
        res.clearCookie('sgc.sid');
        res.sendStatus(204);
    });
});

router.get('/', require('../usuario-autenticado').exigirUsuario, (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({
        id: String(req.usuario._id),
        rol: req.usuario.rol
    });
});

module.exports = router;
