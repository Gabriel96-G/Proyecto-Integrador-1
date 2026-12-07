# API del Sistema de Gestión Curricular

Servidor compartido del equipo. Los usuarios, los cursos y los catálogos se guardan en MongoDB Atlas. Las sesiones activas se mantienen en la memoria del servidor.

## Configuración local

Ejecute los comandos de esta guía **desde la raíz del repositorio**. Para instalar dependencias y abrir el proyecto por primera vez, siga el [README principal](../README.md#ejecutar-en-windows).

**Para iniciar la aplicación:**

- `MONGODB_URI`: dirección de conexión a MongoDB Atlas. Autorice en Atlas la IP del equipo que ejecuta Node. El servidor utiliza la base `sgc`.
- `SESSION_SECRET`: clave que utiliza el servidor para firmar la cookie de sesión.
- `PORT` (opcional): puerto del servidor. Si no lo define, se utiliza `4000`.

**Para las sugerencias de Gemini:** configure `GEMINI_API_KEY` y `GEMINI_MODELO`. Solo se necesitan al solicitar una sugerencia.

**Para recuperar contraseñas:** los códigos se muestran directamente en la terminal del servidor durante la ejecución local. No se requiere configurar SMTP ni variables adicionales.

El comando habitual carga `backend/.env`. Como ese archivo está versionado, use variables de PowerShell o `backend/.env.local` (ignorado por Git) para sus claves privadas. Si usa ambos archivos, incluya el segundo al arrancar:

```powershell
node --env-file=backend/.env --env-file=backend/.env.local backend/src/app.js
```

Reinicie Node después de cambiar la configuración. Con el servidor activo, [la página de la API](http://127.0.0.1:4000/api) debe devolver un mensaje de funcionamiento. Eso comprueba Express; el inicio de sesión prueba además el acceso a MongoDB.

## Preparar la base y la cuenta administradora

Para preparar una base nueva o verificar los índices y los catálogos iniciales:

```powershell
node --env-file=backend/.env backend/scripts/preparar-sgc.js
```

Si su conexión está en `backend/.env.local`, agregue el segundo `--env-file` antes de la ruta del script. Para crear un administrador inicial, defina también `SGC_ADMIN_CORREO`, `SGC_ADMIN_NOMBRE`, `SGC_ADMIN_IDENTIFICACION` y `SGC_ADMIN_CONTRASENA` (12 a 256 caracteres). Si el administrador ya existe y está activo, el script **no cambia su contraseña**. Para recuperar la cuenta, use el formulario; si elimina el usuario y lo crea de nuevo, tendrá otro identificador.

## Cursos en MongoDB Atlas

Las consultas, los borradores y las ediciones se guardan en `sgc.cursos`. Para que un director pueda guardar cursos, la escuela debe tener `codigo`, `nombre` y el `ObjectId` del usuario en `directorId`. Puede comprobar los registros en Atlas: **Data Explorer → sgc → cursos**.

- **Listar y filtrar:** `GET /api/cursos`.
- **Consultar:** `GET /api/cursos/:id`.
- **Registrar o crear borrador:** `POST /api/cursos`.
- **Modificar o guardar borrador:** `PATCH /api/cursos/:id`.
- **Consultar opciones del formulario:** `GET /api/cursos/catalogos`.

Las rutas de Cursos requieren una sesión activa. Para guardar un borrador, envíe `borrador: true` junto con los datos del curso.

## Notificaciones internas del flujo de aprobación (HU-59)

La campana de la cabecera sustituye los avisos de Inicio. Desarrollo Curricular recibe avisos de los cursos enviados a revisión; el director asociado a la escuela y Vicerrectoría reciben avisos cuando se aprueba un curso. Los avisos se guardan en la colección `notificaciones` de MongoDB Atlas y se consultan solo para el destinatario autenticado. No se requiere SMTP.

Los avisos sin leer muestran un indicador y se actualizan al abrir la campana, recuperar el foco de la página o cada 10 segundos con la página visible. Al seleccionar un aviso vigente, el servidor registra la primera lectura y permite abrir el detalle del curso. Las lecturas posteriores conservan el aviso en el historial sin redirigir. Si un curso ya fue aprobado sin que se abriera el aviso de revisión, ese aviso deja de mostrarse; los registros previos permanecen almacenados. La campana muestra hasta 50 avisos accesibles, priorizando los no leídos.

- **Consultar avisos:** `GET /api/notificaciones`.
- **Marcar como leído:** `PATCH /api/notificaciones/:id/leer`.

## Escuelas, estados del curso y niveles de complejidad

Estos catálogos se guardan en las colecciones `escuelas`, `estadosCurso` y `nivelesComplejidad` de la base `sgc`. Las rutas requieren una sesión activa con rol `administrador`.

- **Escuelas:** `/api/escuelas`
- **Estados del curso:** `/api/estados-curso`
- **Niveles de complejidad:** `/api/niveles-complejidad`

Cada ruta base ofrece las siguientes operaciones:

- **Listar:** `GET /api/{catalogo}`.
- **Consultar uno:** `GET /api/{catalogo}/:id`.
- **Registrar:** `POST /api/{catalogo}`.
- **Modificar:** `PUT /api/{catalogo}/:id`.
- **Eliminar:** `DELETE /api/{catalogo}/:id`.

La API rechaza códigos o nombres repetidos. También conserva escuelas, estados y niveles asociados con carreras o cursos, e impide eliminar los estados y niveles iniciales del sistema.

El archivo `pruebas.http` permite ejecutar las peticiones desde la extensión REST Client de VS Code.

## Usuarios, carreras, áreas SEFIA y temáticas

Estas rutas usan obtenerDb del mismo servidor, la base sgc, los ObjectId y la sesión de /api/sesion. No requieren otra conexión ni otro sistema de autenticación. Usuarios conserva Argon2id, como el inicio de sesión de Cursos.

GET y POST: /api/usuarios, /api/carreras, /api/areas-sefia y /api/tematicas. PATCH /:id modifica un registro; PUT se conserva como alias. DELETE /:id permite eliminar usuarios, carreras y áreas si sus asociaciones lo permiten. Los errores incluyen mensaje y campos para señalar el dato inválido. Los códigos de áreas y temáticas se asignan en el servidor.

Las pantallas se abren desde http://127.0.0.1:4000/pages/login.html para compartir la cookie del servidor. Una cuenta de base de datos de Atlas no es una cuenta de usuario de la aplicación.

## Importación masiva de catálogos (HU-53)

Con una sesión de Administración, abra el catálogo y seleccione **Importar desde archivo**. Descargue su plantilla CSV o prepare un XLSX con una sola hoja de datos. Los encabezados son:

- **Áreas SEFIA y Temáticas:** `nombre,descripcion` (descripción opcional; código automático).
- **Casas certificadoras:** `codigo,nombre` (código numérico).
- **Estados del curso:** `codigo,nombre,descripcion` (código con letras, números y guiones).
- **Niveles de complejidad y Metodologías de aprendizaje:** `codigo,nombre,descripcion` (código numérico).

Los registros válidos se guardan en MongoDB Atlas y las filas rechazadas se informan al finalizar. Se aceptan hasta 500 filas de datos y 2 MB, CSV en UTF-8 con coma o punto y coma, o XLSX sin fórmulas. No se importan escuelas, carreras, usuarios ni cursos desde este módulo.

## Cambio y recuperación de contraseña

**Con sesión abierta:** en **Inicio → Cambiar contraseña**, ingrese la clave actual y la nueva dos veces. La nueva debe tener de 8 a 15 caracteres, con mayúscula, minúscula y número, sin espacios. El cambio se guarda en MongoDB; su sesión actual sigue abierta y las anteriores dejan de ser válidas.

### Demostración local sin SMTP

La recuperación de contraseña está disponible para todos los usuarios activos durante la ejecución local del proyecto. No requiere configurar SMTP ni activar variables adicionales.

1. Inicie el servidor normalmente:

   ```powershell
   node --env-file=backend/.env backend/src/app.js
   ```

2. En **¿Olvidó su contraseña?**, ingrese el correo del usuario registrado y solicite el código.
3. Consulte el código de seis dígitos identificado con **[SGC]** en la terminal de Node.
4. Introduzca el código y confirme la nueva contraseña.
5. Inicie sesión con la nueva contraseña.

El código vence en **10 minutos**, es de un solo uso y permite hasta **5 intentos**. Para obtener otro, espere al menos **un minuto**.

Esta modalidad está destinada a pruebas locales con cuentas de prueba y no está habilitada en producción para solicitar códigos. Recuerde que los cambios de contraseña en la base compartida afectan a todos los integrantes que utilicen esa cuenta.

- **Cambiar con sesión activa:** `POST /api/auth/cambiar-contrasena`
- **Solicitar el código:** `POST /api/auth/recuperar`
- **Confirmar el código y guardar la nueva clave:** `POST /api/auth/restablecer`

## Sugerencias de descripción con Gemini (HU-57)

Configure `GEMINI_API_KEY` y `GEMINI_MODELO` en el backend con los valores del laboratorio 16 y reinicie la API. El navegador llama a `POST /api/sugerencias`; solo el backend consulta a Gemini.

- **Cursos:** Administración, Desarrollo Curricular y Dirección pueden solicitar sugerencias para la descripción corta (hasta 250 caracteres), la metadescripción (hasta 155), la descripción larga, la competencia, las capacidades específicas, los requisitos indispensables, los requisitos deseables, el perfil de ingreso, el perfil de salida y la metadata descriptiva (hasta 2000 caracteres para cada uno de estos últimos campos).
- **Estados del curso, Niveles de complejidad, Áreas SEFIA, Temáticas y Metodologías de aprendizaje:** solo Administración puede solicitar sugerencias para sus descripciones, con un límite de 2000 caracteres para el servicio.

Para probarlo, abra el formulario con uno de los roles permitidos, escriba un texto y elija **Sugerir mejora**. Compruebe que la propuesta aparece sin reemplazar el original. **Descartar** conserva el texto; solicite otra propuesta y elija **Usar sugerencia** para copiarla al campo correspondiente. El registro solo cambia al guardarlo con el botón habitual del formulario.

Compruebe también que, ante un error del servicio o falta de respuesta, aparece un aviso y se conserva el texto original. Para verificar el caso de servicio sin configurar, reinicie la API local sin una de las variables de Gemini, solicite una sugerencia y luego restaure la configuración.

## Si algo no funciona

- **El login no abre:** Deje Node corriendo y use el puerto que indica la terminal.
- **«El servidor no tiene configurada la sesión»:** Revise que el proceso haya cargado `SESSION_SECRET` y reinícielo.
- **`MongoServerSelectionError`:** Verifique la IP autorizada en Atlas, la conexión de red y que `MONGODB_URI` apunte al clúster correcto.
- **«Correo o contraseña incorrectos»:** La cuenta de la aplicación debe estar activa y su clave debe coincidir con la guardada en MongoDB. Cambiar el archivo de entorno no restablece esa clave.
- **No aparece el código en la terminal:** Verifique que el usuario esté registrado y activo, que la aplicación se ejecute localmente, que no esté en modo producción y que haya transcurrido al menos un minuto desde la última solicitud.