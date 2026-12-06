// Perfis (campo tipo): 1 = Administrador, 2 = Organizador, 3 = Participante
module.exports = (sequelize, Sequelize) => {       // recebe a conexão e a biblioteca (vem do db_sequelize.js)
    const Usuario = sequelize.define('usuario', {  // define a tabela "usuarios"
        id: {
            type: Sequelize.INTEGER,                                 // número inteiro
            autoIncrement: true, allowNull: false, primaryKey: true  // chave primária, gerada pelo banco
        },
        nome: {
            type: Sequelize.STRING, allowNull: false  // texto obrigatório
        },
        login: {
            type: Sequelize.STRING, allowNull: false, unique: true  // não deixa dois usuários com o mesmo login
        },
        senha: {
            type: Sequelize.STRING, allowNull: false  // guardada como hash do bcrypt, nunca em texto puro
        },
        tipo: {
            type: Sequelize.INTEGER, allowNull: false,  // o perfil do usuário
            validate: { isIn: [[1, 2, 3]] }             // só aceita os 3 perfis
        }
    });
    return Usuario;  // devolve o model pronto
}
