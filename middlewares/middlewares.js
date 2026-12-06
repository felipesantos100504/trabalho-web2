const db = require('../config/db_sequelize');        // acesso aos models (para buscar evento/inscrição)
const { enviarErro } = require('../helpers/erros');  // responde erro em JSON (API) ou tela (site)

// Perfis do sistema (campo "tipo" do usuário)
const ADMIN = 1, ORGANIZADOR = 2, PARTICIPANTE = 3;  // nomes no lugar dos números
const NOMES_PERFIS = { 1: 'Administrador', 2: 'Organizador', 3: 'Participante' };  // para mostrar na tela

// Quem está fazendo a requisição?
//  - no site, os dados vêm da SESSÃO (gravada no login)
//  - na API, vêm do TOKEN JWT (o middleware autenticarToken coloca em req.user)
// Assim os mesmos middlewares de permissão servem para o site e para a API.
function usuarioLogado(req) {
    if (req.user) return { id: req.user.id, tipo: req.user.tipo };  // API: veio do token
    return { id: req.session.usuarioId, tipo: req.session.tipo };   // site: veio da sessão
}

// Responde 403 (autenticado, mas sem permissão)
function negarAcesso(res, mensagem) {
    return enviarErro(res, 403, mensagem || 'Acesso negado: seu perfil não tem permissão para esta ação.');  // usa a mensagem padrão se não vier uma
}

