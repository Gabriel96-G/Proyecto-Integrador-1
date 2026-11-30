const express = require('express');
const cors = require('cors');
const estados = require('./routes/estados-curso.routes');
const escuelas = require('./routes/escuelas.routes');
const niveles = require('./routes/niveles-complejidad.routes');
const session = require('express-session');
const sesion = require('./routes/sesion.routes');
const app = express();

app.use(cors());
app.use(express.json());
if (process.env.SESSION_SECRET) {
    app.use(session({
        name: 'sgc.sid',
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            maxAge: 30 * 60 * 1000
        }
    }));

    app.use('/api/sesion', sesion);
} else {
    app.use('/api/sesion', (_req, res) =>
        res.status(503).json({ mensaje: 'El servidor no tiene configurada la sesión.' })
    );
}
app.get('/api', (req, res) => res.json({ mensaje: 'API del proyecto en funcionamiento.' }));
app.use('/api/estados-curso', estados);
app.use('/api/escuelas', escuelas);
app.use('/api/niveles-complejidad', niveles);
app.use('/api/cursos', require('./routes/cursos.routes'));
app.use('/api/metodologias', require('./routes/metodologias.routes'));
app.use('/api/casas-certificadoras', require('./routes/casas-certificadoras.routes'));
app.use(express.static(require('node:path').resolve(__dirname, '../../frontend/src')));
app.use((req, res) => res.status(404).json({ mensaje: 'La ruta no existe.' }));
app.use((err, req, res, next) => {
  const estado = err.status || 500;
  let mensaje = 'No se pudo procesar la petición.';
if (err.type === 'entity.parse.failed') {
  mensaje = 'JSON no válido.';
} else if (estado === 400 && !err.type) {
  mensaje = err.message;
}
res.status(estado).json({ mensaje });
});
if (require.main === module) {
  const puerto = Number(process.env.PORT || 4000);
  app.listen(puerto, '127.0.0.1', () => console.log('SGCS API: http://127.0.0.1:' + puerto + '/api'));
}
module.exports = app;
