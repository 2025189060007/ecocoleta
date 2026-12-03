
const PontoColetaService = require('../services/pontos.service');

class PontoController {

   static async listarTodos(req, res) {
    try {
        let pontos;

        if (req.usuario && req.usuario.tipo === 'admin') {
            pontos = await PontoColetaService.listarTodos();
        } else {
            pontos = await PontoColetaService.listarAprovados();
        }

        return res.status(200).json(pontos);

    } catch (erro) {
        return res.status(500).json({
            mensagem: 'Erro ao listar pontos de coleta.',
            erro: erro.message
        });
    }
}

    static async buscarPorId(req, res) {
        try {
            const { id } = req.params;

            const ponto = await PontoColetaService.buscarPorId(id);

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
            const status = erro.message === 'Ponto de coleta não encontrado.' ? 404 : 400;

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
            const status = erro.message === 'Ponto de coleta não encontrado.' ? 404 : 400;

            return res.status(status).json({
                mensagem: erro.message
            });
        }
    }

}

module.exports = PontoController;
