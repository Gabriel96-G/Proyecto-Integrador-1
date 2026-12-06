const { Router } = require('express');
const { ObjectId } = require('mongodb');
const { obtenerDb } = require('../db');
const { exigirUsuario } = require('../usuario-autenticado');
const { normalizar, claveValida, cifrar, error, texto, identificador, publico, administrador } = require('../seguridad-cuentas');
const router = Router();
const recursos = { usuarios: 'usuarios', carreras: 'carreras', 'areas-sefia': 'areasSEFIA', tematicas: 'tematicas' };
const nombreCompleto = u => normalizar([u.nombre, u.primerApellido, u.segundoApellido].filter(Boolean).join(' '));
router.use(exigirUsuario);

router.get('/contexto', async (req, res) => {
    const db = await obtenerDb();
    const usuario = await db.collection('usuarios').findOne({ _id: req.usuario._id });
    if (usuario.rol !== 'administrador') return res.json({ usuario: publico(usuario), usuarios: [publico(usuario)] });
    const datos = { usuario: publico(usuario) };
    for (const coleccion of ['usuarios', 'carreras', 'areasSEFIA', 'tematicas', 'escuelas', 'cursos']) {
        datos[coleccion] = (await db.collection(coleccion).find().toArray()).map(registro => {
            const dato = publico(registro);
            if (coleccion === 'cursos') Object.assign(dato, {
                propietarioId: String(registro.propietarioId ?? ''),
                escuela: String(registro.escuelaId ?? registro.escuela ?? ''),
                areaSefia: String(registro.areaSefiaId ?? registro.areaSefia ?? ''),
                carreras: (registro.carreraIds ?? registro.carreras ?? []).map(String)
            });
            return dato;
        });
    }
    res.set('Cache-Control', 'no-store').json(datos);
});

async function validar(db, coleccion, entrada, anterior, actor) {
    const campos = {};
    const dato = {};
    const requerido = (campo, maximo = 150) => {
        dato[campo] = texto(entrada, campo);
        if (!dato[campo] || dato[campo].length > maximo) campos[campo] = 'Ingrese un valor válido de hasta ' + maximo + ' caracteres.';
    };
    requerido('nombre');
    const otros = await db.collection(coleccion).find(anterior ? { _id: { $ne: anterior._id } } : {}).toArray();
    if (coleccion === 'usuarios') {
        for (const campo of ['identificacion', 'correo']) requerido(campo);
        if (!anterior || anterior.primerApellido || texto(entrada, 'primerApellido')) requerido('primerApellido');
        else dato.primerApellido = '';
        dato.correo = dato.correo.toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dato.correo)) campos.correo = 'Ingrese un correo institucional válido.';
        for (const campo of ['correo', 'identificacion']) {
            if (otros.some(u => normalizar(u[campo]) === normalizar(dato[campo]))) throw error(409, 'Este valor ya está registrado.', { [campo]: 'Este valor ya está registrado.' });
        }
        dato.identificacionNormalizado = normalizar(dato.identificacion);
        dato.rol = texto(entrada, 'rol');
        dato.estado = texto(entrada, 'estado') || 'activo';
        if (!['administrador', 'director', 'desarrollo', 'rectoria', 'vicerrectoria'].includes(dato.rol)) campos.rol = 'Seleccione un rol válido.';
        if (!['activo', 'inactivo'].includes(dato.estado)) campos.estado = 'Seleccione un estado válido.';
        if (anterior?._id.equals(actor?._id) && dato.estado !== 'activo') campos.estado = 'No puede desactivar su propia cuenta.';
        for (const campo of ['segundoApellido', 'nacimiento', 'sexo', 'correoPersonal', 'telefono', 'imagen']) dato[campo] = texto(entrada, campo);
        if (dato.correoPersonal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dato.correoPersonal)) campos.correoPersonal = 'Ingrese un correo personal válido.';
        if (dato.telefono && (!/^[+\d\s()-]+$/.test(dato.telefono) || !/^\d{8,15}$/.test(dato.telefono.replace(/\D/g, '')))) campos.telefono = 'Ingrese un teléfono con entre 8 y 15 dígitos.';
        if (!['', 'femenino', 'masculino', 'otro', 'no-indica'].includes(dato.sexo)) campos.sexo = 'Seleccione una opción válida.';
        if (dato.nacimiento) {
            const fecha = new Date(dato.nacimiento + 'T00:00:00Z');
            if (!/^\d{4}-\d{2}-\d{2}$/.test(dato.nacimiento) || !Number.isFinite(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== dato.nacimiento || fecha > new Date()) campos.nacimiento = 'Seleccione una fecha válida que no sea futura.';
        }
        if (dato.imagen && (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(dato.imagen) || dato.imagen.length > 400000)) campos.imagen = 'Seleccione una imagen válida.';
        if (!anterior || entrada.contrasena) {
            if (!claveValida(entrada.contrasena)) campos.clave = 'Use de 8 a 15 caracteres con mayúscula, minúscula y número.';
            else dato.contrasenaHash = await cifrar(entrada.contrasena);
        }
    } else if (coleccion === 'carreras') {
        requerido('codigo', 50);
        dato.codigo = dato.codigo.toUpperCase();
        dato.codigoNormalizado = normalizar(dato.codigo);
        if (otros.some(c => normalizar(c.codigo) === dato.codigoNormalizado)) throw error(409, 'Este código ya está registrado.', { codigo: 'Este código ya está registrado.' });
        dato.escuelaId = identificador(entrada?.escuelaId ?? entrada?.escuela, 'escuela');
        if (!await db.collection('escuelas').findOne({ _id: dato.escuelaId })) campos.escuela = 'Seleccione una escuela registrada.';
    } else {
        dato.descripcion = texto(entrada, 'descripcion');
        if (dato.descripcion.length > 2000) campos.descripcion = 'Use como máximo 2000 caracteres.';
        dato.nombreNormalizado = normalizar(dato.nombre);
        if (otros.some(c => normalizar(c.nombre) === dato.nombreNormalizado)) throw error(409, 'Este nombre ya está registrado.', { nombre: 'Este nombre ya está registrado.' });
    }
    if (Object.keys(campos).length) throw error(400, 'Revise los campos señalados. No se guardaron cambios.', campos);
    dato.actualizado = new Date();
    return dato;
}
async function indices(db, coleccion) {
    const campos = coleccion === 'usuarios' ? ['correo', 'identificacionNormalizado'] : coleccion === 'carreras' ? ['codigoNormalizado'] : ['codigoNormalizado', 'nombreNormalizado'];
    for (const campo of campos) await db.collection(coleccion).createIndex({ [campo]: 1 }, { unique: true, partialFilterExpression: { [campo]: { $type: 'string' } } });
}
async function siguienteCodigo(db, coleccion) {
    const registros = await db.collection(coleccion).find({}, { projection: { codigo: 1 } }).toArray();
    const mayor = registros.reduce((m, r) => Math.max(m, Number.isSafeInteger(Number(r.codigo)) ? Number(r.codigo) : 0), 0);
    await db.collection('contadores').updateOne({ _id: coleccion }, { $max: { valor: mayor } }, { upsert: true });
    const contador = await db.collection('contadores').findOneAndUpdate({ _id: coleccion }, { $inc: { valor: 1 } }, { returnDocument: 'after' });
    if (!Number.isSafeInteger(contador.valor)) throw error(409, 'No se puede asignar otro código.');
    return contador.valor;
}

