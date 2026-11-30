# Sistema de Gestión Curricular — CENFOTEC

Proyecto académico de Proyecto Integrador 1, Universidad CENFOTEC.

## Equipo

- Alejandro Gabriel Medrano Ruiz
- Aylin Salazar Delgado
- Daniel García Monge

## Organización

- frontend/src: páginas, Bootstrap, estilos y JavaScript.
- backend/src: servidor Express, sesión y conexión compartida a MongoDB.
- documentacion: diseño, requisitos y verificación de historias.

## Ejecutar

Instale las dependencias con npm ci --prefix backend. Configure MONGODB_URI y SESSION_SECRET en el entorno del proceso y ejecute npm start --prefix backend.
La aplicación se abre desde http://127.0.0.1:4000/pages/login.html para compartir la cookie de sesión.
Las credenciales de Atlas son independientes de las cuentas de la aplicación y deben mantenerse fuera del repositorio.

La API utiliza backend/src/db.js, la base sgc y la sesión de /api/sesion del equipo.
Usuarios, carreras, áreas SEFIA y temáticas se integran con Cursos y Metodologías mediante los mismos ObjectId y la cookie sgc.sid.
Las contraseñas de la aplicación utilizan Argon2id.

La inicialización existente del equipo se documenta en backend/README.md. Esta entrega no ejecuta ni vuelve a poblar automáticamente la base compartida.
Las migraciones de los otros catálogos se conservan en los PR de sus responsables; esta entrega cubre los módulos asignados en HU-I2-21.
