
const express = require('express');
const router = express.Router();

const autenticacao = require('../middlewares/autenticacao');
const autorizacao = require('../middlewares/autorizacao');

const UsuariosController = require('../controllers/usuarios.controller');

/**
 * @swagger
 * tags:
 *   name: Usuários
 *   description: Gerenciamento de usuários do EcoColeta
 */

/**
 * @swagger
 * /usuarios:
 *   get:
 *     summary: Lista todos os usuários
 *     tags: [Usuários]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de usuários retornada com sucesso
 *       401:
 *         description: Token não informado ou inválido
 *       403:
 *         description: Acesso permitido somente para administradores
 */
router.get(
    '/',
    autenticacao,
    autorizacao('admin'),
    UsuariosController.listarTodos
);

/**
 * @swagger
 * /usuarios/{id}:
 *   get:
 *     summary: Busca um usuário pelo ID
 *     tags: [Usuários]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Usuário encontrado
 *       401:
 *         description: Token não informado ou inválido
 *       403:
 *         description: Acesso permitido somente para administradores
 *       404:
 *         description: Usuário não encontrado
 */
router.get(
    '/:id',
    autenticacao,
    autorizacao('admin'),
    UsuariosController.buscarPorId
);

/**
 * @swagger
 * /usuarios:
 *   post:
 *     summary: Cadastra um novo usuário
 *     tags: [Usuários]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nome
 *               - email
 *               - senha
 *             properties:
 *               nome:
 *                 type: string
 *                 example: João Silva
 *               email:
 *                 type: string
 *                 example: joao@email.com
 *               senha:
 *                 type: string
 *                 format: password
 *                 example: Senha123
 *               telefone:
 *                 type: string
 *                 example: "71999999999"
 *     responses:
 *       201:
 *         description: Usuário cadastrado
 *       400:
 *         description: Dados inválidos
 *       409:
 *         description: Email já cadastrado
 */
router.post(
    '/',
    UsuariosController.cadastrar
);

/**
 * @swagger
 * /usuarios/{id}:
 *   put:
 *     summary: Atualiza os dados de um usuário
 *     tags: [Usuários]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nome
 *               - email
 *               - tipo
 *             properties:
 *               nome:
 *                 type: string
 *               email:
 *                 type: string
 *               telefone:
 *                 type: string
 *               tipo:
 *                 type: string
 *                 enum: [usuario, parceiro, admin]
 *     responses:
 *       200:
 *         description: Usuário atualizado
 *       401:
 *         description: Token não informado ou inválido
 *       403:
 *         description: Acesso permitido somente para administradores
 *       404:
 *         description: Usuário não encontrado
 */
router.put(
    '/:id',
    autenticacao,
    autorizacao('admin'),
    UsuariosController.atualizar
);

/**
 * @swagger
 * /usuarios/{id}/desativar:
 *   patch:
 *     summary: Desativa um usuário
 *     tags: [Usuários]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Usuário desativado
 *       401:
 *         description: Token não informado ou inválido
 *       403:
 *         description: Acesso permitido somente para administradores
 *       404:
 *         description: Usuário não encontrado
 */
router.patch(
    '/:id/desativar',
    autenticacao,
    autorizacao('admin'),
    UsuariosController.desativar
);

module.exports = router;
