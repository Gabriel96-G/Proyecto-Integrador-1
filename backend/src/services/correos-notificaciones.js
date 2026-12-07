const nodemailer = require('nodemailer');
const { randomUUID } = require('node:crypto');

const rolesPorEvento = {
    enviadoRevision: ['desarrollo'],
    cursoAprobado: ['director', 'vicerrectoria']
};
let procesando = false;

function configuracionCorreo() {
    if (!process.env.SMTP_HOST || !process.env.MAIL_FROM) return null;
    const secure = process.env.SMTP_SECURE === 'true';
    const port = Number(process.env.SMTP_PORT || (secure ? 465 : 587));
    if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
    if (Boolean(process.env.SMTP_USER) !== Boolean(process.env.SMTP_PASS)) return null;
    return {
        host: process.env.SMTP_HOST,
        port,
        secure,
        ...(process.env.SMTP_USER ? { auth: {
            user: process.env.SMTP_USER, pass: process.env.SMTP_PASS
        } } : {}),
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000
    };
}

async function procesarCorreos(db) {
    const configuracion = configuracionCorreo();
    if (!configuracion || procesando) return;
    procesando = true;
    const transporte = nodemailer.createTransport(configuracion);
    try {
        const notificaciones = db.collection('notificaciones');
        for (let i = 0; i < 20; i++) {
            const ahora = new Date();
            const token = randomUUID();
            // La reserva permite recuperar envíos interrumpidos sin procesarlos en paralelo.
            const aviso = await notificaciones.findOneAndUpdate({
                evento: { $in: Object.keys(rolesPorEvento) },
                $or: [
                    { 'correo.estado': 'pendiente', 'correo.proximoIntento': { $lte: ahora } },
                    { 'correo.estado': 'enviando', 'correo.reservadoHasta': { $lte: ahora } }
                ]
            }, {
                $set: { 'correo.estado': 'enviando', 'correo.token': token,
                    'correo.reservadoHasta': new Date(ahora.getTime() + 120000) },
                $inc: { 'correo.intentos': 1 }
            }, { sort: { creado: 1, _id: 1 }, returnDocument: 'after' });
            if (!aviso) break;
            const filtro = { _id: aviso._id, 'correo.token': token };
            try {
                const usuario = await db.collection('usuarios').findOne({
                    _id: aviso.destinatarioId, estado: 'activo',
                    rol: { $in: rolesPorEvento[aviso.evento] }
                }, { projection: { correo: 1 } });
                if (!usuario || typeof usuario.correo !== 'string' ||
                    !/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(usuario.correo)) {
                    await notificaciones.updateOne(filtro, {
                        $set: { 'correo.estado': 'omitido', 'correo.motivo': 'destinatario_no_disponible' },
                        $unset: { 'correo.token': '', 'correo.reservadoHasta': '' }
                    });
                    continue;
                }
                const evento = aviso.evento === 'enviadoRevision' ? 'Enviado a revisión' : 'Aprobado';
                const resultado = await transporte.sendMail({
                    from: process.env.MAIL_FROM,
                    to: { address: usuario.correo },
                    messageId: `<notificacion-${aviso._id}@sgc.local>`,
                    subject: `${aviso.correo.codigoCurso}: ${evento}`,
                    text: [
                        `Curso: ${aviso.correo.codigoCurso} — ${aviso.correo.nombreCurso}`,
                        `Evento: ${evento}`,
                        `Fecha del cambio: ${new Date(aviso.creado).toISOString()}`,
                        '', 'Ingrese al Sistema de Gestión Curricular para consultar el curso.'
                    ].join('\n')
                });
                if (!resultado.accepted?.length) throw new Error('Correo no aceptado');
                await notificaciones.updateOne(filtro, {
                    $set: { 'correo.estado': 'enviado', 'correo.enviado': new Date() },
                    $unset: { 'correo.token': '', 'correo.reservadoHasta': '', 'correo.proximoIntento': '' }
                });
            } catch {
                const demora = Math.min(3600000, 60000 * 2 ** Math.min(aviso.correo.intentos - 1, 6));
                await notificaciones.updateOne(filtro, {
                    $set: { 'correo.estado': 'pendiente', 'correo.proximoIntento': new Date(Date.now() + demora) },
                    $unset: { 'correo.token': '', 'correo.reservadoHasta': '' }
                });
            }
        }
    } finally {
        transporte.close();
        procesando = false;
    }
}

function programarCorreos(db) {
    void procesarCorreos(db).catch(() => {
        console.error('[SGC] No se pudieron procesar los correos pendientes. Se reintentará.');
    });
}

function iniciarCorreos(obtenerDb) {
    const procesar = () => {
        if (!configuracionCorreo()) return;
        void obtenerDb().then(programarCorreos).catch(() => {
            console.error('[SGC] No se pudo consultar la cola de correos. Se reintentará.');
        });
    };
    procesar();
    const intervalo = setInterval(procesar, 30000);
    intervalo.unref();
    return () => clearInterval(intervalo);
}

module.exports = { procesarCorreos, programarCorreos, iniciarCorreos };
