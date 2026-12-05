const { Router } = require('express');
const { randomInt, createHash } = require('node:crypto');
const argon2 = require('argon2');
const nodemailer = require('nodemailer');
const { obtenerDb } = require('../db');
const { exigirUsuario } = require('../usuario-autenticado');
const { claveValida, cifrar, error, texto } = require('../seguridad-cuentas');
const router = Router();
const huella = valor => createHash('sha256').update(valor).digest('hex');
const intentos = new Map();
function limitar(req, res, next) {
    const ahora = Date.now();
    for (const [clave, valor] of intentos) if (valor.vence <= ahora) intentos.delete(clave);
    const clave = req.ip + ':' + req.path;
    const valor = intentos.get(clave) || { cantidad: 0, vence: ahora + 60000 };
    intentos.set(clave, valor);
    if (++valor.cantidad > 15) throw error(429, 'Espere un minuto antes de volver a intentarlo.');
    next();
}
router.post('/cambiar-contrasena', exigirUsuario, async (req, res) => {
    const db = await obtenerDb();
    const usuario = await db.collection('usuarios').findOne({ _id: req.usuario._id });
    if (typeof req.body?.contrasenaActual !== 'string' || req.body.contrasenaActual.length > 256 || !await argon2.verify(usuario.contrasenaHash, req.body.contrasenaActual)) throw error(400, 'La contraseña actual no es correcta.');
    if (!claveValida(req.body?.nuevaContrasena)) throw error(400, 'Use de 8 a 15 caracteres con mayúscula, minúscula y número.');
    const resultado = await db.collection('usuarios').findOneAndUpdate({ _id: usuario._id, contrasenaHash: usuario.contrasenaHash }, {
        $set: { contrasenaHash: await cifrar(req.body.nuevaContrasena), actualizado: new Date() }, $inc: { claveVersion: 1 }
    }, { returnDocument: 'after' });
    if (!resultado) throw error(409, 'La cuenta cambió. Vuelva a iniciar sesión.');
    req.session.claveVersion = resultado.claveVersion;
    await db.collection('recuperaciones').deleteOne({ _id: usuario._id });
    res.json({ mensaje: 'La contraseña se actualizó correctamente.' });
});
router.post('/recuperar', limitar, async (req, res) => {
    const correo = texto(req.body, 'correo').toLowerCase();
    const enTerminal = process.env.NODE_ENV === 'development' &&
        process.env.SGC_RECUPERACION_TERMINAL === '1' &&
        correo === 'prueba@ucenfotec.ac.cr' &&
        ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    if (!enTerminal && (!process.env.SMTP_HOST || !process.env.MAIL_FROM)) throw error(503, 'El servicio de correo no está configurado. Contacte al administrador.');
    const db = await obtenerDb();
    const usuario = await db.collection('usuarios').findOne({ correo, estado: 'activo' });
    if (usuario) {
        const recuperaciones = db.collection('recuperaciones');
        await recuperaciones.createIndex({ vence: 1 }, { expireAfterSeconds: 0 });
        const ahora = new Date();
        const anterior = await recuperaciones.findOne({ _id: usuario._id });
        if (!anterior || anterior.creado < new Date(ahora.getTime() - 60000)) {
            const codigo = String(randomInt(100000, 1000000));
            const solicitud = { _id: usuario._id, codigoHash: huella(codigo), creado: ahora, vence: new Date(ahora.getTime() + 600000), intentos: 0 };
            let disponible;
            if (!anterior) {
                try { await recuperaciones.insertOne(solicitud); disponible = true; }
                catch (e) { if (e.code !== 11000) throw e; }
            } else {
                disponible = (await recuperaciones.replaceOne({ _id: usuario._id, codigoHash: anterior.codigoHash, creado: anterior.creado }, solicitud)).modifiedCount > 0;
            }
            if (disponible && enTerminal) {
                console.log('[SGC local] Código de recuperación de prueba: ' + codigo + ' (vence en 10 minutos).');
            } else if (disponible) {
                const transporte = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: process.env.SMTP_SECURE === 'true',
                    ...(process.env.SMTP_USER ? { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } } : {}) });
                try {
                    await transporte.sendMail({ from: process.env.MAIL_FROM, to: usuario.correo, subject: 'Código de recuperación de acceso — SGC',
                        text: 'Su código de un solo uso es ' + codigo + '. Vence en 10 minutos. Si no solicitó este cambio, ignore este correo.' });
                } catch {
                    await recuperaciones.deleteOne({ _id: usuario._id, codigoHash: solicitud.codigoHash });
                    throw error(503, 'No se pudo enviar el correo. Inténtelo más tarde.');
                } finally { transporte.close(); }
            }
        }
    }
    res.json({ mensaje: enTerminal
        ? 'Revise la terminal de la API. Si ya pidió un código, espere un minuto antes de solicitar otro.'
        : 'Si el correo está registrado y activo, recibirá un código de un solo uso. Revise su bandeja de entrada.' });
});
router.post('/restablecer', limitar, async (req, res) => {
    if (!claveValida(req.body?.nuevaContrasena)) throw error(400, 'Use de 8 a 15 caracteres con mayúscula, minúscula y número.');
    const db = await obtenerDb();
    const usuario = await db.collection('usuarios').findOne({ correo: texto(req.body, 'correo').toLowerCase(), estado: 'activo' });
    if (!usuario || typeof req.body.codigo !== 'string' || !/^\d{6}$/.test(req.body.codigo)) throw error(400, 'El código no es válido, venció o ya fue utilizado.');
    const filtro = { _id: usuario._id, vence: { $gt: new Date() }, intentos: { $lt: 5 } };
    const hash = await cifrar(req.body.nuevaContrasena);
    const solicitud = await db.collection('recuperaciones').findOneAndDelete({ ...filtro, codigoHash: huella(req.body.codigo) });
    if (!solicitud) {
        await db.collection('recuperaciones').updateOne(filtro, { $inc: { intentos: 1 } });
        throw error(400, 'El código no es válido, venció o ya fue utilizado.');
    }
    await db.collection('usuarios').updateOne({ _id: usuario._id }, { $set: { contrasenaHash: hash, actualizado: new Date() }, $inc: { claveVersion: 1 } });
    res.json({ mensaje: 'La contraseña se restableció. Inicie sesión con su nueva contraseña.' });
});
module.exports = router;
