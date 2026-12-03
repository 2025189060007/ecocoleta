
const { Router } = require('express');
const AuthController = require('../controllers/auth.controller');

const router = Router();

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Realizar login
 *     tags: [Autenticação]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - senha
 *             properties:
 *               email:
 *                 type: string
 *                 example: joao.teste@ecocoleta.com
 *               senha:
 *                 type: string
 *                 example: Senha123
 *     responses:
 *       200:
 *         description: Login realizado com sucesso
 *       401:
 *         description: Email ou senha incorretos
 */
router.post('/login', AuthController.login);

module.exports = router;
