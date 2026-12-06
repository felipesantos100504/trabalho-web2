// AUTENTICAÇÃO DA API (equivalente ao verificarSessao do site, só que com token JWT)
const jwt = require('jsonwebtoken');  // biblioteca que cria e confere tokens

function autenticarToken(req, res, next) {
    // O cliente envia o token no cabeçalho:  Authorization: Bearer <token>
    const authHeader = req.headers['authorization'];       // "Bearer eyJhbGci..."
    const token = authHeader && authHeader.split(' ')[1];  // separa no espaço e pega só o token

    if (!token) {  // não mandou token
        return res.status(401).json({ error: 'Token não informado. Faça login em POST /api/auth/login.' });  // 401 = não sei quem você é
    }

    // jwt.verify confere a assinatura (ninguém alterou o token) e a validade (não expirou)
    jwt.verify(token, process.env.JWT_SECRET, (err, payload) => {  // usa a chave secreta do .env
        if (err) {                                                 // assinatura errada ou token vencido
            return res.status(401).json({ error: 'Token inválido ou expirado.' });
        }
        req.user = payload;  // { id, login, tipo } -> usado pelos middlewares de permissão
        next();              // token ok: segue para a próxima função da rota
    });
}

module.exports = autenticarToken;  // usado no routers/api.js
