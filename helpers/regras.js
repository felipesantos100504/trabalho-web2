// Regras de negócio usadas pelo site e pela API
const db = require('../config/db_sequelize');

// Verifica se as vagas cabem na capacidade do local
async function validarVagas(localId, vagas) {
    const local = await db.Local.findByPk(localId);
    if (!local) return 'Local não encontrado.';
    if (Number(vagas) > local.capacidade) return `O local "${local.nome}" comporta no máximo ${local.capacidade} pessoas.`;
    return null;
}

// Verifica se o evento atingiu o limite de vagas
async function eventoLotado(evento) {
    const confirmadas = await db.Inscricao.count({ where: { eventoId: evento.id, status: 'confirmada' } });
    return confirmadas >= evento.vagas;
}

// Inscreve um participante em um evento aplicando as regras
async function inscrever(usuarioId, eventoId) {
    const usuario = await db.Usuario.findByPk(usuarioId);
    if (!usuario) return { status: 404, erro: 'Participante não encontrado.' };
    if (usuario.tipo != 3) return { status: 400, erro: 'Só usuários com perfil Participante podem ser inscritos.' };

    const evento = await db.Evento.findByPk(eventoId);
    if (!evento) return { status: 404, erro: 'Evento não encontrado.' };
    if (await eventoLotado(evento)) return { status: 400, erro: 'Não há mais vagas neste evento.' };

    const existente = await db.Inscricao.findOne({ where: { usuarioId, eventoId } });
    if (existente && existente.status === 'confirmada')
        return { status: 409, erro: 'Este participante já está inscrito neste evento.' };
    if (existente) return { inscricao: await existente.update({ status: 'confirmada' }) };
    return { inscricao: await db.Inscricao.create({ usuarioId, eventoId }) };
}

module.exports = { validarVagas, eventoLotado, inscrever };
