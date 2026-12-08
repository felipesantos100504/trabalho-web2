const Sequelize = require('sequelize');
const sequelize = new Sequelize(process.env.PG_DATABASE, process.env.PG_USER, process.env.PG_PASSWORD, {
    host: process.env.PG_HOST,
    dialect: 'postgres',
    logging: false
});

var db = {};
db.Sequelize = Sequelize;
db.sequelize = sequelize;

db.Usuario = require('../models/relational/usuario.js')(sequelize, Sequelize);
db.Categoria = require('../models/relational/categoria.js')(sequelize, Sequelize);
db.Local = require('../models/relational/local.js')(sequelize, Sequelize);
db.Evento = require('../models/relational/evento.js')(sequelize, Sequelize);
db.Inscricao = require('../models/relational/inscricao.js')(sequelize, Sequelize);

// Relacionamentos 1:N

// Categoria 1:N Evento
db.Categoria.hasMany(db.Evento, { foreignKey: 'categoriaId', onDelete: 'NO ACTION' });
db.Evento.belongsTo(db.Categoria, { foreignKey: 'categoriaId', as: 'categoria' });

// Local 1:N Evento
db.Local.hasMany(db.Evento, { foreignKey: 'localId', onDelete: 'NO ACTION' });
db.Evento.belongsTo(db.Local, { foreignKey: 'localId', as: 'local' });

// Usuario (organizador) 1:N Evento
db.Usuario.hasMany(db.Evento, { foreignKey: 'organizadorId', as: 'eventosOrganizados', onDelete: 'NO ACTION' });
db.Evento.belongsTo(db.Usuario, { foreignKey: 'organizadorId', as: 'organizador' });

// Relacionamento N:N: Usuario (participante) x Evento, pela tabela Inscricao
db.Usuario.belongsToMany(db.Evento, { through: db.Inscricao, foreignKey: 'usuarioId', otherKey: 'eventoId', as: 'eventosInscritos', onDelete: 'CASCADE' });
db.Evento.belongsToMany(db.Usuario, { through: db.Inscricao, foreignKey: 'eventoId', otherKey: 'usuarioId', as: 'participantes', onDelete: 'CASCADE' });

// Associações da tabela intermediária
db.Inscricao.belongsTo(db.Usuario, { foreignKey: 'usuarioId', as: 'usuario' });
db.Inscricao.belongsTo(db.Evento, { foreignKey: 'eventoId', as: 'evento' });
db.Usuario.hasMany(db.Inscricao, { foreignKey: 'usuarioId', as: 'inscricoes', onDelete: 'CASCADE' });
db.Evento.hasMany(db.Inscricao, { foreignKey: 'eventoId', as: 'inscricoes', onDelete: 'CASCADE' });

module.exports = db;
