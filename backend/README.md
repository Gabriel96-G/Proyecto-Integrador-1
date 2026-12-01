# API del Sistema de Gestión Curricular

Servidor compartido del equipo. El módulo Cursos y sus sesiones usan MongoDB Atlas. Los endpoints originales de Escuelas y Estados del curso conservan su almacenamiento en memoria.

## Requisitos

- Node.js 20 o superior.
- El frontend ejecutándose con Live Server en `http://127.0.0.1:5500` o `http://localhost:5500`.

## Ejecutar

```powershell
npm install
npm run dev
```

La API queda disponible en:

```text
http://127.0.0.1:4000/api
```

## Cursos en MongoDB Atlas

Desde la raíz del repositorio, instalá las dependencias con `npm ci --prefix backend`. Configurá `MONGODB_URI` y `SESSION_SECRET` en `backend/.env`.

Prepará las colecciones, los índices y los catálogos iniciales de `sgc`:

```powershell
node --env-file=backend/.env backend/scripts/preparar-sgc.js
```

Si la base está vacía, el mismo comando puede crear la cuenta administradora. Definí temporalmente `SGC_ADMIN_CORREO`, `SGC_ADMIN_NOMBRE`, `SGC_ADMIN_IDENTIFICACION` y `SGC_ADMIN_CONTRASENA` como variables de entorno. La contraseña debe tener al menos 12 caracteres y se guarda en MongoDB como hash Argon2id. También se necesita una escuela en `sgc.escuelas` con `codigo` y `nombre`. Para habilitar los guardados de un director, asociá su `ObjectId` como `directorId` de la escuela.

Arrancá el servidor desde la misma carpeta:

```powershell
node --env-file=backend/.env backend/src/app.js
```

Abrí `/pages/login.html` en el puerto que imprime Express. La consulta, el registro, los borradores y las ediciones de Cursos leen y escriben en `sgc.cursos`. Comprobá los registros en Atlas, en **Data Explorer → sgc → cursos**.

| Operación | Método | Ruta |
| --- | --- | --- |
| Listar y filtrar | GET | `/api/cursos` |
| Consultar | GET | `/api/cursos/:id` |
| Registrar o crear borrador | POST | `/api/cursos` |
| Modificar o guardar borrador | PATCH | `/api/cursos/:id` |
| Consultar opciones del formulario | GET | `/api/cursos/catalogos` |

Las rutas de Cursos requieren una sesión activa. Para guardar un borrador, enviá `borrador: true` junto con los datos del curso.

## Estados del curso

| Operación | Método | Ruta |
|---|---|---|
| Listar | GET | `/api/estados-curso` |
| Consultar uno | GET | `/api/estados-curso/:id` |
| Registrar | POST | `/api/estados-curso` |
| Modificar | PUT | `/api/estados-curso/:id` |
| Eliminar | DELETE | `/api/estados-curso/:id` |

El archivo `pruebas.http` permite ejecutar las peticiones desde la extensión REST Client de VS Code.

## HU-I2-02: usuarios y roles

Usuarios reutiliza obtenerDb, la base sgc, los ObjectId, Argon2id y la cookie de /api/sesion del mismo servidor. Las pantallas registran cuentas sin foto, buscan por nombre o correo y editan rol y estado. La API valida datos y rechaza correos e identificaciones duplicados, incluidos los registros anteriores sin campos normalizados.

Rutas: GET/POST /api/usuarios, GET/PATCH/PUT/DELETE /api/usuarios/:id. Se requiere una sesión administrativa. Los errores incluyen mensaje y campos para señalar el dato a corregir. npm test ejecuta las pruebas con MongoDB local aislado y navegador.

## HU-I2-21: catálogos institucionales

Carreras, áreas SEFIA y temáticas usan la conexión existente a sgc. Carreras conserva escuelaId como ObjectId y los cursos consumen carreraIds, areaSefiaId y tematicaId. Los formularios muestran el catálogo compartido y los datos persisten al recargar.

Rutas: GET/POST /api/carreras, /api/areas-sefia y /api/tematicas; GET/PATCH/PUT con /:id. HU-32 habilita DELETE /api/areas-sefia/:id: elimina un área libre con confirmación y rechaza con 409 las áreas asociadas a cursos. La baja se coordina mediante una transacción con las escrituras de Cursos. Las cuentas y las contraseñas conservan el formato y la sesión de la API del equipo.
