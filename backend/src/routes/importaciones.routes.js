const { Router, raw } = require('express');
const ExcelJS = require('exceljs');
const { parse } = require('csv-parse/sync');
const { obtenerDb } = require('../db');
const { exigirUsuario } = require('../usuario-autenticado');
const { administrador, error, normalizar } = require('../seguridad-cuentas');
const { validar, indices, siguienteCodigo } = require('./administracion.routes');
const { asegurarIndicesCatalogo } = require('../controllers/catalogos-referenciados');
const router = Router();
const catalogos = {
    'areas-sefia': { coleccion: 'areasSEFIA', columnas: ['nombre', 'descripcion'], obligatorias: ['nombre'] },
    tematicas: { coleccion: 'tematicas', columnas: ['nombre', 'descripcion'], obligatorias: ['nombre'] },
    'casas-certificadoras': { coleccion: 'casasCertificadoras', columnas: ['codigo', 'nombre'], obligatorias: ['codigo', 'nombre'] },
    'estados-curso': { columnas: ['codigo', 'nombre', 'descripcion'], obligatorias: ['codigo', 'nombre', 'descripcion'],
        controlador: require('../controllers/estados-curso.controller') },
    'niveles-complejidad': { columnas: ['codigo', 'nombre', 'descripcion'], obligatorias: ['codigo', 'nombre', 'descripcion'],
        controlador: require('../controllers/niveles-complejidad.controller') },
    metodologias: { columnas: ['codigo', 'nombre', 'descripcion'], obligatorias: ['codigo', 'nombre', 'descripcion'],
        controlador: require('../controllers/metodologias.controller') }
};
const maximoFilas = 500;

async function leerArchivo(contenido, nombre) {
    if (!Buffer.isBuffer(contenido) || !contenido.length) throw error(400, 'Seleccione un archivo CSV o XLSX con datos.');
    let filas;
    try {
        if (/\.csv$/i.test(nombre)) {
            const texto = new TextDecoder('utf-8', { fatal: true }).decode(contenido);
            const encabezado = texto.split(/\r\n|\n|\r/).find(linea => linea.trim()) || '';
            const delimitador = encabezado.includes(';') ? ';' : ',';
            let lineaAnterior = 0;
            let vaciasAnteriores = 0;
            filas = parse(texto, { bom: true, delimiter: delimitador, trim: true,
                skip_empty_lines: true, relax_column_count: true, max_record_size: 10000, info: true })
                .map(({ record, info }) => {
                    // Conservar la línea inicial, incluidas las vacías y las celdas multilínea.
                    const numero = lineaAnterior + 1 + info.empty_lines - vaciasAnteriores;
                    lineaAnterior = info.lines;
                    vaciasAnteriores = info.empty_lines;
                    return { numero, valores: record };
                });
        } else if (/\.xlsx$/i.test(nombre)) {
            const libro = new ExcelJS.Workbook();
            await libro.xlsx.load(contenido);
            const hojas = libro.worksheets.filter(hoja => hoja.actualRowCount > 0);
            if (hojas.length !== 1) throw error(400, 'El archivo Excel debe tener una sola hoja con datos.');
            const hoja = hojas[0];
            if (hoja.rowCount > maximoFilas + 1 || hoja.columnCount > 3) throw error(400, 'El archivo excede las filas o columnas permitidas.');
            filas = Array.from({ length: hoja.rowCount }, (_, i) => {
                const fila = hoja.getRow(i + 1);
                const valores = Array.from({ length: hoja.columnCount }, (_, j) => {
                    const valor = fila.getCell(j + 1).value;
                    // Las fórmulas y otros objetos no se interpretan como datos del catálogo.
                    return valor == null ? '' : typeof valor === 'string' || typeof valor === 'number' ? String(valor).trim() : null;
                });
                return { numero: i + 1, valores };
            });
        } else throw error(400, 'Seleccione un archivo CSV o XLSX con datos.');
    } catch (e) {
        if (e.status) throw e;
        throw error(400, 'No se pudo leer el archivo. Use CSV en UTF-8 o Excel XLSX válido.');
    }
    if (filas.length < 2) throw error(400, 'El archivo debe incluir encabezados y al menos una fila de datos.');
    if (filas.length > maximoFilas + 1) throw error(400, 'El archivo excede las filas o columnas permitidas.');
    return filas;
}

