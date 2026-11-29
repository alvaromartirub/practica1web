# 04 · Validación técnica y limitaciones

## Qué se ha comprobado
- `npm test`: 131 pruebas pasan contra PostgreSQL local (versión 16).
- Repetir `npm run db:seed` deja 5 usuarios y 26 asignaturas.
- La API no arranca con un `JWT_SECRET` de menos de 32 caracteres.
- Las consultas usan parámetros (`$1`…). Solo `sort` y `order` se eligen de una lista fija: nunca se pegan en el SQL.
- Las contraseñas se guardan con `bcryptjs` (coste 10) y el token caduca en 1 hora.

## Reglas de seguridad aplicadas
| Regla | Dónde |
|---|---|
| El propietario sale del token | `asignaturasController.create` |
| El registro siempre crea un `member` | `usersModel.create` |
| Mismo 401 si el correo no existe o la contraseña falla | `authController.login` |
| Cabeceras de seguridad y límite de peticiones | `app.js` (`helmet`, `express-rate-limit`) |
| CORS con lista blanca | `app.js`, `CORS_ORIGINS` |
| Cuerpo limitado a 100 kb | `express.json({ limit })` |

## Limitaciones
- El token se guarda en `localStorage` en el cliente: es simple pero lo puede leer cualquier script de la página.
- No hay renovación de tokens, recuperación de contraseña ni subida de archivos (fuera del alcance de la práctica).
- El límite de peticiones está en memoria del proceso: no sirve con varios servidores.
- Las pruebas no se han ejecutado en Windows ni con otras versiones de PostgreSQL.
