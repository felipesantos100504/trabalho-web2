process.loadEnvFile();  // carrega o .env em process.env (precisa vir antes de qualquer require que use o banco)

const express = require('express');                        // framework do servidor
const handlebars = require('express-handlebars');          // motor das views (.handlebars)
const session = require('express-session');                // sessão do site (login)
const path = require('path');                              // monta caminhos de pasta
const swaggerUI = require('swagger-ui-express');           // tela da documentação da API
const swaggerDocument = require('./swagger.json');         // a documentação em si (OpenAPI)
const routes = require('./routers/route');                 // rotas do site
const apiRoutes = require('./routers/api');                // rotas da API
const middlewares = require('./middlewares/middlewares');  // registrarLog, verificarSessao...
const { enviarErro } = require('./helpers/erros');         // responde erro em JSON ou tela

const app = express();  // cria a aplicação

app.use(express.static(path.join(__dirname, 'public')));  // arquivos estáticos (css, imagens)

app.use(session({
    secret: process.env.SESSION_SECRET || 'textosecreto',  // chave que ASSINA o cookie da sessão
    resave: false,                                         // não regrava a sessão se ela não mudou
    saveUninitialized: false,                              // só cria a sessão quando algo é gravado nela (no login)
    cookie: { maxAge: 30 * 60 * 1000 }                     // 30 minutos
}));

app.engine('handlebars', handlebars.engine({  // configura o Handlebars
    defaultLayout: 'main',                    // layout padrão: views/layouts/main
    helpers: {                                // funções que as views podem chamar
        eq: (a, b) => a == b,                 // {{#if (eq a b)}} -> marca a opção 'selected' nos <select>
        // Data para exibir na tela: 20/11/2026, 19:00
        formatarData: (data) => data ? new Date(data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '',
        // Data no formato que o <input type="datetime-local"> entende: 2026-11-20T19:00
        dataInput: (data) => {
            if (!data) return '';  // sem data: campo vazio
            const d = new Date(data);
            const p = (n) => String(n).padStart(2, '0');  // 5 -> "05"
            return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;  // mês começa em 0, por isso +1
        },
        // Partes da data para o cartão do evento: "02" e "dez · 19:00"
        dia: (data) => String(new Date(data).getDate()).padStart(2, '0'),  // dia com 2 dígitos
        mesHora: (data) => {
            const d = new Date(data);
            const mes = d.toLocaleString('pt-BR', { month: 'short' }).replace('.', '');  // "dez." -> "dez"
            return `${mes} · ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;  // "dez · 19:00"
        },
        // Largura da barra de vagas: 2 de 100 -> 2
        porcentagem: (parte, total) => total ? Math.min(100, Math.round(parte / total * 100)) : 0  // no máximo 100%
    }
}));
app.set('view engine', 'handlebars');  // res.render('x') procura views/x.handlebars

// Preenchem req.body
app.use(express.json());                          // corpo em JSON
app.use(express.urlencoded({ extended: true }));  // corpo de formulários HTML

app.use(middlewares.registrarLog);  // registra todas as requisições (site e API)

// ===== API REST (Entrega 2) =====
// Fica ANTES do verificarSessao: a API não usa sessão, ela se autentica pelo token JWT.
app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(swaggerDocument));  // documentação interativa
app.use('/api', apiRoutes);                                               // toda URL /api/... vai para routers/api.js

// ===== Site MVC (Entrega 1) =====
app.use(middlewares.verificarSessao);  // daqui para baixo, só com sessão (login)
app.use(routes);                       // rotas do site (routers/route.js)

// Tratador de erros final (ex.: JSON mal formado no corpo da requisição)
app.use((err, req, res, next) => {                                  // 4 parâmetros = middleware de erro
    const status = err.type === 'entity.parse.failed' ? 400 : 500;  // JSON inválido -> 400; resto -> 500
    const mensagem = status == 400 ? 'Corpo da requisição inválido.' : 'Erro interno no servidor.';
    if (status == 500) console.log(err);  // só loga erro inesperado
    enviarErro(res, status, mensagem);    // responde JSON (API) ou tela (site)
});

app.listen(8081, function () {  // sobe o servidor na porta 8081
    console.log("Servidor no http://localhost:8081");
});
