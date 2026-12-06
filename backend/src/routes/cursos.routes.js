const express = require('express');
const { exigirUsuario } = require('../usuario-autenticado');
const { listar, consultar, catalogos, guardar, enviar, desactivar } = require('../controllers/cursos.controller');

const router = express.Router();

router.get('/', exigirUsuario, listar);
router.post('/', exigirUsuario, guardar);
router.get('/catalogos', exigirUsuario, catalogos);
router.get('/:id', exigirUsuario, consultar);
router.patch('/:id', exigirUsuario, guardar);

router.post('/:id/enviar', exigirUsuario, enviar);

router.post('/:id/desactivar', exigirUsuario, desactivar);

module.exports = router;
