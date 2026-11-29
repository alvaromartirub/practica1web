# 01 · Preparación

## Requisitos
- Node.js 22 o superior (`node -v`) y npm.
- PostgreSQL instalado y en marcha. Para `npm run db:create` el usuario necesita el permiso `CREATEDB`.

## 1. Instalar dependencias
Desde `api/`: `npm ci`.

## 2. Configurar `.env`
Copiar la plantilla y editarla:

```text
cp .env.example .env
```

| Variable | Qué es |
|---|---|
| `DATABASE_URL` | `postgres://USUARIO:CONTRASEÑA@localhost:5432/asignaturas`. Los caracteres especiales de la contraseña van codificados. |
| `JWT_SECRET` | Secreto de al menos 32 caracteres. No reutilizar la contraseña de la base. |
| `PORT` | Puerto de la API (3000 por defecto). |
| `CORS_ORIGINS` | Orígenes del cliente permitidos, separados por comas. Por defecto `http://localhost:5173` (Vite). |

Generar un `JWT_SECRET` aleatorio:

```text
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

`.env` está en `.gitignore`: nunca se sube al repositorio. `src/config.js` valida estas variables y la API no arranca si faltan o son incorrectas.

## 3. Crear y preparar la base
```text
npm run db:create    # crea la base si no existe
npm run db:migrate   # aplica db/migrations/ y las apunta en schema_migrations
npm run db:seed      # usuarios y asignaturas de demostración
npm run db:check     # comprueba que las tablas existen
```

`npm run db:status` muestra qué migraciones están aplicadas.

## Si algo falla
`diagnose.js` traduce el error en una pista:

| Código | Significa | Solución |
|---|---|---|
| `ECONNREFUSED` | PostgreSQL parado o puerto incorrecto | Arrancar PostgreSQL, revisar el puerto |
| `28P01` | Usuario o contraseña incorrectos | Revisar `DATABASE_URL` |
| `3D000` | La base no existe | `npm run db:create` |
| `42P01` | Faltan tablas | `npm run db:migrate` |
| `42501` | Sin permiso CREATEDB | Crear la base con `psql` |
| `CONFIG` | Falta o es inválida una variable de `.env` | Leer el mensaje |

Si la base tiene tablas creadas a mano y sin historial, `db:migrate` se niega a tocarlas. En local: `npm run db:reset`.
