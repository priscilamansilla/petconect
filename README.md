# PETCONECT

**Plataforma web para la adopción responsable de mascotas**

Trabajo práctico final de Plataformas de Desarrollo — Escuela Da Vinci

## Integrantes

- Antonella Capello
- Priscila Mansilla
- Juana Romero

## Sobre el proyecto

PETCONECT es una plataforma web para la gestión y adopción responsable de
mascotas. Conecta adoptantes con refugios y ofrece un sistema de compatibilidad
orientativo entre el perfil del adoptante y las características de cada animal
(esa compatibilidad no es determinante a la hora de resolver una solicitud).

El proyecto está dividido en dos aplicaciones independientes que se comunican
por HTTP:

- **`backend/`** — API REST en Node.js y Express. Es la única que accede a los
  datos y la que aplica las reglas de negocio y los permisos.
- **`frontend/`** — aplicación React. No guarda datos propios: todo lo que
  muestra se lo pide a la API.

## Roles

- **Adoptante**: explora el catálogo, guarda mascotas favoritas, gestiona su
  perfil y hace el seguimiento de sus solicitudes.
- **Refugio**: administra sus publicaciones y resuelve las solicitudes de
  adopción de sus mascotas.
- **Administración**: gestiona usuarios, mascotas y refugios, y supervisa todas
  las solicitudes.

Las pantallas y las acciones disponibles dependen del rol con el que se ingresa.
El servidor vuelve a comprobar el rol en cada petición, así que ocultar un botón
en la interfaz no es lo que protege la operación.

## Funcionalidades principales

- Catálogo de mascotas con búsqueda, filtros combinables y vista de detalle.
- Compatibilidad orientativa según el perfil del adoptante.
- Registro, inicio y cierre de sesión con token.
- Favoritos por adoptante.
- Solicitudes de adopción con estados, transiciones validadas e historial de
  cambios.
- Paneles separados para adoptantes, refugios y administración.
- Gestión administrativa de usuarios, mascotas y refugios.
- Diseño adaptable y componentes reutilizables.

## Autenticación y autorización

La API usa **JSON Web Tokens**. Al iniciar sesión, el servidor devuelve un token
firmado que el frontend guarda y envía en cada pedido:

```
Authorization: Bearer <token>
```

El token lleva únicamente el id y el rol del usuario. Para decidir permisos el
servidor vuelve a leer la cuenta guardada en cada petición, de modo que si la
administración cambia un rol o desactiva una cuenta, el cambio tiene efecto de
inmediato aunque el token siga vigente.

Las contraseñas se guardan con `bcrypt`, nunca en texto plano, y no salen nunca
del servidor.

Los endpoints se protegen con dos middlewares encadenados: `requiereSesion`
valida el token y carga el usuario, y los de `roles.middleware.js` comprueban
que el rol tenga acceso. Un pedido sin token recibe **401**; uno con el rol
equivocado, **403**.

## Endpoints de la API

Todo cuelga de `/api`. Los errores se devuelven siempre con la misma forma:
`{ "error": "mensaje" }`, con código 400, 401, 403 o 404.

### Sesión y perfil

| Método | Ruta | Acceso |
|---|---|---|
| POST | `/api/auth/registro` | Pública |
| POST | `/api/auth/login` | Pública |
| GET | `/api/auth/yo` | Con sesión |
| PUT | `/api/auth/perfil` | Con sesión |

### Mascotas

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/mascotas` | Pública (admite filtros) |
| GET | `/api/mascotas/:id` | Pública |
| POST | `/api/mascotas` | Refugio y administración |
| PUT | `/api/mascotas/:id` | Su refugio y administración |
| PATCH | `/api/mascotas/:id/estado` | Su refugio y administración |
| DELETE | `/api/mascotas/:id` | Su refugio y administración |

### Solicitudes

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/solicitudes` | Con sesión (cada rol ve lo suyo) |
| POST | `/api/solicitudes` | Adoptante |
| PATCH | `/api/solicitudes/:id/estado` | Refugio de la mascota, o el adoptante para cancelar |

### Usuarios

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/usuarios` | Administración |
| GET | `/api/usuarios/:id` | Administración |
| POST | `/api/usuarios` | Administración |
| PUT | `/api/usuarios/:id` | Administración |
| PATCH | `/api/usuarios/:id/estado` | Administración |
| PATCH | `/api/usuarios/:id/rol` | Administración |
| DELETE | `/api/usuarios/:id` | Administración |

### Refugios

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/refugios` | Pública |
| GET | `/api/refugios/:id` | Pública |
| POST | `/api/refugios` | Administración |
| PUT | `/api/refugios/:id` | Administración |

