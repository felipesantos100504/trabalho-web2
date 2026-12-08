// Perfis (campo tipo): 1 = Administrador, 2 = Organizador, 3 = Participante
module.exports = (sequelize, Sequelize) => {
    const Usuario = sequelize.define('usuario', {
        id: {
            type: Sequelize.INTEGER,
            autoIncrement: true, allowNull: false, primaryKey: true
        },
        nome: {
            type: Sequelize.STRING, allowNull: false
        },
        login: {
            type: Sequelize.STRING, allowNull: false, unique: true
        },
        senha: {
            type: Sequelize.STRING, allowNull: false
        },
        tipo: {
            type: Sequelize.INTEGER, allowNull: false,
            validate: { isIn: [[1, 2, 3]] }
        }
    });
    return Usuario;
}
