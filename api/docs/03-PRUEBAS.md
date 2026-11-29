# 03 · Pruebas

## Pruebas automáticas
Necesitan PostgreSQL con migraciones y seed (`npm run db:reset` las deja listas):

```text
npm test
```

Usan `node:test` y `supertest` contra la base local. Cubren autenticación, permisos, validación, listado, estadísticas, errores de JSON y configuración.

## Pruebas manuales con Postman
1. Importar `postman/Asignaturas.postman_collection.json`.
2. Arrancar la API (`npm start`).
3. Ejecutar «Login admin» o «Login usuario»: guarda el token en la variable `token`.
4. Probar el resto de peticiones.

La colección usa las variables `baseUrl` (`http://localhost:3000`) y `token`.

## Pruebas con curl
```text
curl http://localhost:3000/health
curl "http://localhost:3000/asignaturas?area=datos-ia&limit=5"
curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" \
  -d '{"email":"usuario@asignaturas.test","password":"Usuario1234"}'
```

## Qué comprobar
| Petición | Resultado esperado |
|---|---|
| `GET /health` | 200 `{ "status": "ok" }` |
| `GET /health/db` | 200 con la base preparada; 503 si no |
| `GET /asignaturas` | 200 `{ page, limit, total, items }` sin token |
| `GET /asignaturas?mine=true` sin token | 401 |
| `POST /asignaturas` sin token | 401 |
| `POST /asignaturas` con cuerpo inválido | 400 con `errors` |
| `PUT /asignaturas/:id` de otro usuario | 403 |
| `PUT /asignaturas/99999` | 404 |
| `DELETE /asignaturas/:id` propia | 204 |
