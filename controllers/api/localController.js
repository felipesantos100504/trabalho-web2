const db = require('../../config/db_sequelize');           // acesso aos models
const { responderErro } = require('../../helpers/erros');  // trata erros do banco

module.exports = {
    // GET /api/locais
    async getLocais(req, res) {
        try {
            res.status(200).json(await db.Local.findAll({ order: [['id', 'ASC']] }));  // 200 + lista em JSON
        } catch (err) {
            responderErro(res, err, 'Erro ao listar os locais.');
        }
    },
    // GET /api/locais/:id
    async getLocalById(req, res) {
        try {
            const local = await db.Local.findByPk(req.params.id);  // busca pelo id da URL
            if (!local) return res.status(404).json({ error: 'Local não encontrado.' });  // não existe: 404
            res.status(200).json(local);
        } catch (err) {
            responderErro(res, err, 'Erro ao obter o local.');
        }
    },
    // GET /api/locais/:id/eventos  (navega pelo relacionamento 1:N)
    async getEventosDoLocal(req, res) {
        try {
            const local = await db.Local.findByPk(req.params.id);  // o local existe?
            if (!local) return res.status(404).json({ error: 'Local não encontrado.' });
            res.status(200).json(await db.Evento.findAll({ where: { localId: local.id }, order: [['data', 'ASC']] }));  // eventos com essa FK
        } catch (err) {
            responderErro(res, err, 'Erro ao listar os eventos do local.');
        }
    },
    // POST /api/locais
    async postLocal(req, res) {
        try {
            const { nome, capacidade } = req.body;                      // corpo JSON
            const local = await db.Local.create({ nome, capacidade });  // INSERT
            res.status(201).location(`/api/locais/${local.id}`).json(local);  // 201 Created + onde ficou (Location)
        } catch (err) {
            responderErro(res, err, 'Erro ao criar o local.');
        }
    },
    // PUT /api/locais/:id
    async putLocal(req, res) {
        try {
            const local = await db.Local.findByPk(req.params.id);  // busca pelo id da URL
            if (!local) return res.status(404).json({ error: 'Local não encontrado.' });
            const { nome, capacidade } = req.body;
            res.status(200).json(await local.update({ nome, capacidade }));  // UPDATE e devolve atualizado
        } catch (err) {
            responderErro(res, err, 'Erro ao atualizar o local.');
        }
    },
    // DELETE /api/locais/:id
    async deleteLocal(req, res) {
        try {
            const apagados = await db.Local.destroy({ where: { id: req.params.id } });  // 409 se houver eventos nele
            if (!apagados) return res.status(404).json({ error: 'Local não encontrado.' });  // 0 apagados = não existia
            res.status(204).send();  // 204 = deu certo, sem conteúdo
        } catch (err) {
            responderErro(res, err, 'Erro ao apagar o local.');
        }
    }
};
