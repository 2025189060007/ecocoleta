
const PontoColeta = require('../models/pontoColeta');
const Material = require('../models/material');

class PontoColetaService {

    static normalizarFiltrosListagem(filtros = {}) {
        const { material_id, materiais, modo_materiais } = filtros;
        const valoresBrutos = [];

        if (material_id !== undefined && material_id !== '') {
            valoresBrutos.push(material_id);
        }

        if (materiais !== undefined && materiais !== '') {
            if (Array.isArray(materiais)) {
                for (const item of materiais) {
                    if (typeof item === 'string') {
                        valoresBrutos.push(...item.split(','));
                    } else {
                        valoresBrutos.push(item);
                    }
                }
            } else if (typeof materiais === 'string') {
                valoresBrutos.push(...materiais.split(','));
            } else {
                valoresBrutos.push(materiais);
            }
        }

        const idsUnicos = new Set();

        for (const valor of valoresBrutos) {
            const texto = String(valor).trim();

            if (!texto) {
                continue;
            }

            const id = Number(texto);

            if (!Number.isInteger(id) || id <= 0) {
                throw new Error('Filtro de materiais inválido.');
            }

            idsUnicos.add(id);
        }

        const modoMateriais = modo_materiais
            ? String(modo_materiais).trim().toLowerCase()
            : 'qualquer';

        if (!['qualquer', 'todos'].includes(modoMateriais)) {
            throw new Error(
                'Modo de filtragem de materiais inválido. Use "qualquer" ou "todos".'
            );
        }

        return {
            materialIds: Array.from(idsUnicos),
            modoMateriais
        };
    }

    static async normalizarEValidarMateriais(materiais) {
        if (!Array.isArray(materiais) || materiais.length === 0) {
            throw new Error(
                'Informe ao menos um material aceito pelo ponto de coleta.'
            );
        }

        const mapaMateriais = new Map();

        for (const item of materiais) {
            let materialIdBruto;
            let observacaoBruta = null;

            if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
                materialIdBruto = item.material_id !== undefined
                    ? item.material_id
                    : item.id;
                observacaoBruta = item.observacao;
            } else {
                materialIdBruto = item;
            }

            if (
                materialIdBruto === undefined ||
                materialIdBruto === null ||
                String(materialIdBruto).trim() === ''
            ) {
                throw new Error(
                    'Informe materiais válidos para o ponto de coleta.'
                );
            }

            const materialId = Number(materialIdBruto);

            if (!Number.isInteger(materialId) || materialId <= 0) {
                throw new Error(
                    'Informe materiais válidos para o ponto de coleta.'
                );
            }

            let observacao = null;

            if (observacaoBruta !== undefined && observacaoBruta !== null) {
                if (typeof observacaoBruta !== 'string') {
                    throw new Error(
                        'A observação do material deve ser um texto válido.'
                    );
                }

                const observacaoLimpa = observacaoBruta.trim();

                if (observacaoLimpa.length > 255) {
                    throw new Error(
                        'A observação do material deve ter no máximo 255 caracteres.'
                    );
                }

                observacao = observacaoLimpa || null;
            }

            const existente = mapaMateriais.get(materialId);

            mapaMateriais.set(materialId, {
                material_id: materialId,
                observacao: observacao || (existente ? existente.observacao : null)
            });
        }

        const ids = Array.from(mapaMateriais.keys());
        const materiaisAtivos = await Material.buscarAtivosPorIds(ids);

        if (materiaisAtivos.length !== ids.length) {
            throw new Error(
                'Um ou mais materiais informados não existem ou estão inativos.'
            );
        }

        return Array.from(mapaMateriais.values());
    }

    static async listarTodos(filtros = {}) {
        const filtrosNormalizados = this.normalizarFiltrosListagem(filtros);

        return await PontoColeta.listarTodos(filtrosNormalizados);
    }

    static async listarAprovados(filtros = {}) {
        const filtrosNormalizados = this.normalizarFiltrosListagem(filtros);

        return await PontoColeta.listarAprovados(filtrosNormalizados);
    }

    static async buscarPorId(id, usuario = null) {
        const ponto = await PontoColeta.buscarPorId(id);

        if (!ponto) {
            throw new Error('Ponto de coleta não encontrado.');
        }

        if (ponto.status !== 'aprovado') {
            const ehAdmin = usuario && usuario.tipo === 'admin';
            const ehResponsavel = usuario &&
                usuario.tipo === 'parceiro' &&
                ponto.responsavel_id === usuario.id;

            if (!ehAdmin && !ehResponsavel) {
                throw new Error('Ponto de coleta não encontrado.');
            }
        }

        return ponto;
    }

    static async cadastrar(dados, usuario) {
        const {
            nome,
            logradouro,
            bairro,
            cidade,
            estado,
            materiais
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

        const materiaisValidados = await this.normalizarEValidarMateriais(materiais);

        const dadosPonto = {
            ...dados,
            nome: nome.trim(),
            logradouro: logradouro.trim(),
            bairro: bairro.trim(),
            cidade: cidade.trim(),
            estado: estado.toUpperCase(),
            // O responsável é definido pelo usuário autenticado.
            responsavel_id: usuario.id,
            materiais: materiaisValidados
        };

        return await PontoColeta.cadastrar(dadosPonto);
    }

    static async atualizar(id, dados, usuario) {
        const ponto = await this.buscarPorId(id, usuario);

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
            if (!dados[campo] || String(dados[campo]).trim() === '') {
                throw new Error(`O campo ${campo} é obrigatório.`);
            }
        }

        if (!/^[A-Z]{2}$/i.test(dados.estado)) {
            throw new Error('Informe uma sigla de estado válida.');
        }

        const materiaisValidados = await this.normalizarEValidarMateriais(
            dados.materiais
        );

        const dadosAtualizados = {
            ...dados,
            nome: dados.nome.trim(),
            logradouro: dados.logradouro.trim(),
            bairro: dados.bairro.trim(),
            cidade: dados.cidade.trim(),
            estado: dados.estado.toUpperCase(),
            materiais: materiaisValidados
        };

        await PontoColeta.atualizar(id, dadosAtualizados);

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

        await this.buscarPorId(id, usuario);

        await PontoColeta.alterarStatus(id, status);

        return true;
    }

}

module.exports = PontoColetaService;