### Favoritos

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/favoritos` | Adoptante |
| POST | `/api/favoritos/:mascotaId` | Adoptante |
| DELETE | `/api/favoritos/:mascotaId` | Adoptante |

El usuario de los favoritos sale siempre del token, nunca de la URL, para que
nadie pueda ver ni modificar los de otra persona.

## Tecnologías

**Backend:** Node.js, Express, jsonwebtoken, bcryptjs, cors y dotenv.

**Frontend:** React, React Router, React Bootstrap y Bootstrap, con Vite como
entorno de desarrollo y compilación.

Los datos se guardan en archivos JSON dentro de `backend/src/data`, que el
servidor crea solo la primera vez a partir de la semilla en
`backend/src/data/semilla`. No hace falta instalar ni configurar una base de
datos para probar el proyecto.

Las reglas de negocio están implementadas en el servidor, que es donde valen. El
frontend repite algunas validaciones, pero solo para avisar al usuario antes de
enviar el formulario.

## Ejecutar el proyecto

Hace falta Node.js y npm. Son dos aplicaciones, así que se abren **dos
terminales**. Primero el backend.

**1. Backend** (queda escuchando en `http://localhost:3000`):

```bash
cd backend
npm install
npm start
```

**2. Frontend** (queda en `http://localhost:5173`):

```bash
cd frontend
npm install
npm run dev
```

El frontend se conecta por defecto a `http://localhost:3000/api`. Para apuntar a
otra dirección se copia `frontend/.env.example` como `frontend/.env` y se cambia
`VITE_API_URL`.

Si en algún momento los datos de prueba quedan desordenados, se vuelve al estado
inicial con:

```bash
cd backend
npm run seed
```

Para generar la versión compilada del frontend:

```bash
cd frontend
npm run build
```

## Cuentas de prueba

Todas usan la contraseña `1234`.

| Rol | Correo |
|---|---|
| Administración | `admin@petconect.com` |
| Refugio | `contacto@patitasdeloeste.org` |
| Adoptante | `sofia.ramirez@gmail.com` |
| Adoptante desactivado | `rodrigo.peralta@gmail.com` |

La última sirve para mostrar que una cuenta desactivada no puede iniciar sesión.

Estas cuentas y contraseñas son ficticias y existen solo para probar el
prototipo. En un sistema real no se usarían contraseñas así.

## Organización del código

```text
backend/
  herramientas/        Script de carga de datos iniciales (npm run seed)
  src/
    config/            Variables de entorno y listas de opciones
    data/              Archivos JSON con los datos, y la semilla
    middlewares/       Sesión, roles y manejo de errores
    modules/           Un módulo por recurso: rutas, controlador y servicio
      auth/
      mascotas/
      solicitudes/
      usuarios/
      refugios/
      favoritos/
    routes/            Arma el árbol de direcciones de la API
    utils/             Almacenamiento, errores, validaciones y reglas
    app.js             Configuración de Express
    server.js          Punto de entrada

frontend/
  src/
    api/               Cliente HTTP: el único lugar que habla con la API
    components/        Componentes visuales reutilizables
    context/           Estado compartido de sesión, mascotas, solicitudes y favoritos
    data/              Listas de opciones de los formularios
    hooks/             Hooks reutilizables
    pages/             Vistas públicas y paneles según el rol
    utils/             Validaciones, reglas y funciones auxiliares
```

Dentro de cada módulo del backend la división es siempre la misma: las **rutas**
dicen quién puede entrar, el **controlador** traduce entre HTTP y la lógica, y el
**servicio** tiene las reglas de negocio y es el único que toca los datos.

## Reparto del trabajo

- **Priscila Mansilla** — base del servidor, almacenamiento, autenticación con
  token, middlewares de sesión, roles y errores, cliente HTTP del frontend e
  integración final.
- **Antonella Capello** — módulos de mascotas y solicitudes, con sus reglas de
  estado, y la conexión de esas pantallas con la API.
- **Juana Romero** — módulos de usuarios, refugios y favoritos, y la conexión de
  esas pantallas con la API.
