
const AuthService = require('../services/auth.service');

class AuthController {

    static async login(req, res) {
        try {
            const { email, senha } = req.body;

            const resultado = await AuthService.login(email, senha);

            return res.status(200).json({
                mensagem: 'Login realizado com sucesso.',
                ...resultado
            });

        } catch (erro) {
            return res.status(401).json({
                mensagem: erro.message
            });
        }
    }

}

module.exports = AuthController;
