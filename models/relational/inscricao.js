// Tabela intermediária do N:N entre Usuario e Evento
module.exports = (sequelize, Sequelize) => {
    const Inscricao = sequelize.define('inscricao', {
        id: {
            type: Sequelize.INTEGER,
            autoIncrement: true, allowNull: false, primaryKey: true
        },
        usuarioId: {
            type: Sequelize.INTEGER, allowNull: false
        },
        eventoId: {
            type: Sequelize.INTEGER, allowNull: false
        },
        status: {
            type: Sequelize.STRING, allowNull: false, defaultValue: 'confirmada',
            validate: { isIn: [['confirmada', 'cancelada']] }
        },
        presenca: {
            type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false
        }
    }, {
        tableName: 'inscricoes',
        indexes: [
            { unique: true, fields: ['usuarioId', 'eventoId'] }
        ]
    });
    return Inscricao;
}
