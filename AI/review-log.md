# Registro de revisión de los agentes · Práctica 2

Cada fila es una aportación relevante de un agente: qué se pidió, qué devolvió, qué se comprobó y por qué se aceptó, se corrigió o se descartó. Fecha de todas las entradas: 2026-11-29. El registro de la práctica 1 sigue en el historial: `git show p1-entrega:AI/review-log.md`.

## 1. Agente UX/UI: lista de asignaturas

| Aportación solicitada | Resultado del agente | Revisión realizada | Decisión y motivo |
|---|---|---|---|
| Propuesta de JSX y CSS para `AsignaturasPage` imitando el diseño de `public/` | `AI/propuestas/ux-ui-asignaturas.jsx`: secciones con `h2`, portada con `header`, contador, botón «Nueva asignatura», aviso para lectores de pantalla y reglas de CSS | Se leyó contra el código real: hooks y llamadas a la API, `key`, clases CSS que existen, variables de `index.css`, estados de carga, error y vacío | Aceptada en general, con tres correcciones (filas siguientes) |
| Botón «Nueva asignatura» sobre el listado | El agente lo añadió y dijo que solo cambiaba la presentación | `SiteHeader.jsx` ya tiene el enlace «Nueva asignatura» en la navegación para quien tiene sesión, y la regla del agente era «cambia solo la presentación» | **Descartado**: duplica un enlace existente y es una función nueva que no se había pedido |
| `section` con `aria-labelledby` alrededor de `StatsPanel` | Sección nueva con su `h2` | `StatsPanel` ya devuelve su propia `section` con `aria-label="Resumen"`: quedaban dos regiones con nombre anidadas | **Corregido**: la envoltura pasa a `div` con su `h2` y se mantiene la sección con nombre de `StatsPanel` |
| Comentarios CSS con `//` y reglas repetidas | El bloque de CSS usaba `//` (el agente avisó) y repetía `main`, `.hero` y `.col-acciones` del punto de corte de 640 px que ya existía | Se comprobó en `index.css` | **Corregido**: se pasaron las reglas a `/* */`, se fusionaron con las existentes y solo se añadió lo nuevo |
| Elementos de la lista | La propuesta no toca la tabla | `AsignaturasTable.jsx` usa `key={asignatura.id}` en las filas; las `option` usan su valor, no el índice | Correcto, sin cambios |
| Integración | — | `npm run build` compila. Prueba automática de navegador sobre la API local: lista, filtros, paginación, login, alta, edición, borrado, 404, token inválido y vista móvil; sin errores de consola inesperados | Aceptada la versión corregida |

Lo que el agente no comprobó (lo dijo él mismo): no probó la propuesta. Lo que comprobó la persona: lo de la tabla anterior. El contraste de la cabecera azul (blanco sobre `#1a1f6c`) se dio por bueno por los colores, sin medirlo con una herramienta.

## 2. Agente tester (caja negra, con roles)

| Aportación solicitada | Resultado del agente | Revisión realizada | Decisión y motivo |
|---|---|---|---|
| Comprobaciones HTTP de caja negra a partir del README, para anónimo, usuario y administrador | 55 pruebas en `api/tests/caja-negra/` (5 ficheros); el agente las ejecutó y pasaron 55 de 55; ningún problema en la API | Se ejecutaron `npm run test:caja-negra` (55 de 55) y `npm test` (131 de 131) | Aceptadas tal cual |
| Que las pruebas no pasen siempre | — | **Mutación deliberada**: se cambió `ownsOrAdmin` para que siempre devolviera `true` y se reinició la API | Fallaron 3 de 55 (`PUT` ajena 403, `DELETE` ajena 403 y `PUT` ajena inválida 403 antes que 400); al restaurar el código volvieron a pasar las 55. Aceptado: detectan una regresión de permisos |
| Puntos del README que interpretó (formato de `Location`, `mine=false`, orden con tildes, 429, correo mal formado, `/echo`, id no numérico) | Los comprobó a mano y recortó varias pruebas para no pasar de unas 60 | Se contrastó con el contrato y con las 131 pruebas de `supertest`, que sí cubren el id no numérico, el correo mal formado y `/echo` | Aceptado: lo recortado ya está cubierto por `npm test`; el orden exacto con tildes y el umbral del 429 quedan sin prueba de caja negra |
| Cobertura de roles | Anónimo: 401 en escrituras y `mine`; usuario: 403 en lo ajeno; administrador: modifica y borra cualquier asignatura | Se revisó contra la tabla de permisos del README | Correcta |

Limitaciones: las pruebas de caja negra dependen de que la API esté arrancada y con el seed (usuarios `admin@` y `usuario@asignaturas.test`), y los usuarios que crea `register` no se pueden borrar por la API (usan el patrón `auth-cn-…@asignaturas.test`, que el README indica cómo limpiar). Una incidencia del propio tester: la primera versión tenía 93 pruebas, más de las pedidas, y hubo que recortarla.

