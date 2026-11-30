const { ObjectId } = require('mongodb');

function errorFiltro(mensaje) {
    return Object.assign(new Error(mensaje), { status: 400 });
}

function inicioDelDia(valor, campo) {
    if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
        throw errorFiltro(`${campo} debe usar el formato AAAA-MM-DD.`);
    }

    const fecha = new Date(`${valor}T00:00:00-06:00`);
    if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) {
        throw errorFiltro(`${campo} debe ser una fecha válida.`);
    }

    return fecha;
}

function filtrosCursos(query) {
    const filtros = {};

    for (const campo of ['escuelaId', 'carreraId', 'estadoId', 'areaSefiaId', 'tematicaId']) {
        const valor = query[campo];
        if (valor === undefined || valor === '') continue;

        if (typeof valor !== 'string' || !ObjectId.isValid(valor)) {
            throw errorFiltro(`${campo} debe contener un identificador válido.`);
        }

        const propiedad = campo === 'carreraId' ? 'carreraIds' : campo;
        filtros[propiedad] = new ObjectId(valor);
    }

    const desde = query.desde === undefined || query.desde === ''
        ? null : inicioDelDia(query.desde, 'Desde');
    const hasta = query.hasta === undefined || query.hasta === ''
        ? null : inicioDelDia(query.hasta, 'Hasta');

    if (desde && hasta && desde > hasta) {
        throw errorFiltro('Desde debe ser anterior o igual a Hasta.');
    }

    if (desde || hasta) {
        filtros.creado = {};
        if (desde) filtros.creado.$gte = desde;
        if (hasta) filtros.creado.$lt = new Date(hasta.getTime() + 24 * 60 * 60 * 1000);
    }

    return filtros;
}

module.exports = { filtrosCursos };