async function guardarCasa(db, entrada) {
    const campos = {};
    if (!/^\d+$/.test(entrada.codigo)) campos.codigo = 'Ingrese un código numérico válido.';
    if (!entrada.nombre || entrada.nombre.length > 150) campos.nombre = 'Ingrese un valor válido de hasta 150 caracteres.';
    if (Object.keys(campos).length) throw error(400, 'Revise los campos señalados. No se guardaron cambios.', campos);
    const codigoNormalizado = entrada.codigo.replace(/^0+(?=\d)/, '');
    const nombreNormalizado = entrada.nombre.replace(/\s+/g, ' ').toLocaleLowerCase('es');
    const coleccion = db.collection('casasCertificadoras');
    const anteriores = await coleccion.find({}, { projection: { codigo: 1, nombre: 1 } }).toArray();
    if (anteriores.some(r => String(r.codigo).replace(/^0+(?=\d)/, '') === codigoNormalizado)) throw error(409, 'Este código ya está registrado.');
    if (anteriores.some(r => r.nombre.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es') === nombreNormalizado)) throw error(409, 'Este nombre ya está registrado.');
    await asegurarIndicesCatalogo(coleccion);
    const ahora = new Date();
    await coleccion.insertOne({ ...entrada, codigoNormalizado, nombreNormalizado, creado: ahora, actualizado: ahora });
}

router.post('/:catalogo', exigirUsuario, administrador, raw({ type: 'application/octet-stream', limit: '2mb' }), async (req, res) => {
    if (!Object.hasOwn(catalogos, req.params.catalogo)) throw error(404, 'Seleccione un catálogo disponible.');
    const esquema = catalogos[req.params.catalogo];
    const coleccion = esquema.coleccion;
    const filas = await leerArchivo(req.body, String(req.query.archivo || ''));
    const casas = coleccion === 'casasCertificadoras';
    const columnas = filas[0].valores.map(c => normalizar(c));
    if (columnas.some(c => !esquema.columnas.includes(c)) || new Set(columnas).size !== columnas.length ||
        esquema.obligatorias.some(c => !columnas.includes(c))) {
        throw error(400, 'Los encabezados no corresponden al catálogo seleccionado. Revise la plantilla.');
    }
    const db = await obtenerDb();
    const rechazados = [];
    let insertados = 0;
    for (const { numero, valores: fila } of filas.slice(1)) {
        if (fila.every(c => c === '')) continue;
        try {
            if (fila.length !== columnas.length || fila.some(c => c === null)) throw error(400, 'La fila contiene columnas inválidas o fórmulas.');
            const entrada = Object.fromEntries(columnas.map((campo, i) => [campo, fila[i]]));
            if (esquema.controlador) {
                const resultado = await esquema.controlador.guardarRegistro(entrada, undefined, db);
                if (resultado.status >= 400) {
                    const { mensaje, campo } = resultado.body;
                    throw error(resultado.status, mensaje, campo ? { [campo]: mensaje } : undefined);
                }
            } else if (casas) await guardarCasa(db, entrada);
            else {
                const dato = await validar(db, coleccion, entrada);
                await indices(db, coleccion);
                dato.codigo = await siguienteCodigo(db, coleccion);
                dato.codigoNormalizado = String(dato.codigo);
                dato.creado = dato.actualizado;
                await db.collection(coleccion).insertOne(dato);
            }
            insertados++;
        } catch (e) {
            if (!e.status && e.code !== 11000) throw e;
            rechazados.push({ fila: numero, mensaje: e.code === 11000 ? 'Este valor ya está registrado.' : e.message, campos: e.campos });
        }
    }
    res.json({ insertados, rechazados });
});
module.exports = router;
