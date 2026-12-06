const jwt = require('jsonwebtoken');                       // cria o token
const bcrypt = require('bcryptjs');                        // confere a senha
const db = require('../../config/db_sequelize');           // acesso aos models
const { responderErro } = require('../../helpers/erros');  // trata erros do banco

// Gera o token JWT. O payload vai dentro do token (assinado, mas NÃO criptografado:
// por isso não colocamos a senha nele). Os middlewares de permissão leem o "tipo" daqui.
function generateToken(usuario) {
    const payload = { id: usuario.id, login: usuario.login, tipo: usuario.tipo };  // o que vai dentro do token
    return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });  // assina com a chave do .env, vale 1 hora
}

module.exports = {
    // POST /api/auth/login
    async login(req, res) {
        try {
            const { login, senha } = req.body;  // vem no corpo JSON
            if (!login || !senha) 
                return res.status(400).json({ error: 'Informe login e senha.' });  // faltou dado: 400

            const usuario = await db.Usuario.findOne({ where: { login } });  // busca pelo login

            // Mesma resposta para "usuário não existe" e "senha errada": não revela quais logins existem
            if (!usuario || !(await bcrypt.compare(senha, usuario.senha)))
                return res.status(401).json({ error: 'Login ou senha inválidos.' });  // 401 = não autenticado

            res.status(200).json({              // deu certo: devolve o token
                token: generateToken(usuario),  // o token que vai no Authorization: Bearer
                expiresIn: 3600,                // validade em segundos (1 hora)
                usuario: { id: usuario.id, nome: usuario.nome, login: usuario.login, tipo: usuario.tipo }  // dados sem a senha
            });
        } catch (err) {
            responderErro(res, err, 'Erro ao fazer login.');
        }
    },

    // GET /api/auth/me -> quem é o dono deste token
    async me(req, res) {
        try {
            const usuario = await db.Usuario.findByPk(req.user.id, { attributes: { exclude: ['senha'] } });  // req.user veio do autenticarToken
            if (!usuario) 
                return res.status(404).json({ error: 'Usuário não encontrado.' });  // usuário foi apagado depois do login
            res.status(200).json(usuario);
        } catch (err) {
            responderErro(res, err, 'Erro ao obter o usuário.');
        }
    }
};
