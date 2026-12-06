const router = require('express').Router();
const { exigirUsuario } = require('../usuario-autenticado');
const { sugerir } = require('../controllers/sugerencias.controller');

router.post('/', exigirUsuario, sugerir);

module.exports = router;
