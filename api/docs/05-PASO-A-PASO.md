# 05 · Paso a paso

1. **Instalar:** `npm ci` en `api/`.
2. **Configurar:** `cp .env.example .env`; editar `DATABASE_URL` y poner un `JWT_SECRET` de 32 caracteres o más.
3. **Crear la base:** `npm run db:create` → «Base de datos "asignaturas" creada.»
4. **Migrar:** `npm run db:migrate` → lista las 3 migraciones aplicadas.
5. **Datos de ejemplo:** `npm run db:seed` → «5 usuarios y 26 asignaturas».
6. **Comprobar:** `npm run db:check` → «Base de datos preparada.»
7. **Arrancar:** `npm start` → «API de asignaturas escuchando en http://localhost:3000».
8. **Probar:** abrir `http://localhost:3000/health` y `http://localhost:3000/health/db`.
9. **Iniciar sesión:**
   ```text
   curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" \
     -d '{"email":"usuario@asignaturas.test","password":"Usuario1234"}'
   ```
   La respuesta trae `token` y `user`.
10. **Usar el token:** `curl http://localhost:3000/auth/me -H "Authorization: Bearer <token>"`.
11. **Crear una asignatura:** `POST /asignaturas` con el token y `{ "nombre": "...", "creditos": 6, "curso": 2, "obligatoria": true, "area": "programacion" }`. Responde 201 y su dueño es el usuario del token.
12. **Ejecutar las pruebas:** `npm test`.

Para volver al estado inicial: `npm run db:reset`.
