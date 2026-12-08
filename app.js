process.loadEnvFile();

const express = require('express');
const handlebars = require('express-handlebars');
const session = require('express-session');
const path = require('path');
const swaggerUI = require('swagger-ui-express');
const swaggerDocument = require('./swagger.json');
const routes = require('./routers/route');
const apiRoutes = require('./routers/api');
const middlewares = require('./middlewares/middlewares');
const { enviarErro } = require('./helpers/erros');

const app = express();

app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: process.env.SESSION_SECRET || 'textosecreto',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 30 * 60 * 1000 }
}));

app.engine('handlebars', handlebars.engine({
    defaultLayout: 'main',
    helpers: {
        eq: (a, b) => a == b,
        // Data formatada para exibição
        formatarData: (data) => data ? new Date(data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '',
        // Data no formato do input datetime-local
        dataInput: (data) => {
            if (!data) return '';
            const d = new Date(data);
            const p = (n) => String(n).padStart(2, '0');
            return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
        },
        // Dia e mês/hora do cartão do evento
        dia: (data) => String(new Date(data).getDate()).padStart(2, '0'),
        mesHora: (data) => {
            const d = new Date(data);
            const mes = d.toLocaleString('pt-BR', { month: 'short' }).replace('.', '');
            return `${mes} · ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
        },
        // Percentual de vagas preenchidas
        porcentagem: (parte, total) => total ? Math.min(100, Math.round(parte / total * 100)) : 0
    }
}));
app.set('view engine', 'handlebars');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(middlewares.registrarLog);

// API REST (Entrega 2)
app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(swaggerDocument));
app.use('/api', apiRoutes);

// Site MVC (Entrega 1)
app.use(middlewares.verificarSessao);
app.use(routes);

// Tratamento de erros
app.use((err, req, res, next) => {
    const status = err.type === 'entity.parse.failed' ? 400 : 500;
    const mensagem = status == 400 ? 'Corpo da requisição inválido.' : 'Erro interno no servidor.';
    if (status == 500) console.log(err);
    enviarErro(res, status, mensagem);
});

app.listen(8081, function () {
    console.log("Servidor no http://localhost:8081");
});
