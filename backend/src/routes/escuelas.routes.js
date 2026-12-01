const router = require('express').Router();
const { exigirUsuario } = require('../usuario-autenticado');
const { listar, consultar, guardar, eliminar } = require('../controllers/escuelas.controller');

router.use(exigirUsuario, (req, res, next) => {
    if (req.usuario.rol !== 'administrador') {
        return res.status(403).json({ mensaje: 'Solo Administración puede gestionar escuelas.' });
    }
    next();
});

router.get('/', listar);
router.post('/', guardar);
router.get('/:id', consultar);
router.put('/:id', guardar);
router.delete('/:id', eliminar);

module.exports = router;
