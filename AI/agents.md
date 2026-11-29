# Agentes de IA · Práctica 2

Este documento recoge los agentes de la práctica 2: cómo están configurados, qué contrato recibieron, qué prompt se usó y qué resultado dieron. Lo que se aceptó, corrigió o descartó, con las comprobaciones, está en [`review-log.md`](review-log.md).

La documentación completa de los agentes de la práctica 1 (tester y code reviewer sobre la API en memoria y `public/`) sigue en el historial: `git show p1-entrega:AI/agents.md`.

## Resumen

| Agente | Qué hace | Herramientas | Configuración | Estado en P2 |
|---|---|---|---|---|
| `ux-ui` | Propone (sin aplicar) una versión mejorada de una vista de `client/src/` | Read, Glob, Write | `.claude/agents/ux-ui.md` | **Ejecutado** sobre la lista de asignaturas |
| `code-reviewer` | Agente de la P1: revisa el código (caja blanca, solo lectura) | Read, Glob, Grep | `.claude/agents/code-reviewer.md` + skill `code-quality` | **Ejecutado** sobre `api/` y `client/src/` |
| `api-tester` | Prueba la API en caja negra a partir del README, con roles (agente de la P1, adaptado a la P2) | Read, Glob, Write, Edit, Bash | `.claude/agents/api-tester.md` + skill `api-test-conventions` | **Ejecutado** sobre la API completa |

**Cómo se ejecutaron.** Los agentes se lanzaron durante una sesión de trabajo con el asistente de IA (Claude) como subagentes que siguen las instrucciones y las reglas de su archivo de `.claude/agents/`. Cada uno recibió solo lo que indica su contrato. La revisión y la integración de lo que devolvieron las hizo el equipo con ayuda del asistente; los detalles están en el registro.

## Agente UX/UI (el que exige la práctica 2)

**Función.** Propone el JSX y el CSS de una vista mejorada, sin tocar `client/src/`. Una persona revisa la propuesta antes de integrarla.

### Contrato recibido

- La web de la práctica 1 como única fuente de diseño: `public/styles.css`, las páginas `public/*.html` y las imágenes que ya estaban en `public/` (`logo_cunef.png`, `ia_ciencia_de_datos.jpg`, `noticia_promocion.webp`).
- La vista que debía mejorar y los componentes que usa (`client/src/pages/AsignaturasPage.jsx` y sus componentes) y el `client/src/index.css` actual.
- Reglas: no modificar nada de `client/src/` ni de `api/` (solo puede crear ficheros en `AI/propuestas/`); un único enfoque de estilos (CSS normal, sin Tailwind, CSS-in-JS ni estilos en línea); HTML semántico, foco visible y al menos un punto de corte responsive; `key` estable en las listas; mantener los hooks, las llamadas a la API, las rutas y los estados de carga, error y vacío.

### Prompt usado

```text
Actúa como el agente definido en .claude/agents/ux-ui.md y sigue sus instrucciones y reglas.
Propón una versión mejorada de la vista de la LISTA de asignaturas:
client/src/pages/AsignaturasPage.jsx (lee también los componentes que usa y client/src/index.css).
Escribe la propuesta en AI/propuestas/ux-ui-asignaturas.jsx (el JSX completo de la vista y,
como comentario al final, los cambios de CSS). Mantén los hooks, llamadas a la API, rutas y
estados de carga/error/vacío. Termina con el informe corto que pide el agente.
```

### Resultado del agente

Propuesta en [`propuestas/ux-ui-asignaturas.jsx`](propuestas/ux-ui-asignaturas.jsx) (se conserva tal como la devolvió el agente). El agente tardó unos 52 segundos. Según su informe, cambia:

- La página se divide en secciones con `h2` y `aria-labelledby` (resumen y listado), como `public/asignaturas.html`.
- La portada pasa de `div` a `header`, con borde inferior naranja.
- Los mensajes de borrado suben bajo la portada.
- Contador con el total junto al título del listado.
- Un botón «Nueva asignatura» para quien tiene sesión.
- Aviso «Actualizando resultados…» solo para lectores de pantalla.
- CSS: resumen en 4 columnas, cabecera de tabla azul, hover turquesa, estado vacío discontinuo, paginación separada, `prefers-reduced-motion` y puntos de corte de 768 px y 640 px.
- El agente avisó de que **no probó** la propuesta.

