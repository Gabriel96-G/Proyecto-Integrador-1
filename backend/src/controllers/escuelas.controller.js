const { randomUUID } = require('node:crypto');
const { escuelas } = require('../data/memoria');

function listar(req, res) {
  res.json(escuelas);
}

function buscar(req, res, next) {
  const escuela = escuelas.find(e => e.id === req.params.id);
  if (!escuela) return res.status(404).json({ mensaje: 'La escuela no existe.' });
  req.escuela = escuela;
  next();
}

function guardar(req, res) {
  const texto = clave => typeof req.body?.[clave] === 'string' ? req.body[clave].trim() : '';
  const codigo = texto('codigo').toUpperCase();
  const nombre = texto('nombre');
  const directorAsociado = texto('directorAsociado');

  if (!codigo || !nombre || !directorAsociado) {
    return res.status(400).json({ mensaje: 'Ingrese código, nombre y director asociado.' });
  }

  const otros = escuelas.filter(e => e !== req.escuela);
  if (otros.some(e => e.codigo === codigo)) {
    return res.status(409).json({ mensaje: 'Ya existe una escuela con este código.' });
  }

  if (req.escuela) {
    Object.assign(req.escuela, { codigo, nombre, directorAsociado });
    return res.json(req.escuela);
  }

  const nueva = { id: randomUUID(), codigo, nombre, directorAsociado };
  escuelas.push(nueva);
  res.status(201).json(nueva);
}

function eliminar(req, res) {
  escuelas.splice(escuelas.indexOf(req.escuela), 1);
  res.status(204).end();
}

module.exports = { listar, buscar, guardar, eliminar };
