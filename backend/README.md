# API del Sistema de Gestión Curricular

Servidor compartido del equipo. Los usuarios, los cursos y los catálogos se guardan en MongoDB Atlas. Las sesiones activas se mantienen en la memoria del servidor.

## Configuración local

Ejecute los comandos de esta guía **desde la raíz del repositorio**. Para instalar dependencias y abrir el proyecto por primera vez, siga el [README principal](../README.md#ejecutar-en-windows).

**Para iniciar la aplicación:**

- `MONGODB_URI`: dirección de conexión a MongoDB Atlas. Autorice en Atlas la IP del equipo que ejecuta Node. El servidor utiliza la base `sgc`.
- `SESSION_SECRET`: clave que utiliza el servidor para firmar la cookie de sesión.
- `PORT` (opcional): puerto del servidor. Si no lo define, se utiliza `4000`.

**Para las sugerencias de Gemini:** configure `GEMINI_API_KEY` y `GEMINI_MODELO`. Solo se necesitan al solicitar una sugerencia.

**Para enviar códigos por correo:**

- `SMTP_HOST` y `MAIL_FROM`: servidor de correo y dirección del remitente.
- `SMTP_PORT` y `SMTP_SECURE`: utilice los valores de su proveedor. El puerto predeterminado es `587`; si la conexión requiere TLS desde el inicio, use el puerto indicado y `SMTP_SECURE=true`.
- `SMTP_USER` y `SMTP_PASS`: credenciales de envío, si el proveedor exige autenticación.

**Para mostrar el código en la terminal:** consulte la [demostración local sin SMTP](#demostración-local-sin-smtp), que explica cómo activar `NODE_ENV` y `SGC_RECUPERACION_TERMINAL`.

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

## Cambio y recuperación de contraseña

**Con sesión abierta:** en **Inicio → Cambiar contraseña**, ingrese la clave actual y la nueva dos veces. La nueva debe tener de 8 a 15 caracteres, con mayúscula, minúscula y número, sin espacios. El cambio se guarda en MongoDB; su sesión actual sigue abierta y las anteriores dejan de ser válidas.

**Sin sesión, por correo:** abra [¿Olvidó su contraseña?](http://127.0.0.1:4000/pages/recuperar-contrasena.html), ingrese el correo registrado y solicite el código. Para recibirlo, la cuenta debe estar activa, el buzón debe existir y el backend debe tener SMTP configurado. Escriba el código y confirme la nueva clave. Solicitar el código no cambia la contraseña; al completar el restablecimiento hay que volver a iniciar sesión.

### Demostración local sin SMTP

Este modo sirve únicamente para `prueba@ucenfotec.ac.cr` y solicitudes desde la misma computadora. Requiere la versión que incluye el cambio de recuperación por terminal. Los demás usuarios siguen el flujo por correo.

1. Detenga la API anterior con **Ctrl+C**. Desde la raíz, inicie la API en la misma terminal de PowerShell donde define las dos variables:

   ```powershell
   $env:NODE_ENV = "development"
   $env:SGC_RECUPERACION_TERMINAL = "1"
   node --env-file=backend/.env backend/src/app.js
   ```

   La primera línea selecciona desarrollo, la segunda habilita la entrega local del código y la tercera inicia el servidor. Si usa también `backend/.env.local`, agregue el segundo `--env-file` al comando como se muestra arriba.

2. En **¿Olvidó su contraseña?**, solicite el código para `prueba@ucenfotec.ac.cr`. Busque **[SGC local]** en la terminal de Node. Copie esos seis dígitos al formulario. El código vence en **10 minutos**, es de un solo uso y permite hasta **5 intentos**. Para obtener otro, espere al menos **un minuto**.
3. Confirme la nueva contraseña solo si desea cambiarla para todo el equipo. Para volver al modo habitual, detenga la API y iníciela desde una terminal nueva sin definir esas dos variables.

- **Cambiar con sesión activa:** `POST /api/auth/cambiar-contrasena`
- **Solicitar el código:** `POST /api/auth/recuperar`
- **Confirmar el código y guardar la nueva clave:** `POST /api/auth/restablecer`

## Sugerencias de descripción con Gemini (HU-57)

Configure `GEMINI_API_KEY` y `GEMINI_MODELO` en el backend con los valores del laboratorio 16 y reinicie la API. El navegador llama a `POST /api/sugerencias`; solo el backend consulta a Gemini.

- **Cursos:** Administración, Desarrollo Curricular y Dirección pueden solicitar sugerencias para la descripción corta (hasta 250 caracteres), la metadescripción (hasta 155) y la descripción larga (hasta 2000 para este servicio).
- **Estados del curso y Niveles de complejidad:** solo Administración puede solicitar sugerencias para sus descripciones.

Para probarlo, abra el formulario con uno de los roles permitidos, escriba un texto y elija **Sugerir mejora**. Compruebe que la propuesta aparece sin reemplazar el original. **Descartar** conserva el texto; solicite otra propuesta y elija **Usar sugerencia** para copiarla al campo correspondiente. El registro solo cambia al guardarlo con el botón habitual del formulario.

Compruebe también que, ante un error del servicio o falta de respuesta, aparece un aviso y se conserva el texto original. Para verificar el caso de servicio sin configurar, reinicie la API local sin una de las variables de Gemini, solicite una sugerencia y luego restaure la configuración.

## Si algo no funciona

- **El login no abre:** Deje Node corriendo y use el puerto que indica la terminal.
- **«El servidor no tiene configurada la sesión»:** Revise que el proceso haya cargado `SESSION_SECRET` y reinícielo.
- **`MongoServerSelectionError`:** Verifique la IP autorizada en Atlas, la conexión de red y que `MONGODB_URI` apunte al clúster correcto.
- **«Correo o contraseña incorrectos»:** La cuenta de la aplicación debe estar activa y su clave debe coincidir con la guardada en MongoDB. Cambiar el archivo de entorno no restablece esa clave.
- **No aparece el código en la terminal:** Verifique la cuenta de prueba, que la API se inició con ambas variables y que ya pasó un minuto desde la última solicitud.
