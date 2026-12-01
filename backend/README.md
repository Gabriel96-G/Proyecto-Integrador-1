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
