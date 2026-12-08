// Respostas de erro: JSON na API, tela de erro no site
function ehApi(res) {
    return res.req.originalUrl.startsWith('/api');
}

// Envia um erro com um status HTTP e uma mensagem
function enviarErro(res, status, mensagem) {
    if (ehApi(res)) return res.status(status).json({ error: mensagem });
    return res.status(status).render('erro', { mensagem });
}

// Converte os erros do Sequelize em status HTTP
function responderErro(res, err, mensagemPadrao) {
    console.log(err);

    if (err.name === 'SequelizeForeignKeyConstraintError')
        return enviarErro(res, 409, 'Não é possível concluir: este registro está ligado a outros registros (ex.: eventos).');

    if (err.name === 'SequelizeUniqueConstraintError')
        return enviarErro(res, 409, 'Já existe um registro com esses dados.');

    if (err.name === 'SequelizeValidationError')
        return enviarErro(res, 400, 'Dados inválidos: ' + err.errors.map(e => e.message).join(', '));

    if (err.name === 'SequelizeDatabaseError')
        return enviarErro(res, 400, 'Dados inválidos.');

    return enviarErro(res, 500, mensagemPadrao);
}

module.exports = { enviarErro, responderErro };
