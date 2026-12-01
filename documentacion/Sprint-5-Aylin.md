# Sprint 5 — usuarios y catálogos

La implementación utiliza la API compartida del PR #89, que incluye Cursos del PR #88.
Todas las rutas usan la conexión de backend/src/db.js a la base sgc, la sesión sgc.sid de /api/sesion, Argon2id y ObjectId.

| Historia | Alcance |
|---|---|
| SGCS-149 / HU-I2-02 | Registro de cuentas sin foto, validación de clave, duplicados, listado, búsqueda y modificación de rol y estado. |
| SGCS-168 / HU-I2-21 | Persistencia de usuarios, carreras con escuelaId, áreas SEFIA y temáticas; integración con los selectores de Cursos. |
| SGCS-92 / HU-32 | Eliminación de áreas libres y rechazo de áreas relacionadas con cursos, incluidos borradores. |
| SGCS-158 / HU-I2-12 | Cambio de contraseña y recuperación con un código SMTP temporal de un solo uso. |

## Compatibilidad con el equipo

- Se reutilizan obtenerDb, exigirUsuario y la cookie de sesión del servidor existente.
- Los registros existentes con ObjectId y contrasenaHash Argon2id se conservan.
- Los catálogos se consultan desde MongoDB; la caché de las pantallas dura únicamente esa página.
- Carreras guarda escuelaId como ObjectId y expone escuela al formulario existente.
- Los cursos conservan escuelaId, carreraIds, areaSefiaId y tematicaId, como define la API del equipo.
- Las escrituras de Cursos y las bajas de catálogos coordinan sus referencias mediante transacciones.
- No se añaden otra base, otra conexión ni otra sesión para estos módulos.

## Entorno compartido

Atlas respondió correctamente a una comprobación de conexión sin escrituras.
El correo real requiere la configuración SMTP del equipo.
La migración de endpoints ajenos al alcance anterior se conserva a cargo de sus respectivos PR.
