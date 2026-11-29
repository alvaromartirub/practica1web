---
name: api-test-conventions
description: Convenciones para escribir comprobaciones HTTP de la API de asignaturas, con roles (anónimo, usuario y administrador). Úsala siempre que se escriba o revise un test de una ruta de este proyecto.
---

# Convenciones de test de la API

## Herramientas

- Solo el ejecutor de tests de Node.js: `node:test` y `node:assert/strict`.
- No instalar ninguna dependencia nueva.
- Las peticiones se hacen con el `fetch` global, contra una API ya arrancada.

## Ficheros

- Los tests van en `api/tests/caja-negra/`, un fichero por tema: `health.test.js`, `auth.test.js`, `asignaturas-lectura.test.js`, `asignaturas-escritura.test.js`, `roles.test.js`.
- Se ejecutan con `npm run test:caja-negra` (desde `api/`), con la API arrancada. No se tocan los demás ficheros de `api/tests/`.

## URL y credenciales

```js
const { test } = require("node:test");
const assert = require("node:assert/strict");

const baseUrl = process.env.BASE_URL || "http://localhost:3000";
```

Las credenciales de demostración son las del `README.md` (administrador y usuario). Para cada rol se hace login y se guarda el token; un test no depende de otro.

## Roles que hay que probar

- **Anónimo** (sin token): puede leer; no puede crear, modificar ni borrar (401).
- **Usuario** (`member`): puede crear; solo modifica y borra lo suyo (403 en lo ajeno).
- **Administrador** (`admin`): puede modificar y borrar cualquier asignatura.
- Con un token inválido o manipulado, 401.

## Cómo se escribe cada test

- El nombre empieza por el rol, el método y la ruta: `"usuario: PUT /asignaturas/:id ajena devuelve 403"`.
- Se comprueba primero el status y después el cuerpo.
- Cada test comprueba un único comportamiento.
- Para cada endpoint, al menos un test del caso correcto y uno del caso de error del contrato.
- El orden de errores en las escrituras es 401, 404, 403 y 400.
- Los tests que crean datos borran después lo que crearon.
