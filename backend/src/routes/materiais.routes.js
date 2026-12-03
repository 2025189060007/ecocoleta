
const express = require('express');
const router = express.Router();

const MateriaisController = require('../controllers/materiais.controller');

/**
 * @swagger
 * tags:
 *   name: Materiais
 *   description: Gerenciamento de materiais recicláveis
 */

/**
 * @swagger
 * /materiais:
 *   get:
 *     summary: Lista todos os materiais
 *     tags: [Materiais]
 *     responses:
 *       200:
 *         description: Lista de materiais retornada com sucesso
 */
router.get('/', MateriaisController.listarTodos);

/**
 * @swagger
 * /materiais/{id}:
 *   get:
 *     summary: Busca um material pelo ID
 *     tags: [Materiais]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Material encontrado
 *       404:
 *         description: Material não encontrado
 */
router.get('/:id', MateriaisController.buscarPorId);

/**
 * @swagger
 * /materiais:
 *   post:
 *     summary: Cadastra um novo material
 *     tags: [Materiais]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nome
 *             properties:
 *               nome:
 *                 type: string
 *               descricao:
 *                 type: string
 *     responses:
 *       201:
 *         description: Material cadastrado
 *       400:
 *         description: Dados inválidos
 */
router.post('/', MateriaisController.cadastrar);

/**
 * @swagger
 * /materiais/{id}:
 *   put:
 *     summary: Atualiza um material
 *     tags: [Materiais]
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
 *             properties:
 *               nome:
 *                 type: string
 *               descricao:
 *                 type: string
 *     responses:
 *       200:
 *         description: Material atualizado
 *       404:
 *         description: Material não encontrado
 */
router.put('/:id', MateriaisController.atualizar);

/**
 * @swagger
 * /materiais/{id}/desativar:
 *   patch:
 *     summary: Desativa um material
 *     tags: [Materiais]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Material desativado
 *       404:
 *         description: Material não encontrado
 */
router.patch('/:id/desativar', MateriaisController.desativar);

module.exports = router;
