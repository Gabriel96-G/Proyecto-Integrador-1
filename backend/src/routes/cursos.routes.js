const express = require('express');
const { exigirUsuario } = require('../usuario-autenticado');
const { listar, consultar, catalogos, guardar, enviar, corregir, aprobar, desactivar } = require('../controllers/cursos.controller');

const router = express.Router();

router.get('/', exigirUsuario, listar);
router.post('/', exigirUsuario, guardar);
router.get('/catalogos', exigirUsuario, catalogos);
router.get('/reporte', exigirUsuario, require('../controllers/reporte-cursos.controller').reporteCursos);
router.get('/:id', exigirUsuario, consultar);
router.patch('/:id', exigirUsuario, guardar);

router.post('/:id/enviar', exigirUsuario, enviar);
router.patch('/:id/corregir', exigirUsuario, corregir);
router.post('/:id/aprobar', exigirUsuario, aprobar);
router.post('/:id/desactivar', exigirUsuario, desactivar);

module.exports = router;
