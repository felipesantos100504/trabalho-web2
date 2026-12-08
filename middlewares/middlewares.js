const db = require('../config/db_sequelize');
const { enviarErro } = require('../helpers/erros');

// Perfis do sistema
const ADMIN = 1, ORGANIZADOR = 2, PARTICIPANTE = 3;
const NOMES_PERFIS = { 1: 'Administrador', 2: 'Organizador', 3: 'Participante' };

// Retorna o usuário logado (sessão no site, token na API)
function usuarioLogado(req) {
    if (req.user) return { id: req.user.id, tipo: req.user.tipo };
    return { id: req.session.usuarioId, tipo: req.session.tipo };
}

// Responde 403 (sem permissão)
function negarAcesso(res, mensagem) {
    return enviarErro(res, 403, mensagem || 'Acesso negado: seu perfil não tem permissão para esta ação.');
}

module.exports = {
    ADMIN, ORGANIZADOR, PARTICIPANTE, NOMES_PERFIS,

    // Registra as requisições no console
    registrarLog(req, res, next) {
        console.log(req.method + ' ' + req.originalUrl + ' ' + new Date().toLocaleString('pt-BR'));
        next();
    },

    // Autenticação do site: exige login
    verificarSessao(req, res, next) {
        if (req.session.usuarioId != undefined) {
            res.locals.login = req.session.login;
            res.locals.nomePerfil = NOMES_PERFIS[req.session.tipo];
            res.locals.isAdmin = req.session.tipo == ADMIN;
            res.locals.isOrganizador = req.session.tipo == ORGANIZADOR;
            res.locals.isParticipante = req.session.tipo == PARTICIPANTE;
            res.locals.podeCriarEvento = req.session.tipo == ADMIN || req.session.tipo == ORGANIZADOR;
            res.locals.podeInscrever = req.session.tipo == ADMIN || req.session.tipo == PARTICIPANTE;
            next();
        }
        else if ((req.url == '/') && (req.method == 'GET')) next();
        else if ((req.url == '/login') && (req.method == 'POST')) next();
        else res.redirect('/');
    },

    // Permite o acesso apenas aos perfis informados
    verificarPerfil(...perfisPermitidos) {
        return (req, res, next) => {
            if (perfisPermitidos.includes(usuarioLogado(req).tipo)) next();
            else negarAcesso(res);
        };
    },

    // Define o usuário logado como dono do registro (exceto para o admin)
    fixarDono(campo) {
        return (req, res, next) => {
            const usuario = usuarioLogado(req);
            if (usuario.tipo != ADMIN) req.body[campo] = usuario.id;
            next();
        };
    },

    // Só o admin ou o organizador do evento podem alterá-lo
    async verificarDonoEvento(req, res, next) {
        try {
            const id = req.params.id || req.body.id;
            const evento = await db.Evento.findByPk(id);
            if (!evento) return enviarErro(res, 404, 'Evento não encontrado.');
            const usuario = usuarioLogado(req);
            if (usuario.tipo == ADMIN) return next();
            if (evento.organizadorId == usuario.id) return next();
            negarAcesso(res, 'Você só pode alterar os eventos que você organiza.');
        } catch (err) {
            console.log(err);
            enviarErro(res, 500, 'Erro ao verificar permissão.');
        }
    },

    // Verifica se o usuário pode acessar a inscrição
    async verificarAcessoInscricao(req, res, next) {
        try {
            const id = req.params.id || req.body.id;
            const inscricao = await db.Inscricao.findByPk(id, { include: { model: db.Evento, as: 'evento' } });
            if (!inscricao) return enviarErro(res, 404, 'Inscrição não encontrada.');

            const usuario = usuarioLogado(req);
            if (usuario.tipo == ADMIN) return next();
            if (usuario.tipo == ORGANIZADOR && inscricao.evento.organizadorId == usuario.id) return next();
            if (usuario.tipo == PARTICIPANTE && inscricao.usuarioId == usuario.id) return next();
            negarAcesso(res, 'Você não tem permissão sobre esta inscrição.');
        } catch (err) {
            console.log(err);
            enviarErro(res, 500, 'Erro ao verificar permissão.');
        }
    },

    // Filtra as inscrições que cada perfil pode ver
    filtroInscricoes(req, res, next) {
        const usuario = usuarioLogado(req);
        if (usuario.tipo == ADMIN) req.filtroInscricoes = {};
        else if (usuario.tipo == ORGANIZADOR) req.filtroInscricoes = { '$evento.organizadorId$': usuario.id };
        else req.filtroInscricoes = { usuarioId: usuario.id };
        next();
    },

    // Impede que o usuário apague a si mesmo
    impedirAutoExclusao(req, res, next) {
        if (req.params.id == usuarioLogado(req).id)
            return negarAcesso(res, 'Você não pode apagar o seu próprio usuário.');
        next();
    }
};