module.exports = {
    ADMIN, ORGANIZADOR, PARTICIPANTE, NOMES_PERFIS,  // exporta as constantes para as rotas

    // Registra no console todas as requisições
    registrarLog(req, res, next) {
        console.log(req.method + ' ' + req.originalUrl + ' ' + new Date().toLocaleString('pt-BR'));  // ex.: GET /eventoList 05/12/2026 20:00
        next();  // segue para o próximo middleware
    },

    // AUTENTICAÇÃO DO SITE: só deixa passar quem está logado (exceto a tela e o envio do login)
    verificarSessao(req, res, next) {
        if (req.session.usuarioId != undefined) {  // já logou?
            // res.locals = variáveis disponíveis em TODAS as views desta requisição
            res.locals.login = req.session.login;                    // login exibido no menu
            res.locals.nomePerfil = NOMES_PERFIS[req.session.tipo];  // "Administrador", "Organizador"...
            res.locals.isAdmin = req.session.tipo == ADMIN;          // true/false: o menu mostra "Usuários"
            res.locals.isOrganizador = req.session.tipo == ORGANIZADOR;
            res.locals.isParticipante = req.session.tipo == PARTICIPANTE;
            res.locals.podeCriarEvento = req.session.tipo == ADMIN || req.session.tipo == ORGANIZADOR;  // mostra o botão "Novo evento"
            res.locals.podeInscrever = req.session.tipo == ADMIN || req.session.tipo == PARTICIPANTE;  // mostra o botão "Inscrever-se"
            next();  // logado: segue
        }
        else if ((req.url == '/') && (req.method == 'GET')) next();  // tela de login: liberada
        else if ((req.url == '/login') && (req.method == 'POST')) next();  // envio do login: liberado
        else res.redirect('/');                                      // o resto: manda pro login
    },

    // AUTORIZAÇÃO POR PERFIL: recebe os perfis permitidos e devolve um middleware.
    // Uso na rota: verificarPerfil(ADMIN, ORGANIZADOR)
    verificarPerfil(...perfisPermitidos) {  // ...junta os perfis num array: [1, 2]
        return (req, res, next) => {        // devolve o middleware que a rota vai usar
            if (perfisPermitidos.includes(usuarioLogado(req).tipo)) next();  // perfil está na lista: passa
            else negarAcesso(res);          // senão: 403
        };
    },

    // AUTORIZAÇÃO POR DONO: quem não é admin não escolhe o "dono" do registro, ele é sempre o usuário logado.
    // Ex.: fixarDono('organizadorId') -> o organizador só cria/edita eventos no próprio nome.
    //      fixarDono('usuarioId')     -> o participante só se inscreve em nome próprio.
    fixarDono(campo) {                                                // campo = nome do campo "dono" no formulário
        return (req, res, next) => {                                  // devolve o middleware que a rota vai usar
            const usuario = usuarioLogado(req);                       // quem está logado
            if (usuario.tipo != ADMIN) req.body[campo] = usuario.id;  // não é admin: sobrescreve o dono com o id dele
            next();                                                   // segue para o controller
        };
    },

    // AUTORIZAÇÃO SOBRE UM EVENTO: admin mexe em qualquer evento; organizador só nos que ele organiza.
    async verificarDonoEvento(req, res, next) {
        try {
            const id = req.params.id || req.body.id;                // /eventos/:id (API e site) ou id no formulário (site)
            const evento = await db.Evento.findByPk(id);            // busca o evento no banco
            if (!evento) return enviarErro(res, 404, 'Evento não encontrado.');  // não existe: 404
            const usuario = usuarioLogado(req);                     // quem está logado
            if (usuario.tipo == ADMIN) return next();               // admin: passa sempre
            if (evento.organizadorId == usuario.id) return next();  // é o dono: passa
            negarAcesso(res, 'Você só pode alterar os eventos que você organiza.');  // não é dono: 403
        } catch (err) {
            console.log(err);                                      // erro inesperado: mostra no terminal
            enviarErro(res, 500, 'Erro ao verificar permissão.');  // e responde 500
        }
    },

    // AUTORIZAÇÃO SOBRE UMA INSCRIÇÃO:
    //   admin -> qualquer inscrição
    //   organizador -> inscrições dos eventos que ele organiza
    //   participante -> só as próprias inscrições
    async verificarAcessoInscricao(req, res, next) {
        try {
            const id = req.params.id || req.body.id;  // id da URL ou do formulário
            const inscricao = await db.Inscricao.findByPk(id, { include: { model: db.Evento, as: 'evento' } });  // busca a inscrição já com o evento (JOIN)
            if (!inscricao) return enviarErro(res, 404, 'Inscrição não encontrada.');  // não existe: 404

            const usuario = usuarioLogado(req);        // quem está logado
            if (usuario.tipo == ADMIN) return next();  // admin: passa sempre
            if (usuario.tipo == ORGANIZADOR && inscricao.evento.organizadorId == usuario.id) return next();  // organizador do evento: passa
            if (usuario.tipo == PARTICIPANTE && inscricao.usuarioId == usuario.id) return next();  // dono da inscrição: passa
            negarAcesso(res, 'Você não tem permissão sobre esta inscrição.');  // resto: 403
        } catch (err) {
            console.log(err);                                      // erro inesperado: mostra no terminal
            enviarErro(res, 500, 'Erro ao verificar permissão.');  // e responde 500
        }
    },

    // FILTRO DA LISTAGEM DE INSCRIÇÕES: cada perfil só enxerga o que pode.
    // O middleware monta o filtro (req.filtroInscricoes) e o controller apenas o aplica.
    filtroInscricoes(req, res, next) {
        const usuario = usuarioLogado(req);                     // quem está logado
        if (usuario.tipo == ADMIN) req.filtroInscricoes = {};   // admin: sem filtro, vê tudo
        else if (usuario.tipo == ORGANIZADOR) req.filtroInscricoes = { '$evento.organizadorId$': usuario.id };  // organizador: só dos eventos dele
        else req.filtroInscricoes = { usuarioId: usuario.id };  // participante: só as dele
        next();                                                 // segue para o controller, que usa o filtro no where
    },

    // AUTORIZAÇÃO SOBRE UM USUÁRIO: ninguém apaga o próprio usuário
    // (assim o sistema nunca fica sem o administrador que está logado).
    impedirAutoExclusao(req, res, next) {
        if (req.params.id == usuarioLogado(req).id)  // id da URL é o meu?
            return negarAcesso(res, 'Você não pode apagar o seu próprio usuário.');  // sim: 403
        next();                                      // não: pode apagar
    }
};
