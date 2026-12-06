// Rotas da API REST (Entrega 2). Montadas em /api no app.js.
// Princípios REST seguidos:
//  - recursos no plural (/eventos, /inscricoes) e o id na URL (/eventos/:id)
//  - o verbo HTTP diz a ação: GET lê, POST cria, PUT atualiza, DELETE apaga
//  - respostas em JSON com o status code adequado (200, 201, 204, 400, 401, 403, 404, 409, 500)
//  - sem estado no servidor (stateless): cada requisição traz o próprio token
const express = require('express');
const autenticarToken = require('../middlewares/autenticarToken');  // confere o JWT
const {
    ADMIN, ORGANIZADOR, PARTICIPANTE,  // 1, 2, 3
    verificarPerfil, fixarDono, verificarDonoEvento, verificarAcessoInscricao, filtroInscricoes, impedirAutoExclusao
} = require('../middlewares/middlewares');  // os MESMOS middlewares de permissão do site

const authController = require('../controllers/api/authController');  // login da API (gera o token)
const usuarioController = require('../controllers/api/usuarioController');
const categoriaController = require('../controllers/api/categoriaController');
const localController = require('../controllers/api/localController');
const eventoController = require('../controllers/api/eventoController');
const inscricaoController = require('../controllers/api/inscricaoController');

const router = express.Router();  // grupo de rotas da API

const todos = verificarPerfil(ADMIN, ORGANIZADOR, PARTICIPANTE);  // qualquer usuário com token
const soAdmin = verificarPerfil(ADMIN);                           // só administrador
const podeGerirEvento = verificarPerfil(ADMIN, ORGANIZADOR);      // admin ou organizador

// ==================== AUTENTICAÇÃO (pública) ====================
router.post('/auth/login', authController.login);  // única rota sem token: devolve o token

// Daqui para baixo, TODAS as rotas exigem token
router.use(autenticarToken);                // sem token válido: 401
router.get('/auth/me', authController.me);  // dados de quem está logado

// ==================== USUÁRIOS (só administrador) ====================
router.get('/usuarios', soAdmin, usuarioController.getUsuarios);         // lista
router.post('/usuarios', soAdmin, usuarioController.postUsuario);        // cria
router.get('/usuarios/:id', soAdmin, usuarioController.getUsuarioById);  // busca um
router.put('/usuarios/:id', soAdmin, usuarioController.putUsuario);      // atualiza
router.delete('/usuarios/:id', soAdmin, impedirAutoExclusao, usuarioController.deleteUsuario);  // apaga (não a si mesmo)

// ==================== CATEGORIAS (todos leem, só admin altera) ====================
router.get('/categorias', todos, categoriaController.getCategorias);
router.post('/categorias', soAdmin, categoriaController.postCategoria);
router.get('/categorias/:id', todos, categoriaController.getCategoriaById);
router.get('/categorias/:id/eventos', todos, categoriaController.getEventosDaCategoria);  // eventos da categoria (1:N)
router.put('/categorias/:id', soAdmin, categoriaController.putCategoria);
router.delete('/categorias/:id', soAdmin, categoriaController.deleteCategoria);

// ==================== LOCAIS (todos leem, só admin altera) ====================
router.get('/locais', todos, localController.getLocais);
router.post('/locais', soAdmin, localController.postLocal);
router.get('/locais/:id', todos, localController.getLocalById);
router.get('/locais/:id/eventos', todos, localController.getEventosDoLocal);  // eventos do local (1:N)
router.put('/locais/:id', soAdmin, localController.putLocal);
router.delete('/locais/:id', soAdmin, localController.deleteLocal);

// ==================== EVENTOS ====================
router.get('/eventos', todos, eventoController.getEventos);  // todos veem
router.post('/eventos', podeGerirEvento, fixarDono('organizadorId'), eventoController.postEvento);  // cria no nome de quem está logado
router.get('/eventos/:id', todos, eventoController.getEventoById);
router.get('/eventos/:id/inscricoes', podeGerirEvento, verificarDonoEvento, eventoController.getInscricoesDoEvento);  // inscritos do evento (N:N), só o dono
router.put('/eventos/:id', podeGerirEvento, verificarDonoEvento, fixarDono('organizadorId'), eventoController.putEvento);  // só o dono edita
router.delete('/eventos/:id', podeGerirEvento, verificarDonoEvento, eventoController.deleteEvento);  // só o dono apaga

// ==================== INSCRIÇÕES (tabela do N:N) ====================
router.get('/inscricoes', todos, filtroInscricoes, inscricaoController.getInscricoes);  // lista filtrada por perfil
router.post('/inscricoes', verificarPerfil(ADMIN, PARTICIPANTE), fixarDono('usuarioId'), inscricaoController.postInscricao);  // participante só inscreve a si mesmo
router.get('/inscricoes/:id', todos, verificarAcessoInscricao, inscricaoController.getInscricaoById);
router.put('/inscricoes/:id', verificarPerfil(ADMIN, ORGANIZADOR), verificarAcessoInscricao, inscricaoController.putInscricao);  // status/presença
router.delete('/inscricoes/:id', todos, verificarAcessoInscricao, inscricaoController.deleteInscricao);  // cancelar

// Rota da API que não existe: 404 em JSON
router.use((req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));  // nenhuma rota acima casou

module.exports = router;  // usado no app.js: app.use('/api', apiRoutes)
