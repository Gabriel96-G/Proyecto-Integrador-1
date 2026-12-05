# API del Sistema de Gestión Curricular

Servidor compartido del equipo. Cursos, sesiones y los catálogos migrados usan MongoDB Atlas.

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

## Escuelas, estados del curso y niveles de complejidad

Estos catálogos se guardan en las colecciones `escuelas`, `estadosCurso` y `nivelesComplejidad` de la base `sgc`. Las rutas requieren una sesión activa con rol `administrador`.

| Catálogo | Ruta base |
|---|---|
| Escuelas | `/api/escuelas` |
| Estados del curso | `/api/estados-curso` |
| Niveles de complejidad | `/api/niveles-complejidad` |

Cada ruta base ofrece las siguientes operaciones:

| Operación | Método | Ruta |
|---|---|---|
| Listar | GET | `/api/{catalogo}` |
| Consultar uno | GET | `/api/{catalogo}/:id` |
| Registrar | POST | `/api/{catalogo}` |
| Modificar | PUT | `/api/{catalogo}/:id` |
| Eliminar | DELETE | `/api/{catalogo}/:id` |

La API rechaza códigos o nombres repetidos. También conserva escuelas, estados y niveles asociados con carreras o cursos, e impide eliminar los estados y niveles iniciales del sistema.

El archivo `pruebas.http` permite ejecutar las peticiones desde la extensión REST Client de VS Code.

## Usuarios, carreras, áreas SEFIA y temáticas

Estas rutas usan obtenerDb del mismo servidor, la base sgc, los ObjectId y la sesión de /api/sesion. No requieren otra conexión ni otro sistema de autenticación. Usuarios conserva Argon2id, como el inicio de sesión de Cursos.

GET y POST: /api/usuarios, /api/carreras, /api/areas-sefia y /api/tematicas. PATCH /:id modifica un registro; PUT se conserva como alias. DELETE /:id permite eliminar usuarios, carreras y áreas si sus asociaciones lo permiten. Los errores incluyen mensaje y campos para señalar el dato inválido. Los códigos de áreas y temáticas se asignan en el servidor.

Las pantallas se abren desde http://127.0.0.1:4000/pages/login.html para compartir la cookie del servidor. Una cuenta de base de datos de Atlas no es una cuenta de usuario de la aplicación.

## Cambio y recuperación de contraseña

POST /api/auth/cambiar-contrasena recibe contrasenaActual y nuevaContrasena con la sesión activa. POST /api/auth/recuperar recibe correo. POST /api/auth/restablecer recibe correo, codigo y nuevaContrasena.

El código vence en 10 minutos, tiene cinco intentos y se consume una vez. Un cambio de contraseña conserva la sesión actual; una recuperación invalida las sesiones anteriores mediante la versión de credenciales.

Configure SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS y MAIL_FROM en el entorno. No guarde credenciales en archivos del repositorio. El sistema informa si el correo no está configurado, sin simular el envío.

### Sugerencias de descripción con Gemini (HU-57)

Como en el laboratorio 16, el frontend llama a `POST /api/sugerencias` y únicamente el
backend consulta a Gemini. Administración puede solicitar sugerencias para las descripciones
de Estados del curso y Niveles de complejidad. Usar una sugerencia modifica el formulario;
el registro se guarda con el botón habitual. Descartarla o recibir un error conserva el texto.

Desde la raíz, ejecute `npm.cmd ci --prefix backend`. Cree `backend/.env.local` (ignorado
por Git) y defina `GEMINI_API_KEY` y `GEMINI_MODELO` con los valores que funcionan en el
laboratorio de biblioteca. Conserve las variables existentes de sesión y MongoDB en `backend/.env`.
Inicie desde la raíz con:

```powershell
node --env-file=backend/.env --env-file=backend/.env.local backend/src/app.js
```
