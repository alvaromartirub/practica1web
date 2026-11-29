# 02 · Recorrido de una petición

Ejemplo: `PUT /asignaturas/7` con un token. Cada paso indica el archivo que lo hace.

| # | Qué ocurre | Archivo |
|---|---|---|
| 1 | `server.js` valida la configuración, crea el pool y llama a `createApp({ db, secret, origins })` | `src/server.js`, `src/config.js`, `src/db/pool.js` |
| 2 | Entran `helmet`, CORS con lista blanca, límite de peticiones y `express.json` | `src/app.js` |
| 3 | El logger apunta `PUT /asignaturas/7` | `src/middleware/logger.js` |
| 4 | La ruta exige token: `auth` verifica el JWT y deja `req.user = { sub, role }` | `src/middleware/auth.js` |
| 5 | `requireOwned` busca la asignatura: no existe → 404; no es suya y no es admin → 403 | `src/controllers/asignaturasController.js` |
| 6 | `validate(asignaturaSchema)` comprueba el cuerpo con Zod: si falla → 400 con `errors` | `src/middleware/validate.js`, `src/validators/schemas.js` |
| 7 | El controlador llama al modelo con los campos validados (`fromApi`) | `src/mappers/asignaturaMapper.js` |
| 8 | El modelo ejecuta SQL parametrizado (`$1`, `$2`…) en PostgreSQL | `src/models/asignaturasModel.js` |
| 9 | La fila vuelve como JSON del contrato (`toApi`): `owner_id` → `ownerId` | `src/mappers/asignaturaMapper.js` |
| 10 | Si algo lanza un error, lo recoge `errorHandler` (400, 413, 4xx con `httpError`, 503, 500) | `src/middleware/errorHandler.js` |

## Orden de errores en las escrituras
401 (sin token o token inválido) → 404 (no existe) → 403 (no es tuya) → 400 (datos inválidos).

## Autenticación frente a autorización
- **Autenticación** (`auth`): quién eres. Verifica el JWT.
- **Autorización** (`ownsOrAdmin`): qué puedes hacer. Solo el propietario o un admin modifica o borra.
- El propietario de una asignatura nueva sale **siempre del token** (`req.user.sub`), nunca del cuerpo.

## Contrato de la lista
`GET /asignaturas` devuelve `{ page, limit, total, items }`. `page` empieza en 1 y `limit` va de 1 a 100 (10 por defecto). Admite `search`, `area`, `obligatoria`, `curso`, `sort`, `order` y `mine=true`. Un parámetro desconocido responde 400.
