const bcrypt = require('bcryptjs');
const db = require('../../config/db_sequelize');
const { responderErro } = require('../../helpers/erros');

const semSenha = { attributes: { exclude: ['senha'] } };

module.exports = {
    // GET /api/usuarios
    async getUsuarios(req, res) {
        try {
            const usuarios = await db.Usuario.findAll({ ...semSenha, order: [['id', 'ASC']] });
            res.status(200).json(usuarios);
        } catch (err) {
            responderErro(res, err, 'Erro ao listar os usuários.');
        }
    },
    // GET /api/usuarios/:id
    async getUsuarioById(req, res) {
        try {
            const usuario = await db.Usuario.findByPk(req.params.id, semSenha);
            if (!usuario) return res.status(404).json({ error: 'Usuário não encontrado.' });
            res.status(200).json(usuario);
        } catch (err) {
            responderErro(res, err, 'Erro ao obter o usuário.');
        }
    },
    // POST /api/usuarios
    async postUsuario(req, res) {
        try {
            const { nome, login, senha, tipo } = req.body;
            if (!senha) return res.status(400).json({ error: 'Informe a senha.' });
            const usuario = await db.Usuario.create({ nome, login, tipo, senha: await bcrypt.hash(senha, 10) });
            const { senha: _, ...resposta } = usuario.toJSON();
            res.status(201).location(`/api/usuarios/${usuario.id}`).json(resposta);
        } catch (err) {
            responderErro(res, err, 'Erro ao criar o usuário.');
        }
    },
    // PUT /api/usuarios/:id
    async putUsuario(req, res) {
        try {
            const usuario = await db.Usuario.findByPk(req.params.id);
            if (!usuario) return res.status(404).json({ error: 'Usuário não encontrado.' });

            const { nome, login, senha, tipo } = req.body;
            const dados = { nome, login, tipo };
            if (senha) dados.senha = await bcrypt.hash(senha, 10);
            await usuario.update(dados);

            res.status(200).json(await db.Usuario.findByPk(req.params.id, semSenha));
        } catch (err) {
            responderErro(res, err, 'Erro ao atualizar o usuário.');
        }
    },
    // DELETE /api/usuarios/:id
    async deleteUsuario(req, res) {
        try {
            const apagados = await db.Usuario.destroy({ where: { id: req.params.id } });
            if (!apagados) return res.status(404).json({ error: 'Usuário não encontrado.' });
            res.status(204).send();
        } catch (err) {
            responderErro(res, err, 'Erro ao apagar o usuário.');
        }
    }
};
