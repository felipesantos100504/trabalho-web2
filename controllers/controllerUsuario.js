const db = require('../config/db_sequelize');                    // acesso aos models
const bcrypt = require('bcryptjs');                              // gera e confere o hash da senha
const { responderErro } = require('../helpers/erros');           // trata erros do banco
const { NOMES_PERFIS } = require('../middlewares/middlewares');  // { 1: 'Administrador', ... }

// Lista de perfis para os <select> das telas de cadastro e edição
const perfis = Object.entries(NOMES_PERFIS).map(([valor, nome]) => ({ valor: Number(valor), nome }));  // [{ valor: 1, nome: 'Administrador' }, ...]

module.exports = {
    async getLogin(req, res) {
        res.render('usuario/login', { layout: 'noMenu.handlebars' });  // tela de login, sem o menu lateral
    },
    async postLogin(req, res) {
        try {
            const usuario = await db.Usuario.findOne({ where: { login: req.body.login } });  // busca pelo login digitado
            // bcrypt.compare gera o hash da senha digitada e compara com o hash salvo no banco
            if (usuario && await bcrypt.compare(req.body.senha, usuario.senha)) {  // existe e a senha confere?
                req.session.usuarioId = usuario.id;  // GRAVA na sessão (persiste entre requisições)
                req.session.login = usuario.login;
                req.session.tipo = usuario.tipo;  // perfil: usado nas permissões
                res.redirect('/home');            // o verificarSessao preenche o res.locals na próxima requisição
            } else {
                res.render('usuario/login', { layout: 'noMenu.handlebars', erro: 'Login ou senha inválidos.' });  // volta ao login com erro
            }
        } catch (err) {
            responderErro(res, err, 'Erro ao fazer login.');
        }
    },
    async getLogout(req, res) {
        req.session.destroy();  // apaga a sessão no servidor
        res.redirect('/');      // volta para o login
    },
    async getCreate(req, res) {
        res.render('usuario/usuarioCreate', { perfis });  // formulário com o <select> de perfis
    },
    async postCreate(req, res) {
        try {
            const { nome, login, senha, tipo } = req.body;                // dados do formulário
            const hash = await bcrypt.hash(senha, 10);                    // nunca salva a senha em texto puro
            await db.Usuario.create({ nome, login, senha: hash, tipo });  // INSERT no banco
            res.redirect('/usuarioList');                                 // volta para a lista
        } catch (err) {
            responderErro(res, err, 'Erro ao cadastrar o usuário.');  // ex.: login repetido -> 409
        }
    },
    async getList(req, res) {
        try {
            const usuarios = await db.Usuario.findAll({  // SELECT de todos
                attributes: { exclude: ['senha'] },      // não manda o hash da senha para a view
                order: [['nome', 'ASC']]                 // ordem alfabética
            });
            res.render('usuario/usuarioList', {
                usuarios: usuarios.map(u => ({ ...u.toJSON(), nomePerfil: NOMES_PERFIS[u.tipo] }))  // objeto simples + nome do perfil
            });
        } catch (err) {
            responderErro(res, err, 'Erro ao listar os usuários.');
        }
    },
    async getUpdate(req, res) {
        try {
            const usuario = await db.Usuario.findByPk(req.params.id, { attributes: { exclude: ['senha'] } });  // busca pelo id da URL
            if (!usuario) return res.status(404).render('erro', { mensagem: 'Usuário não encontrado.' });  // não existe: 404
            res.render('usuario/usuarioUpdate', { usuario: usuario.toJSON(), perfis });  // formulário preenchido
        } catch (err) {
            responderErro(res, err, 'Erro ao carregar o usuário.');
        }
    },
    async postUpdate(req, res) {
        try {
            const { id, nome, login, senha, tipo } = req.body;  // dados do formulário
            const dados = { nome, login, tipo };
            if (senha) dados.senha = await bcrypt.hash(senha, 10);  // senha em branco: mantém a atual
            await db.Usuario.update(dados, { where: { id } });      // UPDATE ... WHERE id
            res.redirect('/usuarioList');
        } catch (err) {
            responderErro(res, err, 'Erro ao editar o usuário.');
        }
    },
    async getDelete(req, res) {
        try {
            // o middleware impedirAutoExclusao já barrou a tentativa de apagar o próprio usuário
            await db.Usuario.destroy({ where: { id: req.params.id } });  // DELETE ... WHERE id
            res.redirect('/usuarioList');
        } catch (err) {
            responderErro(res, err, 'Erro ao apagar o usuário.');  // ex.: organizador com eventos -> 409
        }
    }
}
