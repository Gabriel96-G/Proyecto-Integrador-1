const argon2 = require('argon2');
const { MongoClient } = require('mongodb');
const { asegurarIndiceCodigo } = require('../src/data/cursos-escritura');
const { asegurarIndicesCatalogo } = require('../src/controllers/catalogos-referenciados');

const colecciones = [
    'usuarios', 'escuelas', 'carreras', 'estadosCurso', 'areasSEFIA', 'tematicas',
    'metodologiasAprendizaje', 'nivelesComplejidad', 'casasCertificadoras', 'cursos',
    'historialCursos', 'notificaciones'
];

const estadosIniciales = [
    { codigo: 'DES', claveSistema: 'enDesarrollo', nombre: 'En desarrollo', descripcion: 'Curso en proceso de elaboración.' },
    { codigo: 'PRO', claveSistema: 'enProduccion', nombre: 'En producción', descripcion: 'Curso disponible en producción.' },
    { codigo: 'INA', claveSistema: 'inactivo', nombre: 'Inactivo', descripcion: 'Curso fuera de uso.' }
];
const nivelesIniciales = ['Básico', 'Intermedio', 'Avanzado', 'Certificación', 'Nivel variable'];
const normalizar = texto => texto.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');

async function asegurarColeccion(db, nombre) {
    try {
        await db.createCollection(nombre);
    } catch (error) {
        if (error.code !== 48) throw error;
    }
}

async function prepararCatalogos(db) {
    for (const nombre of colecciones) await asegurarColeccion(db, nombre);

    const estados = db.collection('estadosCurso');
    await estados.createIndex({ claveSistema: 1 }, {
        unique: true, partialFilterExpression: { claveSistema: { $type: 'string' } }
    });
    const ahora = new Date();
    for (const estado of estadosIniciales) {
        await estados.updateOne({ claveSistema: estado.claveSistema }, {
            $set: {
                codigoNormalizado: estado.codigo,
                nombreNormalizado: normalizar(estado.nombre)
            },
            $setOnInsert: {
                ...estado,
                creado: ahora,
                actualizado: ahora
            }
        }, { upsert: true });
        await estados.updateOne(
            { claveSistema: estado.claveSistema, descripcion: { $exists: false } },
            { $set: { descripcion: estado.descripcion } }
        );
    }

    const niveles = db.collection('nivelesComplejidad');
    await niveles.createIndex({ codigo: 1 }, {
        unique: true, partialFilterExpression: { codigo: { $type: 'string' } }
    });
    for (const [indice, nombre] of nivelesIniciales.entries()) {
        const codigo = String(indice + 1);
        await niveles.updateOne({ codigo }, {
            $set: { codigoNormalizado: codigo, nombreNormalizado: normalizar(nombre), esInicial: true },
            $setOnInsert: {
                nombre,
                descripcion: 'Nivel de complejidad ' + nombre.toLocaleLowerCase('es') + '.',
                creado: ahora,
                actualizado: ahora
            }
        }, { upsert: true });
        await niveles.updateOne(
            { codigo, descripcion: { $exists: false } },
            { $set: { descripcion: 'Nivel de complejidad ' + nombre.toLocaleLowerCase('es') + '.' } }
        );
    }

    await Promise.all([
        'escuelas', 'estadosCurso', 'nivelesComplejidad',
        'metodologiasAprendizaje', 'casasCertificadoras'
    ].map(
        nombre => asegurarIndicesCatalogo(db.collection(nombre))
    ));

    await db.collection('historialCursos').createIndex({ cursoId: 1, creado: -1 });
    const notificaciones = db.collection('notificaciones');
    await notificaciones.createIndex({ historialId: 1, destinatarioId: 1 }, { unique: true });
    await notificaciones.createIndex({ destinatarioId: 1, leida: 1, creado: -1 });

    const cursos = db.collection('cursos');
    await cursos.createIndex({ estadoElaboracion: 1, creado: -1 });
    await cursos.createIndex({ metodologiaId: 1 });
    await cursos.createIndex({ metodologiaId: 1 });
    await cursos.createIndex({ casaCertificadoraId: 1 });
    await asegurarIndiceCodigo(cursos);
    await Promise.all(['escuelaId', 'carreraIds', 'estadoId', 'creado'].map(campo => cursos.createIndex({ [campo]: 1 })));
}

async function prepararAdministrador(db, datos) {
    const usuarios = db.collection('usuarios');
    const anterior = await usuarios.findOne({ correo: datos.correo }, { projection: { rol: 1, estado: 1 } });
    if (anterior && (anterior.rol !== 'administrador' || anterior.estado !== 'activo')) {
        throw new Error('El correo ya existe y corresponde a otra cuenta o a una cuenta inactiva.');
    }
    if (!anterior) {
        const ahora = new Date();
        const contrasenaHash = await argon2.hash(datos.contrasena, { type: argon2.argon2id });
        await usuarios.createIndex({ correo: 1 }, {
            unique: true, partialFilterExpression: { correo: { $type: 'string' } }
        });
        await usuarios.updateOne({ correo: datos.correo, rol: 'administrador', estado: 'activo' }, {
            $setOnInsert: {
                identificacion: datos.identificacion,
                nombre: datos.nombre,
                rol: 'administrador',
                estado: 'activo',
                contrasenaHash,
                creado: ahora,
                actualizado: ahora
            }
        }, { upsert: true });
    }
}

async function main() {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error('Falta MONGODB_URI en la configuración.');
    const correo = process.env.SGC_ADMIN_CORREO?.trim().toLowerCase();
    const nombre = process.env.SGC_ADMIN_NOMBRE?.trim();
    const identificacion = process.env.SGC_ADMIN_IDENTIFICACION?.trim();
    const contrasena = process.env.SGC_ADMIN_CONTRASENA;
    if (correo && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || !nombre || !identificacion ||
        !contrasena || contrasena.length < 12 || contrasena.length > 256)) {
        throw new Error('Para crear el administrador se requieren correo, nombre, identificación y contraseña de 12 a 256 caracteres.');
    }

    const cliente = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
    try {
        const db = cliente.db('sgc');
        await prepararCatalogos(db);
        console.log('Base sgc preparada. Colecciones, estados iniciales, niveles e índices verificados.');
        if (correo) {
            await prepararAdministrador(db, { correo, nombre, identificacion, contrasena });
            console.log('La cuenta administradora está disponible.');
        }
    } finally {
        await cliente.close();
    }
}

main().catch(error => {
    if (error.constructor === Error) console.error(error.message);
    else console.error('No se pudo preparar la base. ' + error.name + (error.code ? ' (' + error.code + ')' : ''));
    process.exitCode = 1;
});
