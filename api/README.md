# API de asignaturas · PostgreSQL, autenticación y seguridad

La API de asignaturas de la práctica 1 (datos en un array, sin usuarios) evoluciona en la práctica 2: los datos pasan a PostgreSQL con migraciones SQL, cada asignatura tiene un propietario, y la API identifica al usuario con JWT y limita lo que puede hacer. Se mantienen Express, SQL explícito con parámetros, el pool de conexiones y el mapper. Los conceptos son los de las semanas 7 y 8 de clase (ver «Conceptos» más abajo).

Requisitos: Node.js 22 o superior y PostgreSQL local en marcha. Usar una **base nueva**: las tablas de la práctica 1 no existían, así que no hay nada que migrar de ella.

**Empezar por el [paso a paso de preparación y recorrido completo](docs/05-PASO-A-PASO.md).**

## Arranque

Desde esta carpeta (`api/`):

```text
npm ci
```

Copiar `.env.example` a `.env`, completar `DATABASE_URL` y generar `JWT_SECRET` según la [guía de preparación](docs/01-PREPARACION.md). Después:

```text
npm run db:create
npm run db:migrate
npm run db:seed
npm run db:check
npm start
```

`db:check` comprueba que las tablas y columnas esperadas existen. La API queda en `http://localhost:3000`. Usuarios **ficticios** del seed:

| Correo | Contraseña | Rol |
|---|---|---|
| `admin@asignaturas.test` | `Admin1234` | admin |
| `usuario@asignaturas.test` | `Usuario1234` | member |
| `marta@asignaturas.test` | `Marta1234` | member |
| `pablo@asignaturas.test` | `Pablo1234` | member |
| `lucia@asignaturas.test` | `Lucia1234` | member |

En una base nueva hay 5 usuarios y 26 asignaturas repartidas entre ellos. Repetir el seed no duplica filas ni restablece contraseñas. Para empezar de cero en local: `npm run db:reset`.

## Recorrido

1. [Preparación y configuración](docs/01-PREPARACION.md).
2. [Recorrido de una petición por el código](docs/02-RECORRIDO.md).
3. [Pruebas manuales y uso de Postman](docs/03-PRUEBAS.md).
4. [Validación técnica y limitaciones](docs/04-VALIDACION.md).
5. [Paso a paso: arrancar, iniciar sesión y probar la API](docs/05-PASO-A-PASO.md).

El modelo está en `db/design/model.dbml`; las migraciones en `db/migrations/`; el acceso a datos en `src/models/`. Las migraciones son SQL puro y `src/db/migrate.js` las aplica con `pg` y las apunta en la tabla `schema_migrations`.

## Conceptos

**Semana 7 · del diseño al modelo**
- Cada fila es un registro y cada columna un atributo. `users` y `asignaturas` se relacionan 1:N con la clave foránea `owner_id`.
- Las **migraciones** son archivos SQL numerados que se aplican en orden y una sola vez; `schema_migrations` guarda el historial.
- El **pool** reutiliza conexiones a PostgreSQL. El modelo recibe el pool (`createAsignaturasModel(db)`) y solo contiene SQL.
- Las consultas llevan **parámetros** (`$1`, `$2`…): los valores nunca se pegan en el texto SQL.
- El **mapper** (`mappers/asignaturaMapper.js`) decide qué sale al cliente y con qué nombres (`owner_id` → `ownerId`).

**Semana 8 · autenticación y seguridad**
- **Autenticación** es saber quién eres (`auth` verifica el JWT); **autorización** es saber qué puedes hacer (`ownsOrAdmin` en el controlador).
- La contraseña se guarda con **hash** (`bcryptjs`, coste 10), nunca en claro. El login devuelve el mismo 401 si falla el correo o la contraseña.
- El **JWT** lleva `{ sub, role }`, está firmado con `JWT_SECRET` y caduca en 1 hora. El propietario de una asignatura nueva sale del token, nunca del cuerpo.
- **Zod** valida el cuerpo y la query antes de llegar al controlador; un valor inválido no llega a SQL.
- **CORS** con lista blanca (`CORS_ORIGINS`), `helmet` para cabeceras de seguridad y límite de peticiones.
- Los errores se lanzan con `httpError` y los convierte `errorHandler`: 400, 413, 4xx, 503 si la base falla y 500 sin enseñar la traza.

## API

| Petición | Token | Resultado |
|---|---|---|
| `GET /health` | No | 200 si Express responde |
| `GET /health/db` | No | 200 con la base y el esquema listos; 503 si fallan |
| `POST /auth/register` | No | 201 con `{ id, email, role }` (siempre `member`); 409 si el correo existe |
| `POST /auth/login` | No | 200 con `{ token, user }`; 401 si las credenciales fallan |
| `GET /auth/me` | Sí | Usuario del token |
| `GET /asignaturas` | No | `{ page, limit, total, items }`, con filtros, orden y paginación |
| `GET /asignaturas?mine=true` | Sí | Lo mismo, solo las del usuario; 401 sin token |
| `GET /asignaturas/stats` | No | Totales por área y curso (admite `mine=true`) |
| `GET /asignaturas/:id` | No | Asignatura o 404 |
| `POST /asignaturas` | Sí | 201; el propietario es el del token |
| `PUT /asignaturas/:id` | Sí | Reemplaza los cinco campos; solo propietario o admin |
| `PATCH /asignaturas/:id` | Sí | Cambia solo los campos enviados; solo propietario o admin |
| `DELETE /asignaturas/:id` | Sí | 204; solo propietario o admin |

Parámetros del listado: `search`, `area`, `obligatoria`, `curso`, `sort` (`nombre`, `creditos`, `curso`, `area`), `order` (`asc`, `desc`), `page` (desde 1) y `limit` (1 a 100, por defecto 10). Un parámetro desconocido responde 400. En las escrituras, el orden de errores es 401 → 404 → 403 → 400.

Para probar la API se incluye una [colección Postman](postman/Asignaturas.postman_collection.json).

## Validación

`npm run test:caja-negra` ejecuta las 55 pruebas de caja negra del agente tester (con la API arrancada). `npm test` necesita PostgreSQL con las migraciones y el seed aplicados (`npm run db:reset` los deja listos). Las pruebas usan `node:test` y `supertest` sobre la base local y borran las asignaturas que crean. Detalles y limitaciones en [docs/04-VALIDACION.md](docs/04-VALIDACION.md).

## Contenido de la carpeta

| Carpeta | Qué contiene |
|---|---|
| `src/` | Código de la API (app, config, db, models, controllers, routes, middleware, validators, utils) |
| `db/migrations/` | Migraciones SQL numeradas |
| `db/seed.js` | Datos de demostración, repetibles |
| `db/design/model.dbml` | Modelo para dibujar en dbdiagram.io |
| `scripts/` | `createDatabase.js` y `database.js` (migrate, status, seed, check, reset) |
| `tests/` | Pruebas con `node:test` y `supertest` |
| `postman/` | Colección de Postman |
