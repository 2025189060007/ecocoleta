
const PontoColetaService = require('../services/pontos.service');

class PontoController {

    static async listarTodos(req, res) {
        try {
            let pontos;

            if (req.usuario && req.usuario.tipo === 'admin') {
                pontos = await PontoColetaService.listarTodos(req.query);
            } else {
                pontos = await PontoColetaService.listarAprovados(req.query);
            }

            return res.status(200).json(pontos);

        } catch (erro) {
            const errosValidacao = [
                'Filtro de materiais inválido.',
                'Modo de filtragem de materiais inválido. Use "qualquer" ou "todos".'
            ];

            if (errosValidacao.includes(erro.message)) {
                return res.status(400).json({
                    mensagem: erro.message
                });
            }

            return res.status(500).json({
                mensagem: 'Erro ao listar pontos de coleta.',
                erro: erro.message
            });
        }
    }

    static async buscarPorId(req, res) {
        try {
            const { id } = req.params;

            const ponto = await PontoColetaService.buscarPorId(id, req.usuario);

            return res.status(200).json(ponto);

        } catch (erro) {
            const status = erro.message === 'Ponto de coleta não encontrado.' ? 404 : 500;

            return res.status(status).json({
                mensagem: erro.message
            });
        }
    }

    static async cadastrar(req, res) {
        try {
            const id = await PontoColetaService.cadastrar(
                req.body,
                req.usuario
            );

            return res.status(201).json({
                mensagem: 'Ponto de coleta cadastrado com sucesso.',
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

            await PontoColetaService.atualizar(
                id,
                req.body,
                req.usuario
            );

            return res.status(200).json({
                mensagem: 'Ponto de coleta atualizado com sucesso.'
            });

        } catch (erro) {
            let status = 400;

            if (erro.message === 'Ponto de coleta não encontrado.') {
                status = 404;
            } else if (erro.message === 'Você não tem permissão para editar este ponto.') {
                status = 403;
            }

            return res.status(status).json({
                mensagem: erro.message
            });
        }
    }

    static async alterarStatus(req, res) {
        try {
            const { id } = req.params;
            const { status } = req.body;

            await PontoColetaService.alterarStatus(
                id,
                status,
                req.usuario
            );

            return res.status(200).json({
                mensagem: 'Status do ponto alterado com sucesso.'
            });

        } catch (erro) {
            let status = 400;

            if (erro.message === 'Ponto de coleta não encontrado.') {
                status = 404;
            } else if (erro.message === 'Somente administradores podem alterar o status.') {
                status = 403;
            }

            return res.status(status).json({
                mensagem: erro.message
            });
        }
    }

}

module.exports = PontoController;