### Qué se comprobó al integrarla

Integración, defectos encontrados y correcciones en [`review-log.md`](review-log.md). La vista integrada es `client/src/pages/AsignaturasPage.jsx` y las reglas de CSS están en `client/src/index.css`.

## Agente code reviewer

**Función.** Lee el código y dice si está bien o mal: errores, casos sin controlar, seguridad y claridad. No modifica nada.

- **Contrato:** `api/src/`, `api/db/` y `client/src/`, y los criterios de `.claude/skills/code-quality/SKILL.md`.
- **Prompt:** revisar esas carpetas con los criterios de la skill, indicar fichero y línea, gravedad (GRAVE, MEDIO o LEVE) y arreglo, y decir «no verificado» cuando no se pueda confirmar en el código.
- **Resultado** (unos 131 segundos): ningún GRAVE, 7 MEDIO y unos 25 LEVE. Los hallazgos y lo que se hizo con cada uno están en el registro.

## Agente tester (caja negra, con roles)

**Función.** Comprueba que la API se comporta como dice su contrato, sin mirar el código. Es el agente de la práctica 1, adaptado a la práctica 2 (autenticación, permisos por rol, listado con `total`, `?mine=true`).

### Contrato recibido

Solo el `README.md` de la raíz (campos del recurso, tablas de endpoints, códigos de error, roles y credenciales de demostración) y la API en marcha en `http://localhost:3000` con el seed aplicado. No tiene acceso a `api/src/`, `api/db/` ni `client/`, y solo puede escribir en `api/tests/caja-negra/`.

### Configuración

`.claude/agents/api-tester.md` y la skill `.claude/skills/api-test-conventions/SKILL.md` (`node:test` y `fetch`, un fichero por tema, un test por comportamiento, los roles anónimo, usuario y administrador, y el orden de errores 401, 404, 403 y 400). Se ejecutan con `npm run test:caja-negra` desde `api/`, con la API arrancada. Son independientes de las 131 pruebas de `npm test` (`supertest`).

### Prompt usado

```text
Actúa como el agente definido en .claude/agents/api-tester.md y aplica la skill api-test-conventions.
Eres un tester de CAJA NEGRA: el único archivo del proyecto que puedes leer es README.md.
Escribe en api/tests/caja-negra/ pruebas con node:test y fetch para los tres roles (anónimo,
usuario y administrador) con las credenciales del README, con casos válidos, errores y resultados
esperados según los roles. Ejecútalas con npm run test:caja-negra y termina con el informe corto.
```

### Comprobaciones generadas

El agente tardó unos 114 segundos y escribió **55 pruebas en 5 ficheros** de `api/tests/caja-negra/` (la primera pasada tenía 93 y se recortaron para quedarse en unas 60):

| Fichero | Pruebas | Qué comprueba |
|---|---|---|
| `health.test.js` | 5 | `/health`, `/health/db`, 404 de ruta inexistente, JSON mal formado (400) y cuerpo grande (413) |
| `auth.test.js` | 13 | Registro (201, rol `member`, 409, 400), login (200, mismo 401 para correo y contraseña erróneos, 400) y `/auth/me` (401 sin token, basura o manipulado) |
| `asignaturas-lectura.test.js` | 14 | Listado `{ page, limit, total, items }`, filtros, orden, 400 por parámetros inválidos, `mine=true` (401 sin token), `/stats` y detalle (200 y 404) |
| `asignaturas-escritura.test.js` | 12 | `POST` (201, `Location`, dueño del token, `id` ignorado, 400 con todos los errores, tipos estrictos, 401), `PUT`, `PATCH` y `DELETE` propios, y 404 antes que 400 |
| `roles.test.js` | 11 | Anónimo (401), usuario sobre lo ajeno (403, antes que 400) y administrador (puede modificar y borrar, conserva el dueño) |

Resultado del agente: 55 de 55 pasan y **no encontró ningún problema en la API**. Puntos del README que tuvo que interpretar: el cuerpo de `/echo`, la validación del correo en el registro, el formato de `Location`, `mine=false`, el orden exacto con tildes, el umbral del 429, el id no numérico y el token manipulado. La revisión de los resultados está en [`review-log.md`](review-log.md).
