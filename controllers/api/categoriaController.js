const db = require('../../config/db_sequelize');           // acesso aos models
const { responderErro } = require('../../helpers/erros');  // trata erros do banco

module.exports = {
    // GET /api/categorias
    async getCategorias(req, res) {
        try {
            res.status(200).json(await db.Categoria.findAll({ order: [['id', 'ASC']] }));  // 200 + lista em JSON
        } catch (err) {
            responderErro(res, err, 'Erro ao listar as categorias.');
        }
    },
    // GET /api/categorias/:id
    async getCategoriaById(req, res) {
        try {
            const categoria = await db.Categoria.findByPk(req.params.id);  // busca pelo id da URL
            if (!categoria) return res.status(404).json({ error: 'Categoria não encontrada.' });  // não existe: 404
            res.status(200).json(categoria);
        } catch (err) {
            responderErro(res, err, 'Erro ao obter a categoria.');
        }
    },
    // GET /api/categorias/:id/eventos  (navega pelo relacionamento 1:N)
    async getEventosDaCategoria(req, res) {
        try {
            const categoria = await db.Categoria.findByPk(req.params.id);  // a categoria existe?
            if (!categoria) return res.status(404).json({ error: 'Categoria não encontrada.' });
            res.status(200).json(await db.Evento.findAll({ where: { categoriaId: categoria.id }, order: [['data', 'ASC']] }));  // eventos com essa FK
        } catch (err) {
            responderErro(res, err, 'Erro ao listar os eventos da categoria.');
        }
    },
    // POST /api/categorias
    async postCategoria(req, res) {
        try {
            const categoria = await db.Categoria.create({ nome: req.body.nome });  // INSERT
            res.status(201).location(`/api/categorias/${categoria.id}`).json(categoria);  // 201 Created + onde ficou (Location)
        } catch (err) {
            responderErro(res, err, 'Erro ao criar a categoria.');
        }
    },
    // PUT /api/categorias/:id
    async putCategoria(req, res) {
        try {
            const categoria = await db.Categoria.findByPk(req.params.id);  // busca pelo id da URL
            if (!categoria) return res.status(404).json({ error: 'Categoria não encontrada.' });
            res.status(200).json(await categoria.update({ nome: req.body.nome }));  // UPDATE e devolve atualizada
        } catch (err) {
            responderErro(res, err, 'Erro ao atualizar a categoria.');
        }
    },
    // DELETE /api/categorias/:id
    async deleteCategoria(req, res) {
        try {
            const apagados = await db.Categoria.destroy({ where: { id: req.params.id } });  // 409 se houver eventos nela
            if (!apagados) return res.status(404).json({ error: 'Categoria não encontrada.' });  // 0 apagados = não existia
            res.status(204).send();  // 204 = deu certo, sem conteúdo
        } catch (err) {
            responderErro(res, err, 'Erro ao apagar a categoria.');
        }
    }
};
