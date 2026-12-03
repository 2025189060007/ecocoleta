
const Usuario = require('../models/usuario');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

class AuthService {

    static async login(email, senha) {

        if (!email || !senha) {
            throw new Error('Email e senha são obrigatórios.');
        }

        const usuario = await Usuario.buscarPorEmail(
            email.trim().toLowerCase()
        );

        if (!usuario || !usuario.ativo) {
            throw new Error('Email ou senha incorretos.');
        }

        const senhaValida = await bcrypt.compare(
            senha,
            usuario.senha_hash
        );

        if (!senhaValida) {
            throw new Error('Email ou senha incorretos.');
        }

        const token = jwt.sign(
            {
                id: usuario.id,
                tipo: usuario.tipo
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '8h'
            }
        );

        return {
            usuario: {
                id: usuario.id,
                nome: usuario.nome,
                email: usuario.email,
                tipo: usuario.tipo
            },
            token
        };
    }

}

module.exports = AuthService;
