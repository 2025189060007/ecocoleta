
const express = require('express');
const router = express.Router();

const PontoController = require('../controllers/pontos.controller');
const autenticacao = require('../middlewares/autenticacao');
const autorizacao = require('../middlewares/autorizacao');
const autenticacaoOpcional = require('../middlewares/autenticacaoOpcional');

/**
 * @swagger
 * tags:
 *   name: Pontos de Coleta
 *   description: Gerenciamento dos pontos de coleta
 */

/**
 * @swagger
 * /pontos:
 *   get:
 *     summary: Lista os pontos de coleta
 *     description: |
 *       A listagem varia conforme o nível de acesso:
 *       - Visitantes: visualizam somente pontos aprovados.
 *       - Usuários e parceiros autenticados: visualizam somente pontos aprovados.
 *       - Administradores autenticados: visualizam todos os pontos,
 *         incluindo pendentes e inativos.
 *     tags: [Pontos de Coleta]
 *     responses:
 *       200:
 *         description: Lista de pontos retornada com sucesso
 *       401:
 *         description: Token inválido
 */
router.get(
    '/',
    autenticacaoOpcional,
    PontoController.listarTodos
);
/**
 * @swagger
 * /pontos/{id}:
 *   get:
 *     summary: Busca um ponto de coleta pelo ID
 *     tags: [Pontos de Coleta]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Ponto encontrado
 *       404:
 *         description: Ponto não encontrado
 */
router.get('/:id', PontoController.buscarPorId);

/**
 * @swagger
 * /pontos:
 *   post:
 *     summary: Cadastra um novo ponto de coleta
 *     tags: [Pontos de Coleta]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nome
 *               - logradouro
 *               - bairro
 *               - cidade
 *               - estado
 *             properties:
 *               nome:
 *                 type: string
 *               descricao:
 *                 type: string
 *               cep:
 *                 type: string
 *               logradouro:
 *                 type: string
 *               numero:
 *                 type: string
 *               complemento:
 *                 type: string
 *               bairro:
 *                 type: string
 *               cidade:
 *                 type: string
 *               estado:
 *                 type: string
 *                 example: BA
 *               telefone:
 *                 type: string
 *               email:
 *                 type: string
 *               horario_abertura:
 *                 type: string
 *                 example: "08:00:00"
 *               horario_fechamento:
 *                 type: string
 *                 example: "17:00:00"
 *               dias_funcionamento:
 *                 type: string
 *     responses:
 *       201:
 *         description: Ponto cadastrado com sucesso
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: Token não informado ou inválido
 *       403:
 *         description: Acesso permitido somente para parceiros e administradores
 */
router.post(
    '/',
    autenticacao,
    autorizacao('parceiro', 'admin'),
    PontoController.cadastrar
);

/**
 * @swagger
 * /pontos/{id}:
 *   put:
 *     summary: Atualiza um ponto de coleta
 *     tags: [Pontos de Coleta]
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
 *             properties:
 *               nome:
 *                 type: string
 *               descricao:
 *                 type: string
 *               cep:
 *                 type: string
 *               logradouro:
 *                 type: string
 *               numero:
 *                 type: string
 *               complemento:
 *                 type: string
 *               bairro:
 *                 type: string
 *               cidade:
 *                 type: string
 *               estado:
 *                 type: string
 *               telefone:
 *                 type: string
 *               email:
 *                 type: string
 *               horario_abertura:
 *                 type: string
 *               horario_fechamento:
 *                 type: string
 *               dias_funcionamento:
 *                 type: string
 *     responses:
 *       200:
 *         description: Ponto atualizado com sucesso
 *       401:
 *         description: Token não informado ou inválido
 *       403:
 *         description: Sem permissão para editar este ponto
 *       404:
 *         description: Ponto não encontrado
 */
router.put(
    '/:id',
    autenticacao,
    autorizacao('parceiro', 'admin'),
    PontoController.atualizar
);

/**
 * @swagger
 * /pontos/{id}/status:
 *   patch:
 *     summary: Altera o status de um ponto de coleta
 *     tags: [Pontos de Coleta]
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
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [pendente, aprovado, inativo]
 *     responses:
 *       200:
 *         description: Status alterado com sucesso
 *       401:
 *         description: Token não informado ou inválido
 *       403:
 *         description: Acesso permitido somente para administradores
 *       400:
 *         description: Status inválido
 *       404:
 *         description: Ponto não encontrado
 */
router.patch(
    '/:id/status',
    autenticacao,
    autorizacao('admin'),
    PontoController.alterarStatus
);

module.exports = router;
