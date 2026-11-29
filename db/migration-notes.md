# Notas de migración: de P1 (memoria) a P2 (PostgreSQL)

En P1 las asignaturas vivían en un array de JavaScript (`src/data/store.js`) y se perdían al parar el servidor. En P2 se guardan en PostgreSQL, con usuarios y con un propietario por asignatura. Este documento recoge qué cambió en los datos y en el código.

## 1. Migraciones SQL (en `db/migrations/`, se aplican en orden)

| Archivo | Qué hace |
|---|---|
| `001_crear_users.sql` | Crea `users`: `id`, `email` único, `password_hash`, `role` (`member` o `admin`) y `created_at`. |
| `002_crear_asignaturas.sql` | Crea `asignaturas` con los campos de P1, más `owner_id` (clave foránea a `users`) y `created_at`. Añade un índice sobre `owner_id`. |
| `003_collation_espanol.sql` | Crea la ordenación `espanol` (ICU), para ordenar por nombre y por área ignorando los acentos. |

## 2. Correspondencia de campos P1 → PostgreSQL

| Campo en P1 (JavaScript) | Columna en PostgreSQL | Tipo en P1 | Tipo en PostgreSQL | Cambio |
|---|---|---|---|---|
| `id` | `id` | número entero que asignaba `store.js` (nunca se reutilizaba) | `SERIAL PRIMARY KEY` | Lo genera la base de datos. Tampoco se reutiliza al borrar. |
| `nombre` | `nombre` | texto, 3 a 80 caracteres | `VARCHAR(80) NOT NULL` y `CHECK` de al menos 3 caracteres sin contar espacios | Ninguno de nombre. La regla de longitud ahora está también en la base de datos. |
| `creditos` | `creditos` | entero de 1 a 12 | `SMALLINT NOT NULL` y `CHECK` entre 1 y 12 | Solo el tipo. |
| `curso` | `curso` | entero de 1 a 5 | `SMALLINT NOT NULL` y `CHECK` entre 1 y 5 | Solo el tipo. |
| `obligatoria` | `obligatoria` | booleano | `BOOLEAN NOT NULL` | Ninguno. |
| `area` | `area` | texto, uno de cinco valores | `TEXT NOT NULL` y `CHECK` con los cinco valores | Ninguno. El conjunto de valores ahora también lo protege la base de datos. |
| *(no existía)* | `owner_id` | | `INT NOT NULL REFERENCES users(id) ON DELETE CASCADE` | **Campo nuevo.** Si se borra un usuario, se borran sus asignaturas. |
| *(no existía)* | `created_at` | | `TIMESTAMP NOT NULL DEFAULT NOW()` | **Campo nuevo.** |

### Cambio de nombres entre la base de datos y la API

La base de datos usa `snake_case` (`owner_id`, `created_at`) y la API sigue usando `camelCase` (`ownerId`, `createdAt`). La traducción la hace `src/mappers/asignaturaMapper.js`, así que el contrato HTTP no depende de cómo se llamen las columnas. Los cinco campos que ya existían en P1 se llaman igual en la API y en la tabla.

## 3. Tratamiento de los datos existentes

- **En P1 no había datos persistentes que migrar.** Todo estaba en memoria: al parar el servidor se perdían los cambios y al arrancar volvía la semilla. No existe ningún archivo ni ninguna base de datos de P1 que haya que importar.
- **La semilla de P1 se reutiliza como datos iniciales de P2.** Los pasa `db/seed.js`, con los mismos campos que en `store.js`. Esas 19 asignaturas obligatorias se insertan en el mismo orden que en P1. En P2 se añaden además 7 optativas, hasta un total de 26.
- **Cada asignatura necesita un propietario.** En P1 no existía ese dato, así que `db/seed.js` reparte las 26 de forma rotatoria entre 5 usuarios de demostración (un administrador y cuatro miembros).
- **La semilla se puede repetir.** `db/seed.js` vacía las dos tablas con `TRUNCATE ... RESTART IDENTITY CASCADE` antes de insertar, por lo que solo debe usarse en local.
- **Las contraseñas de demostración** se guardan con bcrypt (coste 10). Nunca se guarda la contraseña en claro.

## 4. Capas modificadas respecto a P1

| Capa | P1 | P2 |
|---|---|---|
| Almacenamiento | `src/data/store.js` (array en memoria) | `src/db.js` (un `Pool` de `pg`) y `src/models/` (`asignaturasModel.js`, `usersModel.js`, creados con una función que recibe la base de datos). Las consultas llevan parámetros (`$1`, `$2`...). |
| Validación | Función escrita a mano (`validateAsignatura`) | Schemas de Zod (`src/validators/schemas.js`) y un middleware reutilizable (`src/middleware/validate.js`) que responde 400 con el error de cada campo. |
| Controladores | Síncronos, sin usuarios | Asíncronos (`asyncHandler`), con el propietario sacado del token y las reglas de permiso (`ownsOrAdmin`). |
| Rutas | Públicas | Las escrituras exigen token (`auth`); las lecturas son públicas (`optionalAuth`). Nuevas rutas `/auth/register`, `/auth/login` y `/auth/me`. |
| Aplicación | Sin autenticación | CORS con lista blanca para `http://localhost:5173`, manejador de errores en `src/middleware/errorHandler.js` y arranque que exige `JWT_SECRET` de al menos 32 caracteres. |
| Listado | Devolvía un array y usaba `limit` y `offset` | Devuelve `{ page, limit, total, items }`, con `page` desde 1 y `limit` entre 1 y 100. El filtrado, el orden y la paginación se hacen en SQL. |
| Estadísticas | `/asignaturas/stats` sobre todo el catálogo | Mismo endpoint, pero respeta el mismo alcance que el listado (`?mine=true`). |
| Cliente | Páginas HTML y JavaScript en `public/` | Cliente React en `client/` (Vite): login, lista, detalle y formulario. |
| Pruebas | Peticiones contra un servidor ya arrancado | `node:test` con `supertest`, contra la base de datos local. |

## 5. Cómo aplicar las migraciones en local

```bash
psql "$DATABASE_URL" -f db/migrations/001_crear_users.sql
psql "$DATABASE_URL" -f db/migrations/002_crear_asignaturas.sql
psql "$DATABASE_URL" -f db/migrations/003_collation_espanol.sql
node db/seed.js
```

`DATABASE_URL` se define en `.env` (hay un ejemplo en `.env.example`).
