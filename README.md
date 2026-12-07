# Sistema de Gestión Curricular — CENFOTEC

Proyecto Integrador 1 de la Universidad CENFOTEC. La aplicación permite gestionar cursos y sus catálogos según el rol del usuario. Un servidor Express sirve las pantallas y la API; los datos se guardan en MongoDB Atlas, en la base `sgc`.

## Ejecutar en Windows

Necesita Git, Node.js (se recomienda 22 LTS o posterior), Visual Studio Code y acceso a la base del proyecto desde su IP. Si ya tiene el repositorio, abra una terminal en su carpeta principal y comience en el paso 2.

1. Clone el repositorio, entre en la carpeta y abra Visual Studio Code:

   ```powershell
   git clone https://github.com/Gabriel96-G/Proyecto-Integrador-1.git
   cd Proyecto-Integrador-1
   code .
   ```

2. Instale las dependencias del backend:

   ```powershell
   npm.cmd ci --prefix backend
   ```

3. Abra el archivo de configuración:

   ```powershell
   code backend/.env
   ```

   Configure las siguientes variables con los valores de desarrollo del equipo:

   ```dotenv
   MONGODB_URI=CADENA_DE_CONEXION
   SESSION_SECRET=CLAVE_SECRETA
   GEMINI_API_KEY=CLAVE_DE_GEMINI
   GEMINI_MODELO=MODELO_DE_GEMINI
   ```

   Verifique que la IP del equipo esté autorizada en MongoDB Atlas. Las variables de Gemini son necesarias para utilizar las sugerencias de inteligencia artificial.

   No incluya credenciales privadas en los commits. Para guardar claves propias, consulte la [configuración del backend](backend/README.md#configuración-local).

4. Desde la raíz, inicie el servidor y deje abierta esa terminal:

   ```powershell
   node --env-file=backend/.env backend/src/app.js
   ```

5. Abra [Iniciar sesión](http://127.0.0.1:4000/pages/login.html). El puerto predeterminado es 4000. Use una cuenta activa de la aplicación; el usuario de Atlas solo sirve para conectar el backend con la base.

   No necesita Live Server ni un segundo servidor en el puerto 3000.

## Cuenta de prueba

Para probar las funciones de administración, abra [Iniciar sesión](http://127.0.0.1:4000/pages/login.html) y use la cuenta de demostración:

- **Correo institucional:** `prueba@ucenfotec.ac.cr`
- **Contraseña inicial:** el valor de `SGC_ADMIN_CONTRASENA` que se utilizó al crear la cuenta.
- **Rol:** administrador.
- **Estado:** activo.

Si desconoce la contraseña vigente, seleccione **¿Olvidó su contraseña?** y solicite el código de recuperación. Durante la ejecución local, el código aparece directamente en la terminal del servidor, sin necesidad de configurar SMTP ni variables adicionales.

Esta modalidad está disponible para las cuentas activas en el entorno local de pruebas y no debe utilizarse en producción.

## Guías del equipo

- [Preparar la base y la cuenta administradora](backend/README.md#preparar-la-base-y-la-cuenta-administradora): para una instalación nueva de la base de datos. No hay que hacerlo en cada arranque.
- [Cambiar o recuperar una contraseña](backend/README.md#cambio-y-recuperación-de-contraseña): recuperación mediante códigos generados en la terminal durante las pruebas locales.
- [Probar las sugerencias de Gemini](backend/README.md#sugerencias-de-descripción-con-gemini-hu-57): mejorar textos de cursos, estados del curso, niveles de complejidad, áreas SEFIA, temáticas y metodologías de aprendizaje.
- [Rutas de cursos y catálogos](backend/README.md#cursos-en-mongodb-atlas): operaciones de consulta y administración.

## Organización

- `frontend/src/`: Páginas HTML, Bootstrap, estilos, imágenes y JavaScript del navegador.
- `backend/src/`: Servidor Express, rutas, sesiones, conexión con MongoDB y servicio de Gemini.
- `backend/scripts/`: Preparación de la base y creación inicial del administrador.
- `documentacion/`: Diseño, requisitos y verificación de historias de usuario.

**Equipo:** Alejandro Gabriel Medrano Ruiz, Aylin Salazar Delgado y Daniel García Monge.