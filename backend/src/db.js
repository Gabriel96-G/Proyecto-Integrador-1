const { MongoClient } = require('mongodb');

let cliente;

async function obtenerDb() {
    if (!process.env.MONGODB_URI) {
        throw new Error('Falta configurar MONGODB_URI en el backend.');
    }

    if (!cliente) {
        cliente = new MongoClient(process.env.MONGODB_URI);
    }

    await cliente.connect();
    return cliente.db('sgc');
}

async function cerrarDb() {
    await cliente?.close();
    cliente = undefined;
}

module.exports = { obtenerDb, cerrarDb };