## 3. Agente code reviewer: `api/` y `client/src/`

El agente devolvió ningún GRAVE, 7 MEDIO y unos 25 LEVE. Se comprobó cada MEDIO.

| Hallazgo (gravedad) | Verificación | Decisión |
|---|---|---|
| `readId` acepta ids mayores que un entero de PostgreSQL y devuelve 500 en vez de 404 (MEDIO) | **Reproducido**: `GET /asignaturas/99999999999` devolvía 500 y el servidor registraba el código 22003 | **Corregido** en `asignaturasController.js` (el id debe ser ≤ 2147483647) con una prueba nueva en `api/tests/asignaturas.test.js` |
| `replace` y `update` pueden devolver `null` si otra petición borra la fila a la vez (MEDIO) | Visto en el código; no reproducido (necesita una carrera entre peticiones) | **Corregido** de forma defensiva: 404 en lugar de un error 500 |
| Un fallo de red en `getMe()` al recargar cierra la sesión y borra un token válido (MEDIO) | Visto en el código (`AuthContext.jsx`) | **Corregido**: solo un 401 cierra la sesión |
| Página fuera de rango con `total > 0` deja la pantalla en blanco (MEDIO) | Visto en el código; no reproducido | **Corregido**: se vuelve a la última página que existe |
| `db:seed` crea un admin con contraseña conocida y no tiene el bloqueo de producción de `db:reset` (MEDIO) | Visto en el código | **Corregido**: el seed se niega a ejecutarse con `NODE_ENV=production` |
| Sin límite de intentos propio en `/auth/login` y `/auth/register` (MEDIO) | Cierto: solo hay el límite global de 1000 por minuto | **No aplicado**: queda como limitación conocida (la práctica de partida y semana 8 usan un solo límite global; la protección contra fuerza bruta no es un requisito) |
| El rol viaja en el JWT y no se relee de la base (MEDIO) | Cierto, es el diseño de clase (token de 1 hora con `{ sub, role }`) | **No aplicado**: limitación conocida de la práctica |
| LEVE: `/echo/:message`, `listByOwner` sin uso, mensajes mezclados en inglés y español, `asyncHandler` redundante, `useEffect` repetido en 4 páginas (ya resuelto con el hook `useFetch` que pide el enunciado), `messageFor` sin 409/429/503, `localStorage` expuesto a XSS, `TIMESTAMP` sin zona, otros | Leídos; sin comprobar uno a uno | **No aplicados**: no afectan al enunciado. `/echo` y `asyncHandler` se mantienen a propósito (ejemplos de clase); el hook `useFetch` es el que pide el enunciado |

## 4. Defectos introducidos por la IA y cómo se detectaron

| Defecto | Quién lo introdujo | Cómo se detectó | Corrección |
|---|---|---|---|
| El listado del cliente parpadeaba al buscar: ocultaba la tabla mientras cargaba y pedía datos en cada tecla | El asistente de IA, en la primera versión del cliente React | El equipo lo vio en la pantalla al probar la búsqueda | Espera de 300 ms antes de pedir, la tabla anterior se mantiene (atenuada) durante la carga y se descartan las respuestas antiguas. Commit: `<enlace al commit de la corrección del parpadeo>` |
| `GET /asignaturas/99999999999` devolvía 500 en lugar de 404 | El asistente de IA, al escribir `readId` | Lo señaló el agente code reviewer y se reprodujo | Límite de 2147483647 y prueba nueva. Commit: `<enlace al commit de la corrección del id>` |
| El botón «Nueva asignatura» duplicado y la sección anidada de la propuesta del agente UX/UI | El agente `ux-ui` | Revisión de la propuesta contra el código | Se corrigieron al integrar la propuesta. Commit: `<enlace al commit de la integración de la vista>` |

## Reflexión sobre el tiempo ahorrado

Los agentes tardaron poco: unos 52 segundos la propuesta de UX/UI, unos 114 segundos el tester y unos 131 segundos la revisión del código. El tiempo de revisar cada propuesta lo puso una persona y no se cronometró. Ahorraron trabajo de lectura y dieron hallazgos reales (el 500 del id fuera de rango no lo habíamos visto). A cambio, la propuesta de diseño no salió lista para copiar: hubo que corregir tres cosas y, sin esa revisión, habríamos añadido un botón duplicado y regiones anidadas. El tester no encontró ningún fallo en la API, y su valor estuvo en dejar 55 comprobaciones de caja negra por roles que fallan cuando se rompen los permisos (lo comprobamos con una mutación). El revisor de código mezcla problemas reales con muchos avisos menores, y fue necesario comprobar cada uno antes de actuar.
