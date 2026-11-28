const { randomUUID } = require('node:crypto');
const { estados, cursos } = require('../data/memoria');

function listar(req, res) {
  res.json(estados);
}

function buscar(req, res, next) {
  const estado = estados.find(e => e.id === req.params.id);
  if (!estado) return res.status(404).json({ mensaje: 'El estado no existe.' });
  req.estado = estado;
  next();
}

function guardar(req, res) {
  const texto = clave => typeof req.body?.[clave] === 'string' ? req.body[clave].trim() : '';
  const codigo = texto('codigo').toUpperCase();
  const nombre = texto('nombre');
  const descripcion = texto('descripcion');
  if (!codigo || !nombre || !descripcion) {
    return res.status(400).json({ mensaje: 'Ingrese código, nombre y descripción.' });
  }
  const otros = estados.filter(e => e !== req.estado);
  if (otros.some(e => e.codigo === codigo)) {
    return res.status(409).json({ mensaje: 'Ya existe un estado con este código.' });
  }
  if (otros.some(e => e.nombre.toLowerCase() === nombre.toLowerCase())) {
    return res.status(409).json({ mensaje: 'Ya existe un estado con este nombre.' });
  }
  if (req.estado) {
    Object.assign(req.estado, { codigo, nombre, descripcion });
    return res.json(req.estado);
  }
  const nuevo = { id: randomUUID(), codigo, nombre, descripcion };
  estados.push(nuevo);
  res.status(201).json(nuevo);
}

function eliminar(req, res) {
  const estado = req.estado;
  if (cursos.some(c => String(c.estado) === estado.id || String(c.estado) === estado.codigo)) {
    return res.status(409).json({ mensaje: 'No se puede eliminar: hay cursos con este estado.' });
  }
  estados.splice(estados.indexOf(estado), 1);
  res.status(204).end();
}

module.exports = { listar, buscar, guardar, eliminar };
