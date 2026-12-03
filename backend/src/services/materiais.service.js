
const Material = require('../models/material');

class MateriaisService {

    static async listarTodos() {
        return await Material.listarTodos();
    }

    static async buscarPorId(id) {
        const material = await Material.buscarPorId(id);

        if (!material) {
            throw new Error('Material não encontrado.');
        }

        return material;
    }

    static async cadastrar(nome, descricao) {
        if (!nome || nome.trim() === '') {
            throw new Error('O nome do material é obrigatório.');
        }

        const id = await Material.cadastrar(
            nome.trim(),
            descricao || null
        );

        return id;
    }

    static async atualizar(id, nome, descricao) {
        if (!nome || nome.trim() === '') {
            throw new Error('O nome do material é obrigatório.');
        }

        const resultado = await Material.atualizar(
            id,
            nome.trim(),
            descricao || null
        );

        if (resultado === 0) {
            throw new Error('Material não encontrado.');
        }

        return true;
    }

    static async desativar(id) {
        const resultado = await Material.desativar(id);

        if (resultado === 0) {
            throw new Error('Material não encontrado.');
        }

        return true;
    }

}

module.exports = MateriaisService;
