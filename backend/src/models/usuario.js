
const db = require('../config/database');

class Usuario {

    static async listarTodos() {
        const [usuarios] = await db.query(
            `SELECT id, nome, email, telefone, tipo, ativo, criado_em
             FROM usuarios
             ORDER BY nome`
        );

        return usuarios;
    }

    static async buscarPorId(id) {
        const [usuarios] = await db.query(
            `SELECT id, nome, email, telefone, tipo, ativo, criado_em
             FROM usuarios
             WHERE id = ?`,
            [id]
        );

        return usuarios[0];
    }
    static async buscarPorEmail(email) {
    const [usuarios] = await db.query(
        'SELECT * FROM usuarios WHERE email = ?',
        [email]
    );

    return usuarios[0];
}

    static async cadastrar(dados) {
        const {
            nome,
            email,
            senha_hash,
            telefone,
            tipo
        } = dados;

        const [resultado] = await db.query(
            `INSERT INTO usuarios (
                nome, email, senha_hash, telefone, tipo
            ) VALUES (?, ?, ?, ?, ?)`,
            [nome, email, senha_hash, telefone, tipo || 'usuario']
        );

        return resultado.insertId;
    }

    static async atualizar(id, dados) {
        const {
            nome,
            email,
            telefone,
            tipo
        } = dados;

        const [resultado] = await db.query(
            `UPDATE usuarios SET
                nome = ?,
                email = ?,
                telefone = ?,
                tipo = ?
             WHERE id = ?`,
            [nome, email, telefone, tipo, id]
        );

        return resultado.affectedRows;
    }

    static async desativar(id) {
        const [resultado] = await db.query(
            'UPDATE usuarios SET ativo = FALSE WHERE id = ?',
            [id]
        );

        return resultado.affectedRows;
    }

}

module.exports = Usuario;
