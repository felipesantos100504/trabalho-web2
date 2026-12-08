// Autenticação da API por token JWT
const jwt = require('jsonwebtoken');

function autenticarToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Token não informado. Faça login em POST /api/auth/login.' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, payload) => {
        if (err) {
            return res.status(401).json({ error: 'Token inválido ou expirado.' });
        }
        req.user = payload;
        next();
    });
}

module.exports = autenticarToken;
