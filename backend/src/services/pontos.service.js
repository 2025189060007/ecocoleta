
const PontoColeta = require('../models/pontoColeta');

class PontoColetaService {

    static async listarTodos() {
        return await PontoColeta.listarTodos();
    }

    static async listarAprovados() {
    return await PontoColeta.listarAprovados();
}

    static async buscarPorId(id) {
        const ponto = await PontoColeta.buscarPorId(id);

        if (!ponto) {
            throw new Error('Ponto de coleta não encontrado.');
        }

        return ponto;
    }

    static async cadastrar(dados, usuario) {

        const {
            nome,
            logradouro,
            bairro,
            cidade,
            estado
        } = dados;

        if (!nome || nome.trim() === '') {
            throw new Error('O nome do ponto é obrigatório.');
        }

        if (!logradouro || logradouro.trim() === '') {
            throw new Error('O logradouro é obrigatório.');
        }

        if (!bairro || bairro.trim() === '') {
            throw new Error('O bairro é obrigatório.');
        }

        if (!cidade || cidade.trim() === '') {
            throw new Error('A cidade é obrigatória.');
        }

        if (!estado || !/^[A-Z]{2}$/i.test(estado)) {
            throw new Error('Informe uma sigla de estado válida.');
        }

        dados.nome = nome.trim();
        dados.logradouro = logradouro.trim();
        dados.bairro = bairro.trim();
        dados.cidade = cidade.trim();
        dados.estado = estado.toUpperCase();

        // O responsável é definido pelo usuário autenticado.
        dados.responsavel_id = usuario.id;

        return await PontoColeta.cadastrar(dados);
    }

    static async atualizar(id, dados, usuario) {

        const ponto = await this.buscarPorId(id);

        // Parceiros só podem atualizar os próprios pontos.
        if (
            usuario.tipo === 'parceiro' &&
            ponto.responsavel_id !== usuario.id
        ) {
            throw new Error('Você não tem permissão para editar este ponto.');
        }

        const obrigatorios = [
            'nome',
            'logradouro',
            'bairro',
            'cidade',
            'estado'
        ];

        for (const campo of obrigatorios) {
            if (!dados[campo] || dados[campo].trim() === '') {
                throw new Error(`O campo ${campo} é obrigatório.`);
            }
        }

        if (!/^[A-Z]{2}$/i.test(dados.estado)) {
            throw new Error('Informe uma sigla de estado válida.');
        }

        dados.estado = dados.estado.toUpperCase();

        await PontoColeta.atualizar(id, dados);

        return true;
    }

    static async alterarStatus(id, status, usuario) {

        if (usuario.tipo !== 'admin') {
            throw new Error('Somente administradores podem alterar o status.');
        }

        const statusPermitidos = ['pendente', 'aprovado', 'inativo'];

        if (!statusPermitidos.includes(status)) {
            throw new Error('Status inválido.');
        }

        await this.buscarPorId(id);

        await PontoColeta.alterarStatus(id, status);

        return true;
    }

}

module.exports = PontoColetaService;
