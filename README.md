# Sistema de Gestión Curricular — CENFOTEC

Proyecto Integrador 1 de la Universidad CENFOTEC. La aplicación permite gestionar cursos y sus catálogos según el rol del usuario. Un servidor Express sirve las pantallas y la API; los datos se guardan en MongoDB Atlas, en la base `sgc`.

## Ejecutar en Windows

Necesita Git, Node.js (se recomienda 22 LTS o posterior) y acceso a la base del proyecto desde su IP. Si ya tiene el repositorio, abra una terminal en su carpeta principal y comience en el paso 2.

1. Clone el repositorio y entre en la carpeta:

   ```powershell
   git clone https://github.com/Gabriel96-G/Proyecto-Integrador-1.git
   cd Proyecto-Integrador-1
   ```

2. Instale las dependencias del backend. Repita este paso si cambia el archivo de dependencias después de actualizar el proyecto:

   ```powershell
   npm.cmd ci --prefix backend
   ```

3. Configure `MONGODB_URI` y `SESSION_SECRET` con los valores de desarrollo del equipo. El comando del paso 4 carga `backend/.env`. Si necesita guardar claves propias, siga la [configuración del backend](backend/README.md#configuración-local); no incluya secretos en un commit.

4. Desde la raíz, inicie el servidor y deje abierta esa terminal:

   ```powershell
   node --env-file=backend/.env backend/src/app.js
   ```

5. Abra [Iniciar sesión](http://127.0.0.1:4000/pages/login.html). El puerto predeterminado es 4000. Use una cuenta activa de la aplicación; el usuario de Atlas solo sirve para conectar el backend con la base. No necesita Live Server ni un segundo servidor en el puerto 3000.

## Cuenta de prueba

Para probar las funciones de administración, abra [Iniciar sesión](http://127.0.0.1:4000/pages/login.html) y use la cuenta de demostración:

- **Correo institucional:** `prueba@ucenfotec.ac.cr`
- **Contraseña inicial:** el valor de `SGC_ADMIN_CONTRASENA` que se utilizó al crear la cuenta.
- **Rol:** administrador.
- **Estado:** activo.

Si el equipo cambió la contraseña, use la nueva. Modificar la variable o volver a ejecutar el script de preparación no cambia la clave de una cuenta existente. Si desconoce la contraseña vigente, siga los pasos de [recuperación en la terminal](backend/README.md#demostración-local-sin-smtp); la cuenta de prueba no tiene buzón.

## Guías del equipo

- [Preparar la base y la cuenta administradora](backend/README.md#preparar-la-base-y-la-cuenta-administradora): para una instalación nueva. No hay que hacerlo en cada arranque.
- [Cambiar o recuperar una contraseña](backend/README.md#cambio-y-recuperación-de-contraseña): envío por correo y prueba en la terminal con la cuenta de demostración.
- [Probar las sugerencias de Gemini](backend/README.md#sugerencias-de-descripción-con-gemini-hu-57): mejorar descripciones de cursos, estados del curso o niveles de complejidad.
- [Rutas de cursos y catálogos](backend/README.md#cursos-en-mongodb-atlas): operaciones de consulta y administración.

## Organización

- `frontend/src/`: Páginas HTML, Bootstrap, estilos, imágenes y JavaScript del navegador.
- `backend/src/`: Servidor Express, rutas, sesiones, conexión con MongoDB y servicio de Gemini.
- `backend/scripts/`: Preparación de la base y creación inicial del administrador.
- `documentacion/`: Diseño, requisitos y verificación de historias de usuario.

**Equipo:** Alejandro Gabriel Medrano Ruiz, Aylin Salazar Delgado y Daniel García Monge.