for (const [ruta, coleccion] of Object.entries(recursos)) {
    router.get('/' + ruta, administrador, async (req, res) => {
        const db = await obtenerDb();
        res.json((await db.collection(coleccion).find().toArray()).map(publico));
    });
    router.get('/' + ruta + '/:id', administrador, async (req, res) => {
        const db = await obtenerDb();
        const registro = await db.collection(coleccion).findOne({ _id: identificador(req.params.id) });
        if (!registro) throw error(404, 'El registro ya no está disponible.');
        res.json(publico(registro));
    });
    for (const metodo of ['post', 'patch', 'put']) router[metodo]('/' + ruta + (metodo === 'post' ? '' : '/:id'), administrador, async (req, res) => {
        const db = await obtenerDb();
        const anterior = req.params.id && await db.collection(coleccion).findOne({ _id: identificador(req.params.id) });
        if (req.params.id && !anterior) throw error(404, 'El registro ya no está disponible.');
        const dato = await validar(db, coleccion, { ...anterior, ...req.body }, anterior, req.usuario);
        await indices(db, coleccion);
        if (!anterior && ['areasSEFIA', 'tematicas'].includes(coleccion)) {
            dato.codigo = await siguienteCodigo(db, coleccion);
            dato.codigoNormalizado = String(dato.codigo);
        }
        if (anterior) {
            if (coleccion === 'usuarios' && dato.contrasenaHash) dato.claveVersion = (anterior.claveVersion ?? 0) + 1;
            await db.collection(coleccion).updateOne({ _id: anterior._id }, { $set: dato });
            if (coleccion === 'usuarios' && anterior._id.equals(req.usuario._id) && dato.claveVersion != null) req.session.claveVersion = dato.claveVersion;
        } else {
            Object.assign(dato, { _id: new ObjectId(), creado: dato.actualizado });
            await db.collection(coleccion).insertOne(dato);
        }
        res.status(anterior ? 200 : 201).json(publico({ ...anterior, ...dato }));
    });
    router.delete('/' + ruta + '/:id', administrador, async (req, res) => {
        const db = await obtenerDb();
        const _id = identificador(req.params.id);
        if (coleccion === 'usuarios' && _id.equals(req.usuario._id)) throw error(409, 'No puede eliminar su propia cuenta.');
        await db.client.withSession(session => session.withTransaction(async () => {
            const registro = await db.collection(coleccion).findOneAndDelete({ _id }, { session });
            if (!registro) throw error(404, 'El registro ya no está disponible.');
            const referencias = [_id, String(_id), registro.codigo].filter(v => v != null);
            let consulta;
            if (coleccion === 'usuarios') consulta = { propietarioId: { $in: referencias } };
            else if (coleccion === 'areasSEFIA') consulta = { $or: [{ areaSefiaId: { $in: referencias } }, { areaSefia: { $in: referencias } }] };
            else if (coleccion === 'tematicas') consulta = { $or: [{ tematicaId: { $in: referencias } }, { tematica: { $in: referencias } }] };
            else consulta = { $or: ['carreraIds', 'carreras', 'carrera'].map(campo => ({ [campo]: { $in: referencias } })) };
            if (await db.collection('cursos').findOne(consulta, { session })) throw error(409, 'No se puede eliminar el registro porque tiene cursos asociados.');
            if (coleccion === 'carreras' && await db.collection('usuarios').findOne(consulta, { session })) throw error(409, 'No se puede eliminar la carrera porque tiene usuarios asociados.');
            if (coleccion === 'usuarios') {
                const escuelas = await db.collection('escuelas').find({}, { session }).toArray();
                if (escuelas.some(e => referencias.some(v => String(e.directorId) === String(v)) || normalizar(e.directorAsociado) === nombreCompleto(registro))) throw error(409, 'No se puede eliminar el usuario porque es director de una escuela.');
                await db.collection('recuperaciones').deleteOne({ _id }, { session });
            }
        }));
        res.sendStatus(204);
    });
}
module.exports = { router, validar, indices, siguienteCodigo };
