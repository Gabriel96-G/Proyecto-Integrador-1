# API del Sistema de Gestión Curricular

Servidor compartido del equipo. Por ahora conserva la información en memoria, por lo que los datos se reinician al detener el servidor. La conexión con MongoDB se agregará después sin cambiar las rutas del frontend.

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

## Estados del curso

| Operación | Método | Ruta |
|---|---|---|
| Listar | GET | `/api/estados-curso` |
| Consultar uno | GET | `/api/estados-curso/:id` |
| Registrar | POST | `/api/estados-curso` |
| Modificar | PUT | `/api/estados-curso/:id` |
| Eliminar | DELETE | `/api/estados-curso/:id` |

El archivo `pruebas.http` permite ejecutar las peticiones desde la extensión REST Client de VS Code.
