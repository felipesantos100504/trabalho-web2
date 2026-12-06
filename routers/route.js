const express = require('express');
const controllerUsuario = require('../controllers/controllerUsuario');  // login e CRUD de usuários
const controllerCategoria = require('../controllers/controllerCategoria');
const controllerLocal = require('../controllers/controllerLocal');
const controllerEvento = require('../controllers/controllerEvento');
const controllerInscricao = require('../controllers/controllerInscricao');
const {
    ADMIN, ORGANIZADOR, PARTICIPANTE,  // 1, 2, 3
    verificarPerfil, fixarDono, verificarDonoEvento, verificarAcessoInscricao, filtroInscricoes, impedirAutoExclusao  // middlewares de permissão
} = require('../middlewares/middlewares');

const route = express.Router();  // grupo de rotas do site
module.exports = route;          // usado no app.js: app.use(routes)

// Para criar as tabelas e os dados iniciais, rode: npm run seed

// Atalhos para os grupos de perfis mais usados
const todos = verificarPerfil(ADMIN, ORGANIZADOR, PARTICIPANTE);  // qualquer usuário logado
const soAdmin = verificarPerfil(ADMIN);                           // só administrador

// ==================== HOME / LOGIN ====================
// (o middleware verificarSessao, no app.js, já garante que só usuários logados chegam aqui)
route.get('/', controllerUsuario.getLogin);                   // tela de login
route.post('/login', controllerUsuario.postLogin);            // confere login e senha
route.get('/logout', controllerUsuario.getLogout);            // sai do sistema
route.get('/home', todos, (req, res) => res.render('home'));  // tela inicial

// ==================== USUÁRIO (só administrador) ====================
route.get('/usuarioCreate', soAdmin, controllerUsuario.getCreate);      // mostra o formulário
route.post('/usuarioCreate', soAdmin, controllerUsuario.postCreate);    // salva o novo usuário
route.get('/usuarioList', soAdmin, controllerUsuario.getList);          // lista
route.get('/usuarioUpdate/:id', soAdmin, controllerUsuario.getUpdate);  // formulário de edição
route.post('/usuarioUpdate', soAdmin, controllerUsuario.postUpdate);    // salva a edição
route.get('/usuarioDelete/:id', soAdmin, impedirAutoExclusao, controllerUsuario.getDelete);  // apaga (não deixa apagar a si mesmo)

// ==================== CATEGORIA (todos listam, só admin altera) ====================
route.get('/categoriaCreate', soAdmin, controllerCategoria.getCreate);
route.post('/categoriaCreate', soAdmin, controllerCategoria.postCreate);
route.get('/categoriaList', todos, controllerCategoria.getList);  // todos podem ver
route.get('/categoriaUpdate/:id', soAdmin, controllerCategoria.getUpdate);
route.post('/categoriaUpdate', soAdmin, controllerCategoria.postUpdate);
route.get('/categoriaDelete/:id', soAdmin, controllerCategoria.getDelete);

// ==================== LOCAL (todos listam, só admin altera) ====================
route.get('/localCreate', soAdmin, controllerLocal.getCreate);
route.post('/localCreate', soAdmin, controllerLocal.postCreate);
route.get('/localList', todos, controllerLocal.getList);  // todos podem ver
route.get('/localUpdate/:id', soAdmin, controllerLocal.getUpdate);
route.post('/localUpdate', soAdmin, controllerLocal.postUpdate);
route.get('/localDelete/:id', soAdmin, controllerLocal.getDelete);

// ==================== EVENTO ====================
// Admin e organizador: criam e podem alterar/apagar todos os eventos;
// Organizador: só altera/apaga os eventos que ele organiza (verificarDonoEvento)
// e não consegue colocar outra pessoa como organizadora (fixarDono).
const podeGerirEvento = verificarPerfil(ADMIN, ORGANIZADOR);  // admin ou organizador

route.get('/eventoCreate', podeGerirEvento, controllerEvento.getCreate);  // formulário de novo evento
route.post('/eventoCreate', podeGerirEvento, fixarDono('organizadorId'), controllerEvento.postCreate);  // cria no nome de quem está logado
route.get('/eventoList', todos, controllerEvento.getList);                // todos veem os eventos
route.get('/eventoUpdate/:id', podeGerirEvento, verificarDonoEvento, controllerEvento.getUpdate);  // só o dono (ou admin) abre a edição
route.post('/eventoUpdate', podeGerirEvento, verificarDonoEvento, fixarDono('organizadorId'), controllerEvento.postUpdate);  // dono salva, sem trocar o organizador
route.get('/eventoDelete/:id', podeGerirEvento, verificarDonoEvento, controllerEvento.getDelete);  // só o dono (ou admin) apaga

// ==================== INSCRIÇÃO (tabela do N:N) ====================
// Criar: admin (escolhe o participante) ou o próprio participante (fixarDono).
// Listar: cada perfil vê só o que pode (filtroInscricoes).
// Editar status/presença: admin ou organizador do evento.
// Apagar/cancelar: admin, organizador do evento ou o próprio participante (verificarAcessoInscricao).
route.get('/inscricaoCreate', verificarPerfil(ADMIN, PARTICIPANTE), controllerInscricao.getCreate);  // formulário de inscrição
route.post('/inscricaoCreate', verificarPerfil(ADMIN, PARTICIPANTE), fixarDono('usuarioId'), controllerInscricao.postCreate);  // participante só inscreve a si mesmo
route.get('/inscricaoList', todos, filtroInscricoes, controllerInscricao.getList);  // lista filtrada por perfil
route.get('/inscricaoUpdate/:id', verificarPerfil(ADMIN, ORGANIZADOR), verificarAcessoInscricao, controllerInscricao.getUpdate);  // editar status/presença
route.post('/inscricaoUpdate', verificarPerfil(ADMIN, ORGANIZADOR), verificarAcessoInscricao, controllerInscricao.postUpdate);
route.get('/inscricaoDelete/:id', todos, verificarAcessoInscricao, controllerInscricao.getDelete);  // cancelar (se tiver acesso)

// Qualquer outra rota: 404
route.use((req, res) => res.status(404).render('erro', { mensagem: 'Página não encontrada.' }));  // nenhuma rota acima casou
