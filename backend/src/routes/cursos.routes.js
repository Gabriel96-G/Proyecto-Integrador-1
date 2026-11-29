const express = require('express');
const { exigirUsuario } = require('../usuario-autenticado');
const { listar, consultar, catalogos, guardar } = require('../controllers/cursos.controller');

const router = express.Router();

router.get('/', exigirUsuario, listar);
router.post('/', exigirUsuario, guardar);
router.get('/catalogos', exigirUsuario, catalogos);
router.get('/:id', exigirUsuario, consultar);
router.patch('/:id', exigirUsuario, guardar);

module.exports = router;
