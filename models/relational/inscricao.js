// Tabela intermediária do relacionamento N:N entre Usuario (participante) e Evento.
// Além das duas chaves estrangeiras, ela tem dados próprios: status e presença.
module.exports = (sequelize, Sequelize) => {           // recebe a conexão e a biblioteca (vem do db_sequelize.js)
    const Inscricao = sequelize.define('inscricao', {  // define a tabela "inscricoes"
        id: {
            type: Sequelize.INTEGER,                                 // número inteiro
            autoIncrement: true, allowNull: false, primaryKey: true  // chave primária, gerada pelo banco
        },
        usuarioId: {
            type: Sequelize.INTEGER, allowNull: false  // FK -> usuarios (quem se inscreveu)
        },
        eventoId: {
            type: Sequelize.INTEGER, allowNull: false  // FK -> eventos (em qual evento)
        },
        status: {
            type: Sequelize.STRING, allowNull: false, defaultValue: 'confirmada',  // começa como confirmada
            validate: { isIn: [['confirmada', 'cancelada']] }  // só aceita esses 2 valores
        },
        presenca: {
            type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false  // marcada pelo organizador
        }
    }, {
        tableName: 'inscricoes',  // sem isso o Sequelize pluralizaria como "inscricaos"
        indexes: [
            { unique: true, fields: ['usuarioId', 'eventoId'] }  // o mesmo usuário não se inscreve duas vezes no mesmo evento
        ]
    });
    return Inscricao;  // devolve o model pronto
}
