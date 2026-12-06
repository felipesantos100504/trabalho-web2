module.exports = (sequelize, Sequelize) => {           // recebe a conexão e a biblioteca (vem do db_sequelize.js)
    const Categoria = sequelize.define('categoria', {  // define a tabela "categoria"
        id: {
            type: Sequelize.INTEGER,                                 // número inteiro
            autoIncrement: true, allowNull: false, primaryKey: true  // chave primária, gerada pelo banco
        },
        nome: {
            type: Sequelize.STRING, allowNull: false  // texto obrigatório
        }
    });
    return Categoria;  // devolve o model pronto
}
