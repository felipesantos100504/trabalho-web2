module.exports = (sequelize, Sequelize) => {     // recebe a conexão e a biblioteca (vem do db_sequelize.js)
    const Evento = sequelize.define('evento', {  // define a tabela "eventos"
        id: {
            type: Sequelize.INTEGER,                                 // número inteiro
            autoIncrement: true, allowNull: false, primaryKey: true  // chave primária, gerada pelo banco
        },
        titulo: {
            type: Sequelize.STRING, allowNull: false  // texto curto obrigatório
        },
        descricao: {
            type: Sequelize.TEXT, allowNull: false  // texto longo obrigatório
        },
        data: {
            type: Sequelize.DATE, allowNull: false  // data e hora do evento
        },
        vagas: {
            type: Sequelize.INTEGER, allowNull: false,
            validate: { min: 1 }  // pelo menos 1 vaga
        },
        // Chaves estrangeiras (definimos o nome delas, em vez de deixar o Sequelize escolher)
        categoriaId: {
            type: Sequelize.INTEGER, allowNull: false  // FK -> categoria (1:N)
        },
        localId: {
            type: Sequelize.INTEGER, allowNull: false  // FK -> locais (1:N)
        },
        organizadorId: {
            type: Sequelize.INTEGER, allowNull: false  // FK -> usuarios, quem organiza (1:N)
        }
    });
    return Evento;  // devolve o model pronto
}
