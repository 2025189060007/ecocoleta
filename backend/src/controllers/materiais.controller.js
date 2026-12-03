
const MateriaisService = require('../services/materiais.service');

class MateriaisController {

    static async listarTodos(req, res) {
        try {
            const materiais = await MateriaisService.listarTodos();

            return res.status(200).json(materiais);

        } catch (erro) {
            return res.status(500).json({
                mensagem: 'Erro ao listar materiais.',
                erro: erro.message
            });
        }
    }

    static async buscarPorId(req, res) {
        try {
            const { id } = req.params;

            const material = await MateriaisService.buscarPorId(id);

            return res.status(200).json(material);

        } catch (erro) {
            const status = erro.message === 'Material não encontrado.' ? 404 : 500;

            return res.status(status).json({
                mensagem: erro.message
            });
        }
    }

    static async cadastrar(req, res) {
        try {
            const { nome, descricao } = req.body;

            const id = await MateriaisService.cadastrar(nome, descricao);

            return res.status(201).json({
                mensagem: 'Material cadastrado com sucesso.',
                id
            });

        } catch (erro) {
            return res.status(400).json({
                mensagem: erro.message
            });
        }
    }

    static async atualizar(req, res) {
        try {
            const { id } = req.params;
            const { nome, descricao } = req.body;

            await MateriaisService.atualizar(id, nome, descricao);

            return res.status(200).json({
                mensagem: 'Material atualizado com sucesso.'
            });

        } catch (erro) {
            const status = erro.message === 'Material não encontrado.' ? 404 : 400;

            return res.status(status).json({
                mensagem: erro.message
            });
        }
    }

    static async desativar(req, res) {
        try {
            const { id } = req.params;

            await MateriaisService.desativar(id);

            return res.status(200).json({
                mensagem: 'Material desativado com sucesso.'
            });

        } catch (erro) {
            const status = erro.message === 'Material não encontrado.' ? 404 : 500;

            return res.status(status).json({
                mensagem: erro.message
            });
        }
    }

}

module.exports = MateriaisController;
