// Rotas da API REST
const express = require('express');
const autenticarToken = require('../middlewares/autenticarToken');
const {
    ADMIN, ORGANIZADOR, PARTICIPANTE,
    verificarPerfil, fixarDono, verificarDonoEvento, verificarAcessoInscricao, filtroInscricoes, impedirAutoExclusao
} = require('../middlewares/middlewares');

const authController = require('../controllers/api/authController');
const usuarioController = require('../controllers/api/usuarioController');
const categoriaController = require('../controllers/api/categoriaController');
const localController = require('../controllers/api/localController');
const eventoController = require('../controllers/api/eventoController');
const inscricaoController = require('../controllers/api/inscricaoController');

const router = express.Router();

const todos = verificarPerfil(ADMIN, ORGANIZADOR, PARTICIPANTE);
const soAdmin = verificarPerfil(ADMIN);
const podeGerirEvento = verificarPerfil(ADMIN, ORGANIZADOR);

// Autenticação
router.post('/auth/login', authController.login);

// A partir daqui, todas as rotas exigem token
router.use(autenticarToken);
router.get('/auth/me', authController.me);

// Usuários
router.get('/usuarios', soAdmin, usuarioController.getUsuarios);
router.post('/usuarios', soAdmin, usuarioController.postUsuario);
router.get('/usuarios/:id', soAdmin, usuarioController.getUsuarioById);
router.put('/usuarios/:id', soAdmin, usuarioController.putUsuario);
router.delete('/usuarios/:id', soAdmin, impedirAutoExclusao, usuarioController.deleteUsuario);

// Categorias
router.get('/categorias', todos, categoriaController.getCategorias);
router.post('/categorias', soAdmin, categoriaController.postCategoria);
router.get('/categorias/:id', todos, categoriaController.getCategoriaById);
router.get('/categorias/:id/eventos', todos, categoriaController.getEventosDaCategoria);
router.put('/categorias/:id', soAdmin, categoriaController.putCategoria);
router.delete('/categorias/:id', soAdmin, categoriaController.deleteCategoria);

// Locais
router.get('/locais', todos, localController.getLocais);
router.post('/locais', soAdmin, localController.postLocal);
router.get('/locais/:id', todos, localController.getLocalById);
router.get('/locais/:id/eventos', todos, localController.getEventosDoLocal);
router.put('/locais/:id', soAdmin, localController.putLocal);
router.delete('/locais/:id', soAdmin, localController.deleteLocal);

// Eventos
router.get('/eventos', todos, eventoController.getEventos);
router.post('/eventos', podeGerirEvento, fixarDono('organizadorId'), eventoController.postEvento);
router.get('/eventos/:id', todos, eventoController.getEventoById);
router.get('/eventos/:id/inscricoes', podeGerirEvento, verificarDonoEvento, eventoController.getInscricoesDoEvento);
router.put('/eventos/:id', podeGerirEvento, verificarDonoEvento, fixarDono('organizadorId'), eventoController.putEvento);
router.delete('/eventos/:id', podeGerirEvento, verificarDonoEvento, eventoController.deleteEvento);

// Inscrições
router.get('/inscricoes', todos, filtroInscricoes, inscricaoController.getInscricoes);
router.post('/inscricoes', verificarPerfil(ADMIN, PARTICIPANTE), fixarDono('usuarioId'), inscricaoController.postInscricao);
router.get('/inscricoes/:id', todos, verificarAcessoInscricao, inscricaoController.getInscricaoById);
router.put('/inscricoes/:id', verificarPerfil(ADMIN, ORGANIZADOR), verificarAcessoInscricao, inscricaoController.putInscricao);
router.delete('/inscricoes/:id', todos, verificarAcessoInscricao, inscricaoController.deleteInscricao);

// Rota não encontrada
router.use((req, res) => res.status(404).json({ error: 'Rota não encontrada.' }));

module.exports = router;
