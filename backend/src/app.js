const express = require('express');
const cors = require('cors');
const estados = require('./routes/estados-curso.routes');
const escuelas = require('./routes/escuelas.routes');
const niveles = require('./routes/niveles-complejidad.routes');
const app = express();

app.use(cors());
app.use(express.json());
app.get('/api', (req, res) => res.json({ mensaje: 'API del proyecto en funcionamiento.' }));
app.use('/api/estados-curso', estados);
app.use('/api/escuelas', escuelas);
app.use('/api/niveles-complejidad', niveles);
app.use((req, res) => res.status(404).json({ mensaje: 'La ruta no existe.' }));
app.use((err, req, res, next) => {
  const estado = err.status || 500;
  res.status(estado).json({ mensaje: estado === 400 ? 'JSON no válido.' : 'No se pudo procesar la petición.' });
});

if (require.main === module) {
  const puerto = Number(process.env.PORT || 4000);
  app.listen(puerto, '127.0.0.1', () => console.log('SGCS API: http://127.0.0.1:' + puerto + '/api'));
}
module.exports = app;
