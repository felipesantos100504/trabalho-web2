const db = require('../config/db_sequelize');                          // acesso aos models
const { Op } = require('sequelize');                                   // operadores do where (Op.in = IN do SQL)
const { responderErro } = require('../helpers/erros');                 // trata erros do banco
const { ADMIN, ORGANIZADOR } = require('../middlewares/middlewares');  // 1 e 2
const { validarVagas } = require('../helpers/regras');                 // regra de negócio compartilhada com a API

// Carrega as listas usadas nos <select> das telas de cadastro e edição
async function dadosDoFormulario() {
    const categorias = await db.Categoria.findAll({ order: [['nome', 'ASC']] });  // todas as categorias
    const locais = await db.Local.findAll({ order: [['nome', 'ASC']] });  // todos os locais
    const organizadores = await db.Usuario.findAll({
        where: { tipo: { [Op.in]: [ADMIN, ORGANIZADOR] } },   // só admin e organizador podem organizar eventos
        attributes: ['id', 'nome'], order: [['nome', 'ASC']]  // só id e nome (sem senha)
    });
    return {
        categorias: categorias.map(c => c.toJSON()),  // toJSON: objeto simples para a view
        locais: locais.map(l => l.toJSON()),
        organizadores: organizadores.map(o => o.toJSON())
    };
}

module.exports = {
    async getCreate(req, res) {
        try {
            res.render('evento/eventoCreate', await dadosDoFormulario());  // formulário com os <select> preenchidos
        } catch (err) {
            responderErro(res, err, 'Erro ao carregar o formulário.');
        }
    },
    async postCreate(req, res) {
        try {
            // organizadorId já foi fixado pelo middleware fixarDono quando quem cria é organizador
            const { titulo, descricao, data, vagas, categoriaId, localId, organizadorId } = req.body;  // dados do formulário
            const erroVagas = await validarVagas(localId, vagas);  // vagas cabem no local?
            if (erroVagas) return res.status(400).render('erro', { mensagem: erroVagas });  // não cabem: 400

            await db.Evento.create({ titulo, descricao, data, vagas, categoriaId, localId, organizadorId });  // INSERT no banco
            res.redirect('/eventoList');  // volta para a lista
        } catch (err) {
            responderErro(res, err, 'Erro ao cadastrar o evento.');
        }
    },
    async getList(req, res) {
        try {
            const eventos = await db.Evento.findAll({
                include: [                                     // include = JOIN com as tabelas relacionadas
                    { model: db.Categoria, as: 'categoria' },  // traz a categoria do evento
                    { model: db.Local, as: 'local' },          // traz o local
                    { model: db.Usuario, as: 'organizador', attributes: ['id', 'nome'] },  // traz o organizador (só id e nome)
                    { model: db.Inscricao, as: 'inscricoes', attributes: ['usuarioId', 'status'] }  // traz as inscrições (para contar vagas)
                ],
                order: [['data', 'ASC']]  // do mais próximo para o mais distante
            });

            const usuarioId = req.session.usuarioId;  // quem está logado
            res.render('evento/eventoList', {
                eventos: eventos.map(e => {                 // monta cada evento para a view
                    const evento = e.toJSON();              // objeto simples
                    const confirmadas = evento.inscricoes.filter(i => i.status === 'confirmada');  // ignora as canceladas
                    evento.inscritos = confirmadas.length;  // quantos inscritos
                    evento.vagasRestantes = evento.vagas - confirmadas.length;  // quantas vagas sobram
                    evento.jaInscrito = confirmadas.some(i => i.usuarioId == usuarioId);  // eu já estou inscrito?
                    // Apenas controla quais botões aparecem; a proteção de verdade está nos middlewares das rotas
                    evento.podeEditar = req.session.tipo == ADMIN || evento.organizadorId == usuarioId;  // mostra Editar/Apagar
                    return evento;
                })
            });
        } catch (err) {
            responderErro(res, err, 'Erro ao listar os eventos.');
        }
    },
    async getUpdate(req, res) {
        try {
            const evento = await db.Evento.findByPk(req.params.id);  // busca pelo id da URL
            if (!evento) return res.status(404).render('erro', { mensagem: 'Evento não encontrado.' });  // não existe: 404
            res.render('evento/eventoUpdate', { evento: evento.toJSON(), ...(await dadosDoFormulario()) });  // formulário preenchido + listas dos <select>
        } catch (err) {
            responderErro(res, err, 'Erro ao carregar o evento.');
        }
    },
    async postUpdate(req, res) {
        try {
            const { id, titulo, descricao, data, vagas, categoriaId, localId, organizadorId } = req.body;  // id vem do campo hidden
            const erroVagas = await validarVagas(localId, vagas);  // vagas cabem no local?
            if (erroVagas) return res.status(400).render('erro', { mensagem: erroVagas });  // não cabem: 400

            await db.Evento.update({ titulo, descricao, data, vagas, categoriaId, localId, organizadorId }, { where: { id } });  // UPDATE ... WHERE id
            res.redirect('/eventoList');
        } catch (err) {
            responderErro(res, err, 'Erro ao editar o evento.');
        }
    },
    async getDelete(req, res) {
        try {
            await db.Evento.destroy({ where: { id: req.params.id } });  // as inscrições caem junto (CASCADE)
            res.redirect('/eventoList');
        } catch (err) {
            responderErro(res, err, 'Erro ao apagar o evento.');
        }
    }
}
