const { randomUUID } = require('node:crypto');
const { nivelesComplejidad, cursos } = require('../data/memoria');
const iniciales = new Set(['1', '2', '3', '4', '5']);

function listar(req, res) {
  res.json(nivelesComplejidad);
}

function buscar(req, res, next) {
  const nivel = nivelesComplejidad.find(n => n.id === req.params.id);
  if (!nivel) return res.status(404).json({ mensaje: 'El nivel de complejidad no existe.' });
  req.nivel = nivel;
  next();
}

function guardar(req, res) {
  const texto = clave => typeof req.body?.[clave] === 'string' ? req.body[clave].trim() : '';
  const codigo = texto('codigo');
  const nombre = texto('nombre');
  const descripcion = texto('descripcion');

  if (!/^\d+$/.test(codigo) || !nombre || !descripcion) {
    return res.status(400).json({ mensaje: 'Ingrese un código numérico, nombre y descripción.' });
  }

  const otros = nivelesComplejidad.filter(n => n !== req.nivel);
  if (otros.some(n => n.codigo === codigo)) {
    return res.status(409).json({ mensaje: 'Ya existe un nivel con este código.' });
  }
  if (otros.some(n => n.nombre.toLowerCase() === nombre.toLowerCase())) {
    return res.status(409).json({ mensaje: 'Ya existe un nivel con este nombre.' });
  }

  if (req.nivel) {
    Object.assign(req.nivel, { codigo, nombre, descripcion });
    return res.json(req.nivel);
  }

  const nuevo = { id: randomUUID(), codigo, nombre, descripcion };
  nivelesComplejidad.push(nuevo);
  res.status(201).json(nuevo);
}

function eliminar(req, res) {
  const nivel = req.nivel;
  if (iniciales.has(nivel.id) || iniciales.has(nivel.codigo)) {
    return res.status(409).json({ mensaje: 'No se puede eliminar un nivel inicial protegido.' });
  }
  if (cursos.some(c => String(c.nivelComplejidad) === nivel.id || String(c.nivelComplejidad) === nivel.codigo)) {
    return res.status(409).json({ mensaje: 'No se puede eliminar: hay cursos con este nivel.' });
  }
  nivelesComplejidad.splice(nivelesComplejidad.indexOf(nivel), 1);
  res.status(204).end();
}

module.exports = { listar, buscar, guardar, eliminar };
