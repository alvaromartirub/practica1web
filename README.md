# Práctica 2 — Full-Stack Application: Asignaturas

Aplicación full-stack para gestionar las asignaturas del Grado en Ciencia de Datos e Inteligencia Artificial de CUNEF Universidad. Amplía la práctica 1: la API de Express guarda ahora los datos en PostgreSQL, tiene usuarios con sesión (JWT) y validación con Zod, y el cliente de HTML y JavaScript se sustituye por un cliente React (Vite) en `client/`.

## Integrantes y recurso

- Álvaro Martínez Rubio
- Javier Chico Alonso

**Tema:** plan de estudios. **Recurso único:** `asignatura` (con un propietario: el usuario que la crea).

## Cómo localizar la versión de P1

La práctica 1 sigue en el historial de este repositorio. Para verla:

```bash
git checkout p1-entrega     # la versión entregada en P1
git checkout practica2      # volver a esta
```

`p1-entrega` es una etiqueta de Git que apunta al último commit de P1. Si no la ves, ejecuta `git fetch --tags`.

## Requisitos

- Node.js 22 o superior (`node -v`) y npm.
- PostgreSQL en local (probado con la versión 16). El usuario de la base necesita el permiso `CREATEDB` para `npm run db:create`; si no lo tiene, crea la base a mano (paso 2).

## Cómo ejecutarlo desde un clon limpio

Todos los comandos se ejecutan desde la carpeta raíz del repositorio.

### 1. Instalar

```bash
git clone <URL-DEL-REPOSITORIO> practica1web
cd practica1web
git checkout practica2
npm install            # herramienta que arranca API y cliente a la vez (concurrently)
npm run install:all    # dependencias de api/ y de client/
cp api/.env.example api/.env
```

Edita `api/.env`:

| Variable | Qué es |
|---|---|
| `PORT` | Puerto de la API (opcional, por defecto 3000). |
| `DATABASE_URL` | Conexión a PostgreSQL: `postgres://USUARIO:CONTRASEÑA@HOST:PUERTO/BASE`. |
| `JWT_SECRET` | Secreto con el que se firman los tokens. **Mínimo 32 caracteres.** Si falta o es más corto, la API no arranca. Para generar uno: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. |
| `CORS_ORIGINS` | Orígenes del cliente permitidos, separados por comas (por defecto `http://localhost:5173`). |

El archivo `api/.env` no se sube a Git; `api/.env.example` sí, con valores de ejemplo. El cliente solo necesita `client/.env` si la API está en otra dirección (`client/.env.example`).

### 2. PostgreSQL

Con los valores de ejemplo de `api/.env.example`, crea el usuario y la base de datos (si tu usuario ya tiene `CREATEDB`, `npm run db:create` crea la base y puedes saltarte el segundo comando):

```bash
sudo -u postgres psql -c "CREATE USER asignaturas WITH PASSWORD 'asignaturas' CREATEDB;"
sudo -u postgres psql -c "CREATE DATABASE asignaturas OWNER asignaturas;"
```

### 3. Migraciones y datos iniciales

Las migraciones están en `api/db/migrations/` y se aplican en orden; cada una queda anotada en la tabla `schema_migrations` y no se repite. Qué hace cada una y cómo se corresponde con P1 está en [`db/migration-notes.md`](db/migration-notes.md).

```bash
npm run db:create     # crea la base si no existe
npm run db:migrate    # aplica las migraciones pendientes
npm run db:seed       # 5 usuarios y 26 asignaturas de demostración
npm run db:check      # comprueba que la base está preparada
```

`npm run db:status` muestra qué migraciones están aplicadas. El seed se puede repetir sin duplicar datos. Para empezar de cero **solo en local**: `npm run db:reset` (borra las tablas, migra y siembra de nuevo).

### 4. Arrancar la aplicación

```bash
npm run dev      # API en http://localhost:3000 y cliente en http://localhost:5173
```

