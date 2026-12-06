const db = require('../../config/db_sequelize');           // acesso aos models
const { responderErro } = require('../../helpers/erros');  // trata erros do banco
const { validarVagas } = require('../../helpers/regras');  // mesma regra do site

// include = JOIN com as tabelas relacionadas (o mesmo usado no site)
const comRelacionamentos = {
    include: [
        { model: db.Categoria, as: 'categoria' },  // traz a categoria
        { model: db.Local, as: 'local' },          // traz o local
        { model: db.Usuario, as: 'organizador', attributes: ['id', 'nome'] }  // traz o organizador (sem senha)
    ]
};

module.exports = {
    // GET /api/eventos
    async getEventos(req, res) {
        try {
            res.status(200).json(await db.Evento.findAll({ ...comRelacionamentos, order: [['data', 'ASC']] }));  // ... copia o include
        } catch (err) {
            responderErro(res, err, 'Erro ao listar os eventos.');
        }
    },
    // GET /api/eventos/:id
    async getEventoById(req, res) {
        try {
            const evento = await db.Evento.findByPk(req.params.id, comRelacionamentos);  // busca com os JOINs
            if (!evento) return res.status(404).json({ error: 'Evento não encontrado.' });  // não existe: 404
            const inscritos = await db.Inscricao.count({ where: { eventoId: evento.id, status: 'confirmada' } });  // conta os confirmados
            res.status(200).json({ ...evento.toJSON(), inscritos, vagasRestantes: evento.vagas - inscritos });  // evento + contagem
        } catch (err) {
            responderErro(res, err, 'Erro ao obter o evento.');
        }
    },
    // GET /api/eventos/:id/inscricoes  (participantes do evento, pelo relacionamento N:N)
    async getInscricoesDoEvento(req, res) {
        try {
            const inscricoes = await db.Inscricao.findAll({
                where: { eventoId: req.params.id },  // o middleware verificarDonoEvento já garantiu que o evento existe
                include: { model: db.Usuario, as: 'usuario', attributes: ['id', 'nome'] },  // quem se inscreveu
                order: [['id', 'ASC']]
            });
            res.status(200).json(inscricoes);
        } catch (err) {
            responderErro(res, err, 'Erro ao listar as inscrições do evento.');
        }
    },
    // POST /api/eventos
    async postEvento(req, res) {
        try {
            // organizadorId já foi fixado pelo middleware fixarDono quando quem cria é organizador
            const { titulo, descricao, data, vagas, categoriaId, localId, organizadorId } = req.body;  // corpo JSON
            const erroVagas = await validarVagas(localId, vagas);  // vagas cabem no local?
            if (erroVagas) return res.status(400).json({ error: erroVagas });  // não cabem: 400

            const evento = await db.Evento.create({ titulo, descricao, data, vagas, categoriaId, localId, organizadorId });  // INSERT
            res.status(201).location(`/api/eventos/${evento.id}`).json(evento);  // 201 Created + Location
        } catch (err) {
            responderErro(res, err, 'Erro ao criar o evento.');
        }
    },
    // PUT /api/eventos/:id  (campos não enviados continuam como estão)
    async putEvento(req, res) {
        try {
            const evento = await db.Evento.findByPk(req.params.id);  // o verificarDonoEvento já garantiu que existe
            const { titulo, descricao, data, vagas, categoriaId, localId, organizadorId } = req.body;

            // A regra de vagas usa o valor novo, se veio, ou o atual
            const erroVagas = await validarVagas(localId ?? evento.localId, vagas ?? evento.vagas);  // ?? = se não veio, usa o atual
            if (erroVagas) return res.status(400).json({ error: erroVagas });

            await evento.update({ titulo, descricao, data, vagas, categoriaId, localId, organizadorId });  // undefined é ignorado
            res.status(200).json(await db.Evento.findByPk(evento.id, comRelacionamentos));  // devolve atualizado, com os JOINs
        } catch (err) {
            responderErro(res, err, 'Erro ao atualizar o evento.');
        }
    },
    // DELETE /api/eventos/:id
    async deleteEvento(req, res) {
        try {
            await db.Evento.destroy({ where: { id: req.params.id } });  // as inscrições caem junto (CASCADE)
            res.status(204).send();                                     // 204 = deu certo, sem conteúdo
        } catch (err) {
            responderErro(res, err, 'Erro ao apagar o evento.');
        }
    }
};
