const db = require('../../config/db_sequelize');                      // acesso aos models
const { responderErro } = require('../../helpers/erros');             // trata erros do banco
const { eventoLotado, inscrever } = require('../../helpers/regras');  // mesmas regras do site

const comRelacionamentos = {  // JOINs usados nas respostas
    include: [
        { model: db.Usuario, as: 'usuario', attributes: ['id', 'nome'] },  // quem se inscreveu
        { model: db.Evento, as: 'evento', attributes: ['id', 'titulo', 'data', 'organizadorId'] }  // em qual evento
    ]
};

module.exports = {
    // GET /api/inscricoes  (cada perfil só vê o que pode: filtro montado pelo middleware filtroInscricoes)
    async getInscricoes(req, res) {
        try {
            const inscricoes = await db.Inscricao.findAll({
                where: req.filtroInscricoes, ...comRelacionamentos, order: [['id', 'ASC']]  // aplica o filtro do perfil
            });
            res.status(200).json(inscricoes);
        } catch (err) {
            responderErro(res, err, 'Erro ao listar as inscrições.');
        }
    },
    // GET /api/inscricoes/:id
    async getInscricaoById(req, res) {
        try {
            // o middleware verificarAcessoInscricao já garantiu que ela existe e que o usuário pode vê-la
            res.status(200).json(await db.Inscricao.findByPk(req.params.id, comRelacionamentos));
        } catch (err) {
            responderErro(res, err, 'Erro ao obter a inscrição.');
        }
    },
    // POST /api/inscricoes
    async postInscricao(req, res) {
        try {
            // usuarioId já foi fixado pelo middleware fixarDono quando quem se inscreve é participante
            const { usuarioId, eventoId } = req.body;  // corpo JSON
            if (!usuarioId || !eventoId) return res.status(400).json({ error: 'Informe eventoId (e usuarioId, se for administrador).' });  // faltou dado: 400

            const resultado = await inscrever(usuarioId, eventoId);  // vagas, duplicidade, perfil...
            if (resultado.erro) return res.status(resultado.status).json({ error: resultado.erro });  // alguma regra falhou
            res.status(201).location(`/api/inscricoes/${resultado.inscricao.id}`).json(resultado.inscricao);  // 201 Created + Location
        } catch (err) {
            responderErro(res, err, 'Erro ao realizar a inscrição.');
        }
    },
    // PUT /api/inscricoes/:id  (altera status e/ou presença)
    async putInscricao(req, res) {
        try {
            const inscricao = await db.Inscricao.findByPk(req.params.id, { include: { model: db.Evento, as: 'evento' } });  // inscrição + evento
            const { status, presenca } = req.body;

            // Reativar uma inscrição cancelada ocupa uma vaga de novo
            if (inscricao.status === 'cancelada' && status === 'confirmada' && await eventoLotado(inscricao.evento))
                return res.status(400).json({ error: 'Não há mais vagas neste evento para reativar a inscrição.' });  // lotado: 400

            await inscricao.update({ status, presenca });  // UPDATE
            res.status(200).json(await db.Inscricao.findByPk(inscricao.id, comRelacionamentos));  // devolve atualizada
        } catch (err) {
            responderErro(res, err, 'Erro ao atualizar a inscrição.');
        }
    },
    // DELETE /api/inscricoes/:id
    async deleteInscricao(req, res) {
        try {
            await db.Inscricao.destroy({ where: { id: req.params.id } });  // DELETE ... WHERE id
            res.status(204).send();  // 204 = deu certo, sem conteúdo
        } catch (err) {
            responderErro(res, err, 'Erro ao apagar a inscrição.');
        }
    }
};
