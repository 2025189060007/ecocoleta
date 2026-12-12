
const db = require('../config/database');

class PontoColeta {

    static async listarTodos(filtros = {}) {
        return await this.listarComFiltros({
            ...filtros,
            apenasAprovados: false
        });
    }

    static async listarAprovados(filtros = {}) {
        return await this.listarComFiltros({
            ...filtros,
            apenasAprovados: true
        });
    }

     static async buscarPorId(id) {
        const [pontos] = await db.query(
            'SELECT * FROM pontos_coleta WHERE id = ?',
            [id]
        );

        const ponto = pontos[0];

        if (!ponto) {
            return null;
        }

        const [pontoComMateriais] = await this.anexarMateriais([ponto]);

        return pontoComMateriais;
    }

     static async cadastrar(dados) {
        const {
            nome,
            descricao = null,
            responsavel_id = null,
            cep = null,
            logradouro,
            numero = null,
            complemento = null,
            bairro,
            cidade,
            estado,
            latitude = null,
            longitude = null,
            telefone = null,
            email = null,
            horario_abertura = null,
            horario_fechamento = null,
            dias_funcionamento = null,
            materiais = []
        } = dados;

        const conexao = await db.getConnection();

        try {
            await conexao.beginTransaction();

            const [resultado] = await conexao.query(
                `INSERT INTO pontos_coleta (
                    nome, descricao, responsavel_id, cep, logradouro,
                    numero, complemento, bairro, cidade, estado,
                    latitude, longitude, telefone, email,
                    horario_abertura, horario_fechamento, dias_funcionamento
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    nome, descricao, responsavel_id, cep, logradouro,
                    numero, complemento, bairro, cidade, estado,
                    latitude, longitude, telefone, email,
                    horario_abertura, horario_fechamento, dias_funcionamento
                ]
            );

            const pontoId = resultado.insertId;

            if (materiais.length > 0) {
                const valoresMateriais = materiais.map((material) => [
                    pontoId,
                    material.material_id,
                    material.observacao || null
                ]);

                await conexao.query(
                    `INSERT INTO ponto_materiais (ponto_id, material_id, observacao)
                     VALUES ?`,
                    [valoresMateriais]
                );
            }

            await conexao.commit();

            return pontoId;

        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }
    }

    static async atualizar(id, dados) {
        const {
            nome,
            descricao = null,
            cep = null,
            logradouro,
            numero = null,
            complemento = null,
            bairro,
            cidade,
            estado,
            latitude = null,
            longitude = null,
            telefone = null,
            email = null,
            horario_abertura = null,
            horario_fechamento = null,
            dias_funcionamento = null,
            materiais = []
        } = dados;

        const conexao = await db.getConnection();

        try {
            await conexao.beginTransaction();

            const [resultado] = await conexao.query(
                `UPDATE pontos_coleta SET
                    nome = ?, descricao = ?, cep = ?, logradouro = ?,
                    numero = ?, complemento = ?, bairro = ?, cidade = ?,
                    estado = ?, latitude = ?, longitude = ?, telefone = ?,
                    email = ?, horario_abertura = ?, horario_fechamento = ?,
                    dias_funcionamento = ?
                 WHERE id = ?`,
                [
                    nome, descricao, cep, logradouro,
                    numero, complemento, bairro, cidade,
                    estado, latitude, longitude, telefone,
                    email, horario_abertura, horario_fechamento,
                    dias_funcionamento, id
                ]
            );

            await conexao.query(
                'DELETE FROM ponto_materiais WHERE ponto_id = ?',
                [id]
            );

            if (materiais.length > 0) {
                const valoresMateriais = materiais.map((material) => [
                    id,
                    material.material_id,
                    material.observacao || null
                ]);

                await conexao.query(
                    `INSERT INTO ponto_materiais (ponto_id, material_id, observacao)
                     VALUES ?`,
                    [valoresMateriais]
                );
            }

            await conexao.commit();

            return resultado.affectedRows;

        } catch (erro) {
            await conexao.rollback();
            throw erro;
        } finally {
            conexao.release();
        }
    }

    static async alterarStatus(id, status) {
        const [resultado] = await db.query(
            'UPDATE pontos_coleta SET status = ? WHERE id = ?',
            [status, id]
        );

        return resultado.affectedRows;
    }

    static async buscarMateriaisPorPontos(pontoIds) {
        const materiaisPorPonto = new Map();

        if (!pontoIds || pontoIds.length === 0) {
            return materiaisPorPonto;
        }

        const [registros] = await db.query(
            `SELECT
                pm.ponto_id,
                m.id,
                m.nome,
                m.descricao,
                pm.observacao
             FROM ponto_materiais pm
             INNER JOIN materiais m ON m.id = pm.material_id
             WHERE pm.ponto_id IN (?) AND m.ativo = TRUE
             ORDER BY m.nome`,
            [pontoIds]
        );

        for (const registro of registros) {
            if (!materiaisPorPonto.has(registro.ponto_id)) {
                materiaisPorPonto.set(registro.ponto_id, []);
            }

            materiaisPorPonto.get(registro.ponto_id).push({
                id: registro.id,
                nome: registro.nome,
                descricao: registro.descricao,
                observacao: registro.observacao
            });
        }

        return materiaisPorPonto;
    }

    static async anexarMateriais(pontos) {
        if (!pontos || pontos.length === 0) {
            return pontos;
        }

        const pontoIds = pontos.map((ponto) => ponto.id);
        const materiaisPorPonto = await this.buscarMateriaisPorPontos(pontoIds);

        return pontos.map((ponto) => ({
            ...ponto,
            materiais: materiaisPorPonto.get(ponto.id) || []
        }));
    }

    static async listarComFiltros({
        apenasAprovados = false,
        materialIds = [],
        modoMateriais = 'qualquer'
    } = {}) {
        const condicoes = [];
        const parametros = [];

        if (apenasAprovados) {
            condicoes.push("p.status = 'aprovado'");
        }

        if (materialIds.length > 0) {
            if (modoMateriais === 'todos') {
                condicoes.push(
                    `p.id IN (
                        SELECT pm.ponto_id
                        FROM ponto_materiais pm
                        INNER JOIN materiais m ON m.id = pm.material_id
                        WHERE pm.material_id IN (?) AND m.ativo = TRUE
                        GROUP BY pm.ponto_id
                        HAVING COUNT(DISTINCT pm.material_id) = ?
                    )`
                );
                parametros.push(materialIds, materialIds.length);
            } else {
                condicoes.push(
                    `EXISTS (
                        SELECT 1
                        FROM ponto_materiais pm
                        INNER JOIN materiais m ON m.id = pm.material_id
                        WHERE pm.ponto_id = p.id
                          AND pm.material_id IN (?)
                          AND m.ativo = TRUE
                    )`
                );
                parametros.push(materialIds);
            }
        }

        const whereClause = condicoes.length > 0
            ? `WHERE ${condicoes.join(' AND ')}`
            : '';

        const [pontos] = await db.query(
            `SELECT p.*
             FROM pontos_coleta p
             ${whereClause}
             ORDER BY p.nome`,
            parametros
        );

        return await this.anexarMateriais(pontos);
    }


}

module.exports = PontoColeta;