También se pueden arrancar por separado, en dos terminales: `npm run dev:api` y `npm run dev:web`. Comprobación rápida: `curl http://localhost:3000/health` responde `{"status":"ok"}` y `curl http://localhost:3000/health/db` responde `{"status":"ok","database":"ready"}`.

El cliente llama a la API a través de `/api`, y el proxy de `client/vite.config.js` lo redirige a `http://localhost:3000`. Si la API está en otra dirección, copia `client/.env.example` a `client/.env` y cambia `VITE_API_URL`; entonces el origen del cliente debe estar en `CORS_ORIGINS`.

### 5. Pruebas

```bash
npm run db:reset   # deja la base con las migraciones y el seed
npm test           # 131 pruebas (node:test + supertest)
```

Las pruebas no necesitan la API arrancada: usan `supertest` contra la aplicación y la base de datos local, que debe tener las migraciones y el seed. Cada prueba crea sus propios datos y los borra al terminar. Si una ejecución se interrumpe, pueden quedar usuarios de prueba (`auth-…@asignaturas.test` y `tester-…@asignaturas.test`); se borran con:

```sql
DELETE FROM users WHERE email LIKE 'auth-%@asignaturas.test' OR email LIKE 'tester-%@asignaturas.test' OR email LIKE 'auth-cn-%@asignaturas.test';
```

Las pruebas de caja negra del agente tester (55, con `fetch`) sí necesitan la API arrancada: con `npm run dev:api` en una terminal, ejecutar `npm run test:caja-negra --prefix api` en otra.

