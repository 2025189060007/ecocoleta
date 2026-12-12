
const db = require('../config/database');

class Material {

    static async listarTodos() {
        const [materiais] = await db.query(
            'SELECT * FROM materiais ORDER BY nome'
        );

        return materiais;
    }

    static async buscarPorId(id) {
        const [materiais] = await db.query(
            'SELECT * FROM materiais WHERE id = ?',
            [id]
        );

        return materiais[0];
    }

     static async buscarAtivosPorIds(ids) {
        if (!ids || ids.length === 0) {
            return [];
        }

        const [materiais] = await db.query(
            'SELECT id, nome, descricao FROM materiais WHERE id IN (?) AND ativo = TRUE',
            [ids]
        );

        return materiais;
    }
    
    static async cadastrar(nome, descricao) {
        const [resultado] = await db.query(
            'INSERT INTO materiais (nome, descricao) VALUES (?, ?)',
            [nome, descricao]
        );

        return resultado.insertId;
    }

    static async atualizar(id, nome, descricao) {
        const [resultado] = await db.query(
            `UPDATE materiais
             SET nome = ?, descricao = ?
             WHERE id = ?`,
            [nome, descricao, id]
        );

        return resultado.affectedRows;
    }

    static async desativar(id) {
        const [resultado] = await db.query(
            'UPDATE materiais SET ativo = FALSE WHERE id = ?',
            [id]
        );

        return resultado.affectedRows;
    }

}

module.exports = Material;
