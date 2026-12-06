const db = require('../config/db_sequelize');           // acesso aos models
const { responderErro } = require('../helpers/erros');  // trata erros do banco

module.exports = {
    async getCreate(req, res) {
        res.render('local/localCreate');  // mostra o formulário
    },
    async postCreate(req, res) {
        try {
            const { nome, capacidade } = req.body;        // dados do formulário
            await db.Local.create({ nome, capacidade });  // INSERT no banco
            res.redirect('/localList');                   // volta para a lista
        } catch (err) {
            responderErro(res, err, 'Erro ao cadastrar o local.');  // ex.: capacidade 0 -> 400
        }
    },
    async getList(req, res) {
        try {
            const locais = await db.Local.findAll({ order: [['nome', 'ASC']] });  // SELECT em ordem alfabética
            res.render('local/localList', { locais: locais.map(l => l.toJSON()) });  // toJSON: objeto simples para a view
        } catch (err) {
            responderErro(res, err, 'Erro ao listar os locais.');
        }
    },
    async getUpdate(req, res) {
        try {
            const local = await db.Local.findByPk(req.params.id);        // busca pelo id da URL
            if (!local) return res.status(404).render('erro', { mensagem: 'Local não encontrado.' });  // não existe: 404
            res.render('local/localUpdate', { local: local.toJSON() });  // formulário preenchido
        } catch (err) {
            responderErro(res, err, 'Erro ao carregar o local.');
        }
    },
    async postUpdate(req, res) {
        try {
            const { id, nome, capacidade } = req.body;  // id vem do campo hidden
            await db.Local.update({ nome, capacidade }, { where: { id } });  // UPDATE ... WHERE id
            res.redirect('/localList');
        } catch (err) {
            responderErro(res, err, 'Erro ao editar o local.');
        }
    },
    async getDelete(req, res) {
        try {
            await db.Local.destroy({ where: { id: req.params.id } });  // falha se houver eventos neste local
            res.redirect('/localList');
        } catch (err) {
            responderErro(res, err, 'Erro ao apagar o local.');  // com eventos -> 409
        }
    }
}
