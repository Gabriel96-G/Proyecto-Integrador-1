const router = require('express').Router();
const c = require('../controllers/escuelas.controller');

router.get('/', c.listar);
router.get('/:id', c.buscar, (req, res) => res.json(req.escuela));
router.post('/', c.guardar);
router.put('/:id', c.buscar, c.guardar);
router.delete('/:id', c.buscar, c.eliminar);

module.exports = router;
