const db = require('../config/db_sequelize');           // acesso aos models
const { responderErro } = require('../helpers/erros');  // trata erros do banco

module.exports = {
    async getCreate(req, res) {
        res.render('categoria/categoriaCreate');  // mostra o formulário
    },
    async postCreate(req, res) {
        try {
            await db.Categoria.create({ nome: req.body.nome });  // INSERT com o nome do formulário
            res.redirect('/categoriaList');                      // volta para a lista
        } catch (err) {
            responderErro(res, err, 'Erro ao cadastrar a categoria.');
        }
    },
    async getList(req, res) {
        try {
            const categorias = await db.Categoria.findAll({ order: [['nome', 'ASC']] });  // SELECT em ordem alfabética
            res.render('categoria/categoriaList', { categorias: categorias.map(c => c.toJSON()) });  // toJSON: objeto simples para a view
        } catch (err) {
            responderErro(res, err, 'Erro ao listar as categorias.');
        }
    },
    async getUpdate(req, res) {
        try {
            const categoria = await db.Categoria.findByPk(req.params.id);  // busca pelo id da URL
            if (!categoria) return res.status(404).render('erro', { mensagem: 'Categoria não encontrada.' });  // não existe: 404
            res.render('categoria/categoriaUpdate', { categoria: categoria.toJSON() });  // formulário preenchido
        } catch (err) {
            responderErro(res, err, 'Erro ao carregar a categoria.');
        }
    },
    async postUpdate(req, res) {
        try {
            await db.Categoria.update({ nome: req.body.nome }, { where: { id: req.body.id } });  // UPDATE ... WHERE id (id vem do campo hidden)
            res.redirect('/categoriaList');
        } catch (err) {
            responderErro(res, err, 'Erro ao editar a categoria.');
        }
    },
    async getDelete(req, res) {
        try {
            await db.Categoria.destroy({ where: { id: req.params.id } });  // falha se houver eventos nesta categoria
            res.redirect('/categoriaList');
        } catch (err) {
            responderErro(res, err, 'Erro ao apagar a categoria.');  // com eventos -> 409
        }
    }
}
