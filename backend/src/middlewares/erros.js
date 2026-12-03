
function erros(err, req, res, next) {

    console.error('Erro na aplicação:', err);

    const status = err.status || 500;

    return res.status(status).json({
        mensagem: status === 500
            ? 'Erro interno do servidor.'
            : err.message
    });
}

module.exports = erros;
