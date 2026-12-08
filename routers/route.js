const express = require('express');
const controllerUsuario = require('../controllers/controllerUsuario');
const controllerCategoria = require('../controllers/controllerCategoria');
const controllerLocal = require('../controllers/controllerLocal');
const controllerEvento = require('../controllers/controllerEvento');
const controllerInscricao = require('../controllers/controllerInscricao');
const {
    ADMIN, ORGANIZADOR, PARTICIPANTE,
    verificarPerfil, fixarDono, verificarDonoEvento, verificarAcessoInscricao, filtroInscricoes, impedirAutoExclusao
} = require('../middlewares/middlewares');

const route = express.Router();
module.exports = route;

const todos = verificarPerfil(ADMIN, ORGANIZADOR, PARTICIPANTE);
const soAdmin = verificarPerfil(ADMIN);

// Login
route.get('/', controllerUsuario.getLogin);
route.post('/login', controllerUsuario.postLogin);
route.get('/logout', controllerUsuario.getLogout);
route.get('/home', todos, (req, res) => res.render('home'));

// Usuários
route.get('/usuarioCreate', soAdmin, controllerUsuario.getCreate);
route.post('/usuarioCreate', soAdmin, controllerUsuario.postCreate);
route.get('/usuarioList', soAdmin, controllerUsuario.getList);
route.get('/usuarioUpdate/:id', soAdmin, controllerUsuario.getUpdate);
route.post('/usuarioUpdate', soAdmin, controllerUsuario.postUpdate);
route.get('/usuarioDelete/:id', soAdmin, impedirAutoExclusao, controllerUsuario.getDelete);

// Categorias
route.get('/categoriaCreate', soAdmin, controllerCategoria.getCreate);
route.post('/categoriaCreate', soAdmin, controllerCategoria.postCreate);
route.get('/categoriaList', todos, controllerCategoria.getList);
route.get('/categoriaUpdate/:id', soAdmin, controllerCategoria.getUpdate);
route.post('/categoriaUpdate', soAdmin, controllerCategoria.postUpdate);
route.get('/categoriaDelete/:id', soAdmin, controllerCategoria.getDelete);

// Locais
route.get('/localCreate', soAdmin, controllerLocal.getCreate);
route.post('/localCreate', soAdmin, controllerLocal.postCreate);
route.get('/localList', todos, controllerLocal.getList);
route.get('/localUpdate/:id', soAdmin, controllerLocal.getUpdate);
route.post('/localUpdate', soAdmin, controllerLocal.postUpdate);
route.get('/localDelete/:id', soAdmin, controllerLocal.getDelete);

// Eventos
const podeGerirEvento = verificarPerfil(ADMIN, ORGANIZADOR);

route.get('/eventoCreate', podeGerirEvento, controllerEvento.getCreate);
route.post('/eventoCreate', podeGerirEvento, fixarDono('organizadorId'), controllerEvento.postCreate);
route.get('/eventoList', todos, controllerEvento.getList);
route.get('/eventoUpdate/:id', podeGerirEvento, verificarDonoEvento, controllerEvento.getUpdate);
route.post('/eventoUpdate', podeGerirEvento, verificarDonoEvento, fixarDono('organizadorId'), controllerEvento.postUpdate);
route.get('/eventoDelete/:id', podeGerirEvento, verificarDonoEvento, controllerEvento.getDelete);

// Inscrições
route.get('/inscricaoCreate', verificarPerfil(ADMIN, PARTICIPANTE), controllerInscricao.getCreate);
route.post('/inscricaoCreate', verificarPerfil(ADMIN, PARTICIPANTE), fixarDono('usuarioId'), controllerInscricao.postCreate);
route.get('/inscricaoList', todos, filtroInscricoes, controllerInscricao.getList);
route.get('/inscricaoUpdate/:id', verificarPerfil(ADMIN, ORGANIZADOR), verificarAcessoInscricao, controllerInscricao.getUpdate);
route.post('/inscricaoUpdate', verificarPerfil(ADMIN, ORGANIZADOR), verificarAcessoInscricao, controllerInscricao.postUpdate);
route.get('/inscricaoDelete/:id', todos, verificarAcessoInscricao, controllerInscricao.getDelete);

// Rota não encontrada
route.use((req, res) => res.status(404).render('erro', { mensagem: 'Página não encontrada.' }));
