
const { Router } = require('express');

const router = Router();

const materiaisRoutes = require('./materiais.routes');
const pontosRoutes = require('./pontos.routes');
const usuariosRoutes = require('./usuarios.routes');
const authRoutes = require('./auth.routes');
const autenticacao = require('../middlewares/autenticacao');


router.get('/status', autenticacao, (req, res) => {
    res.json({
        status: 'ok',
        sistema: 'EcoColeta'
    });
});

router.use('/materiais', materiaisRoutes);
router.use('/pontos', pontosRoutes);
router.use('/usuarios', usuariosRoutes);
router.use('/auth', authRoutes);

module.exports = router;
