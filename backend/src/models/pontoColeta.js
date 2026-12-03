
const db = require('../config/database');

class PontoColeta {

    static async listarTodos() {
        const [pontos] = await db.query(
            'SELECT * FROM pontos_coleta ORDER BY nome'
        );

        return pontos;
    }
     
    
    static async listarAprovados() {
        const [pontos] = await db.query(
            `SELECT * FROM pontos_coleta
             WHERE status = 'aprovado'
             ORDER BY nome`
        );

        return pontos;
    }


    static async buscarPorId(id) {
        const [pontos] = await db.query(
            'SELECT * FROM pontos_coleta WHERE id = ?',
            [id]
        );

        return pontos[0];
    }

    static async cadastrar(dados) {
        const {
            nome,
            descricao,
            responsavel_id,
            cep,
            logradouro,
            numero,
            complemento,
            bairro,
            cidade,
            estado,
            latitude,
            longitude,
            telefone,
            email,
            horario_abertura,
            horario_fechamento,
            dias_funcionamento
        } = dados;

        const [resultado] = await db.query(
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

        return resultado.insertId;
    }

    static async atualizar(id, dados) {
        const {
            nome,
            descricao,
            cep,
            logradouro,
            numero,
            complemento,
            bairro,
            cidade,
            estado,
            latitude,
            longitude,
            telefone,
            email,
            horario_abertura,
            horario_fechamento,
            dias_funcionamento
        } = dados;

        const [resultado] = await db.query(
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

        return resultado.affectedRows;
    }

    static async alterarStatus(id, status) {
        const [resultado] = await db.query(
            'UPDATE pontos_coleta SET status = ? WHERE id = ?',
            [status, id]
        );

        return resultado.affectedRows;
    }

}

module.exports = PontoColeta;