## Credenciales de demostración (solo para uso local)

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@asignaturas.test` | `Admin1234` |
| Usuario | `usuario@asignaturas.test` | `Usuario1234` |

La semilla crea además tres usuarios más (`marta@`, `pablo@` y `lucia@asignaturas.test`, contraseñas `Marta1234`, `Pablo1234` y `Lucia1234`) para que haya asignaturas de varios propietarios.

## El recurso `asignatura`

| Campo | Tipo | Reglas |
|---|---|---|
| `id` | entero | Lo genera la base de datos. Si el cliente lo envía, se ignora. |
| `nombre` | texto | Obligatorio. De 3 a 80 caracteres. |
| `creditos` | entero | Obligatorio. De 1 a 12 ECTS. |
| `curso` | entero | Obligatorio. De 1 a 5. |
| `obligatoria` | booleano | Obligatorio. `true` = obligatoria, `false` = optativa. |
| `area` | texto, valores cerrados | Obligatorio. Uno de: `programacion`, `matematicas`, `datos-ia`, `sistemas`, `etica`. |
| `ownerId` | entero | **Nuevo.** El usuario propietario. Solo se lee: lo pone la API a partir del token, nunca el cliente. |
| `createdAt` | fecha | **Nuevo.** Fecha de creación. Solo se lee. |

Los campos que no estén en la tabla se descartan. Los tipos son estrictos: `"6"` o `"true"` entre comillas se rechazan.

## Contrato HTTP

### Autenticación

| Método | Ruta | Cuerpo | Éxito | Errores |
|---|---|---|---|---|
| POST | `/auth/register` | `{ email, password }` (contraseña de 8 a 72 bytes) | 201 `{ id, email, role }` | 400 validación; 409 si el correo ya existe |
| POST | `/auth/login` | `{ email, password }` | 200 `{ token, user: { id, email, role } }` | 400 validación; 401 `Invalid credentials` (mismo error para correo desconocido y contraseña errónea) |
| GET | `/auth/me` | — (token) | 200 `{ id, email, role }` | 401 |

Todo registro crea un usuario con rol `member`: el rol no se acepta del cliente. Las contraseñas se guardan con bcrypt (coste 10). El token JWT lleva `{ sub, role }` y caduca a la hora. Se envía en cada petición protegida: `Authorization: Bearer <token>`.

### Asignaturas

| Método | Ruta | Quién puede | Éxito | Errores |
|---|---|---|---|---|
| GET | `/asignaturas` | cualquiera | 200 `{ page, limit, total, items }` | 400 parámetro inválido o desconocido; 401 si `mine=true` sin token |
| GET | `/asignaturas/stats` | cualquiera | 200 con el resumen | igual que el listado |
| GET | `/asignaturas/:id` | cualquiera | 200 con la asignatura | 404 |
| POST | `/asignaturas` | usuario con sesión | 201, cabecera `Location` y la asignatura | 401; 400 |
| PUT | `/asignaturas/:id` | su propietario o un admin | 200 con la asignatura reemplazada | 401; 404; 403; 400 |
| PATCH | `/asignaturas/:id` | su propietario o un admin | 200 con la asignatura modificada | 401; 404; 403; 400 |
| DELETE | `/asignaturas/:id` | su propietario o un admin | 204 sin cuerpo | 401; 404; 403 |

**Orden de los errores** en PUT, PATCH y DELETE: primero 401 (sin token o token inválido), luego 404 (no existe), luego 403 (existe, pero es de otro usuario) y por último 400 (cuerpo inválido). Un administrador puede modificar y borrar cualquier asignatura.

### Visibilidad de las lecturas

**Las lecturas son públicas.** Cualquier persona, con o sin sesión, puede ver el listado, el detalle y las estadísticas, y todos ven todas las asignaturas. Lo que depende de la sesión son las acciones: crear exige estar autenticado, y editar o borrar exige ser el propietario o administrador (el cliente solo muestra esos botones cuando se tiene permiso, pero el servidor lo comprueba siempre).

Con `?mine=true` el listado, su total y `/asignaturas/stats` se restringen **a las asignaturas del usuario del token**; sin token responden 401. El listado, su `total` y las estadísticas usan siempre el mismo alcance, y el `total` se calcula sobre el conjunto ya filtrado y antes de paginar.

### Parámetros de `GET /asignaturas`

| Parámetro | Valores | Por defecto |
|---|---|---|
| `search` | texto contenido en el nombre, sin distinguir mayúsculas | — |
| `area` | `programacion`, `matematicas`, `datos-ia`, `sistemas`, `etica` | — |
| `obligatoria` | `true` o `false` | — |
| `curso` | de 1 a 5 | — |
| `mine` | solo `true` (necesita token) | — |
| `sort` | `nombre`, `creditos`, `curso`, `area` | `nombre` |
| `order` | `asc` o `desc` | `asc` |
| `page` | entero ≥ 1 | 1 |
| `limit` | entero de 1 a 100 | 10 |

Un parámetro desconocido o un valor inválido responde 400. `/asignaturas/stats` solo admite `mine`.

**Respuesta del listado:**

```json
{ "page": 1, "limit": 10, "total": 26, "items": [ { "id": 2, "nombre": "Álgebra", "creditos": 6, "curso": 1, "obligatoria": true, "area": "matematicas", "ownerId": 2, "createdAt": "2026-11-29T17:20:02.218Z" } ] }
```

**Respuesta de `/asignaturas/stats`:**

```json
{ "total": 26, "obligatorias": 19, "optativas": 7, "creditosTotales": 147, "porArea": { "datos-ia": 8, "etica": 2 }, "porCurso": { "1": 4, "2": 3 } }
```

### Otras respuestas

- Validación (400): `{"errors":[{"field":"nombre","message":"Debe tener al menos 3 caracteres"}]}`, con todos los fallos a la vez.
- Sin token o token inválido: 401 `{"error":"Missing token"}` o `{"error":"Invalid or expired token"}`.
- Ajena: 403 `{"error":"Not your subject"}`. Inexistente: 404 `{"error":"Subject not found"}`.
- Ruta inexistente: 404 `{"error":"Route not found"}`.
- JSON mal formado: 400 con `field: "body"`. Cuerpo de más de 100 KB: 413 `{"error":"Payload too large"}`.
- Fallo inesperado: 500 `{"error":"Internal server error"}`, sin enseñar la traza.
- `GET /health` responde `{"status":"ok"}` y `GET /echo/:message` es el ejemplo de clase de parámetro de ruta.

### PUT frente a PATCH

PUT sustituye la asignatura entera y exige los cinco campos. PATCH cambia solo los campos enviados (y al menos uno). El cliente usa POST para crear y PUT para editar, porque su formulario envía siempre todos los campos.

## Qué cambió respecto a P1

| Tema | P1 | P2 |
|---|---|---|
| Almacenamiento | Array en memoria (`store.js`) | PostgreSQL (`api/db/`, `api/src/db/`, `api/src/models/`) |
| Usuarios y sesión | No había | Registro, login y JWT; roles `member` y `admin` |
| Escrituras | Abiertas | Exigen token; solo el propietario o un admin edita o borra (401, 403, 404) |
| Propietario | No existía | `ownerId` (lo pone la API desde el token) y `createdAt` |
| Listado | Array, con `limit` y `offset` opcionales | `{ page, limit, total, items }`, `page` ≥ 1 y `limit` de 1 a 100 (por defecto 10) |
| Alcance | Todo el catálogo | Además `?mine=true` en listado y estadísticas |
| Validación | Función escrita a mano | Zod, con un middleware reutilizable (`validate`) y un mapper entre base de datos y API |
| Errores 400 | `{ errors: [{ field, message }] }` | Igual, ahora generado por Zod |
| Cliente | HTML y JavaScript sin frameworks (`public/`) | React con Vite (`client/`) |
| Pruebas | Peticiones a un servidor ya arrancado | `supertest`, contra la base de datos local (131) |
| Organización | Una sola carpeta con `src/` y `public/` | `api/` (API y base de datos), `client/` (React) y `package.json` en la raíz |

Cambios de contrato que pueden romper a un cliente de P1: el listado ya no devuelve un array; `offset` se sustituye por `page`; las escrituras necesitan token; y un identificador no numérico responde 404. Los endpoints y los cinco campos del recurso se mantienen. Detalle de datos y capas: [`db/migration-notes.md`](db/migration-notes.md).

## Estructura

```
package.json                             scripts de la raíz: install:all, dev, db:*, test
api/
  src/
    server.js                            valida la configuración, crea el pool y arranca
    app.js                               createApp({ db, secret, origins }): helmet, CORS, JSON, rutas, 404 y errores
    config.js                            lee y valida .env (DATABASE_URL, JWT_SECRET, PORT, CORS_ORIGINS)
    db/                                  pool.js, migrate.js (schema_migrations) y diagnose.js
    models/                              asignaturasModel y usersModel (reciben la base de datos)
    mappers/asignaturaMapper.js          fila de la base de datos <-> JSON de la API (toApi, fromApi)
    utils/                               httpError.js
    validators/schemas.js                schemas de Zod
    middleware/                          auth (createAuth y optionalAuth), validate, errorHandler, logger
    controllers/                         asignaturasController (ownsOrAdmin) y authController
    routes/                              auth y asignaturas
    lib/asyncHandler.js                  pasa los errores de las funciones async al manejador
  db/
    migrations/                          001, 002 y 003 (SQL numerado)
    seed.js                              usuarios y asignaturas de demostración (repetible)
    design/model.dbml                    modelo para dbdiagram.io
  scripts/                               createDatabase.js y database.js (migrate, status, seed, check, reset)
  tests/                                 pruebas (node:test + supertest); caja-negra/ las del agente tester (fetch)
  postman/, docs/, README.md             colección de Postman y guías de la API
  .env.example                           plantilla de configuración
