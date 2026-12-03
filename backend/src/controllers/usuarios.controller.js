
const UsuariosService = require('../services/usuarios.service');

class UsuariosController {

    static async listarTodos(req, res) {
        try {
            const usuarios = await UsuariosService.listarTodos();

            return res.status(200).json(usuarios);

        } catch (erro) {
            return res.status(500).json({
                mensagem: 'Erro ao listar usuários.',
                erro: erro.message
            });
        }
    }

    static async buscarPorId(req, res) {
        try {
            const { id } = req.params;

            const usuario = await UsuariosService.buscarPorId(id);

            return res.status(200).json(usuario);

        } catch (erro) {
            const status = erro.message === 'Usuário não encontrado.' ? 404 : 500;

            return res.status(status).json({
                mensagem: erro.message
            });
        }
    }

    static async cadastrar(req, res) {
        try {
            const id = await UsuariosService.cadastrar(req.body);

            return res.status(201).json({
                mensagem: 'Usuário cadastrado com sucesso.',
                id
            });

        } catch (erro) {
            const status = erro.code === 'ER_DUP_ENTRY' ? 409 : 400;

            return res.status(status).json({
                mensagem: erro.code === 'ER_DUP_ENTRY'
                    ? 'Este email já está cadastrado.'
                    : erro.message
            });
        }
    }

    static async atualizar(req, res) {
        try {
            const { id } = req.params;

            await UsuariosService.atualizar(id, req.body);

            return res.status(200).json({
                mensagem: 'Usuário atualizado com sucesso.'
            });

        } catch (erro) {
            const status = erro.message === 'Usuário não encontrado.' ? 404 : 400;

            return res.status(status).json({
                mensagem: erro.message
            });
        }
    }

    static async desativar(req, res) {
        try {
            const { id } = req.params;

            await UsuariosService.desativar(id);

            return res.status(200).json({
                mensagem: 'Usuário desativado com sucesso.'
            });

        } catch (erro) {
            const status = erro.message === 'Usuário não encontrado.' ? 404 : 500;

            return res.status(status).json({
                mensagem: erro.message
            });
        }
    }

}

module.exports = UsuariosController;
