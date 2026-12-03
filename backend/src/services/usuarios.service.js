
const Usuario = require('../models/usuario');

class UsuariosService {

    static async listarTodos() {
        return await Usuario.listarTodos();
    }

    static async buscarPorId(id) {
        const usuario = await Usuario.buscarPorId(id);

        if (!usuario) {
            throw new Error('Usuário não encontrado.');
        }

        return usuario;
    }

    static async cadastrar(dados) {
        const { nome, email, senha, telefone } = dados;

        if (!nome || nome.trim() === '') {
            throw new Error('O nome é obrigatório.');
        }

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error('Informe um email válido.');
        }

        if (!senha || senha.length < 8) {
            throw new Error('A senha deve ter pelo menos 8 caracteres.');
        }

        const bcrypt = require('bcrypt');

        const senha_hash = await bcrypt.hash(senha, 10);

        return await Usuario.cadastrar({
            nome: nome.trim(),
            email: email.trim().toLowerCase(),
            senha_hash,
            telefone: telefone || null,
            tipo: 'usuario'
        });
    }

    static async atualizar(id, dados) {
        await this.buscarPorId(id);

        const { nome, email, telefone, tipo } = dados;

        if (!nome || nome.trim() === '') {
            throw new Error('O nome é obrigatório.');
        }

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error('Informe um email válido.');
        }

        const tiposPermitidos = ['usuario', 'parceiro', 'admin'];

        if (!tipo || !tiposPermitidos.includes(tipo)) {
            throw new Error('Tipo de usuário inválido.');
        }

        await Usuario.atualizar(id, {
            nome: nome.trim(),
            email: email.trim().toLowerCase(),
            telefone: telefone || null,
            tipo
        });

        return true;
    }

    static async desativar(id) {
        await this.buscarPorId(id);

        await Usuario.desativar(id);

        return true;
    }

}

module.exports = UsuariosService;