db/
  migration-notes.md                     correspondencia de campos P1 -> PostgreSQL
client/                                  cliente React (Vite)
  src/api/                               client.js (axios), auth.js y asignaturas.js
  src/AuthContext.jsx                    sesión: signIn, signOut, recuperación al recargar
  src/hooks/useFetch.js                  hook { data, loading, error, reload }
  src/components/, src/pages/            interfaz
  README.md, docs/                       guías del cliente
AI/                                      agents.md, review-log.md y propuestas/
.claude/                                 agentes (ux-ui, code-reviewer y api-tester) y skills
public/                                  sitio de la P1, solo como referencia visual para los agentes
```

## Cliente React (`client/`)

- **Rutas:** `/` (listado), `/asignaturas/:id` (detalle), `/asignaturas/nueva` y `/asignaturas/:id/editar` (protegidas), `/login` y `*` (página no encontrada). Las rutas protegidas redirigen a `/login` y, tras entrar, vuelven a donde se iba.
- **Sesión:** `AuthContext` guarda el token en `localStorage` y, al recargar, lo recupera llamando a `/auth/me`. Un 401 de una petición que llevaba token cierra la sesión y avisa; el login muestra «Correo o contraseña incorrectos» si las credenciales fallan.
- **Peticiones:** todas pasan por `src/api/client.js` (axios): añade el token, y gestiona el 401 y los mensajes de error.
- **Datos:** el hook `useFetch` (`client/src/hooks/useFetch.js`) devuelve `{ data, loading, error, reload }` y se reutiliza en el listado, el resumen, el detalle y la edición. El detalle vuelve a pedir datos cuando cambia el `id` de la URL.
- **Listado:** búsqueda, filtros, orden y paginación en el servidor, con los controles de página basados en el `total` de la API. Tiene estados de carga, error, vacío y éxito.
- **Formulario:** muestra junto a cada campo el mensaje de Zod que devuelve la API.
- **Estilos:** un único archivo CSS (`client/src/index.css`), con la paleta de P1, foco visible y un punto de corte responsive.

## Decisiones técnicas

- **Estructura de clase:** seguimos la estructura y los nombres de las semanas 7, 8, 11 y 12 (`createApp` con la base de datos y el secreto inyectados, `createXModel(db)`, `createAuth(secret)`, `httpError`, validación con Zod, `AuthContext`, `api/client.js`) y de la práctica de partida (`api/` y `client/`). `asyncHandler` y `ownsOrAdmin` siguen el patrón de los laboratorios, adaptados a nuestro recurso.
- **Zod con middleware reutilizable:** `validate(schema)` valida `body` o `query`, responde 400 por campo y descarta los campos desconocidos del cuerpo.
- **Mapper:** la base de datos usa `snake_case` y la API `camelCase`; `asignaturaMapper.js` evita que el contrato dependa de los nombres de las columnas.
- **Permisos en el controlador:** `ownsOrAdmin` decide el 403, y se comprueba después del 404 (primero se mira si la asignatura existe y luego si es del usuario).
- **Seguridad de la API:** `helmet`, límite de peticiones por minuto, CORS con lista blanca (`CORS_ORIGINS`) y cuerpo limitado a 100 KB.
- **Orden con acentos:** `COLLATE espanol` (migración 003) para ordenar nombre y área sin que las tildes alteren el orden.

## Inteligencia artificial

La carpeta `AI/` documenta el trabajo con agentes:

- **UX/UI** (el que exige la P2): propuso el JSX y el CSS de la lista de asignaturas en `AI/propuestas/ux-ui-asignaturas.jsx`. La revisamos, descartamos un botón duplicado, corregimos una sección anidada y unas reglas de CSS repetidas, y la integramos en `client/src/pages/AsignaturasPage.jsx`.
- **Code reviewer**: revisó `api/` y `client/src/` (sin cambiar nada). De sus hallazgos corregimos cinco de gravedad media, entre ellos un 500 real con ids fuera de rango, y anotamos los demás como limitaciones.
- **Tester** (caja negra, con roles): a partir de este README escribió 55 pruebas en `api/tests/caja-negra/` para anónimo, usuario y administrador. Pasan las 55 y fallan 3 si se rompen los permisos a propósito. No encontró fallos en la API.

`AI/agents.md` recoge la configuración, el contrato y el prompt de cada agente, y `AI/review-log.md` recoge lo que se pidió, comprobó, aceptó, corrigió o descartó, los defectos introducidos por la IA y una reflexión sobre el tiempo ahorrado. La documentación de los agentes de la P1 está en `p1-entrega`.

## Fuera de alcance

Despliegue, Docker, CI/CD, OAuth, rotación de tokens, recuperación de contraseña, subida de archivos y un segundo recurso.
