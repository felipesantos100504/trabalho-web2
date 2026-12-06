module.exports = (sequelize, Sequelize) => {   // recebe a conexão e a biblioteca (vem do db_sequelize.js)
    const Local = sequelize.define('local', {  // define a tabela "locais"
        id: {
            type: Sequelize.INTEGER,                                 // número inteiro
            autoIncrement: true, allowNull: false, primaryKey: true  // chave primária, gerada pelo banco
        },
        nome: {
            type: Sequelize.STRING, allowNull: false  // texto obrigatório
        },
        capacidade: {
            type: Sequelize.INTEGER, allowNull: false,  // quantas pessoas cabem
            validate: { min: 1 }                        // pelo menos 1
        }
    }, {
        tableName: 'locais'  // sem isso o Sequelize pluralizaria como "locals"
    });
    return Local;  // devolve o model pronto
}
