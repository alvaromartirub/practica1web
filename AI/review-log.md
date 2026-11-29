# Registro de revisión de los agentes

Cada fila es una aportación relevante de un agente: qué se pidió, qué devolvió, qué se comprobó y por qué se aceptó, se corrigió o se rechazó. Fecha de todas las entradas: 2026-11-02.

| Fecha | Aportación solicitada | Resultado del agente | Revisión realizada | Decisión y motivo |
|---|---|---|---|---|
| 2026-11-02 | Tester: probar la API como caja negra usando solo el README y escribir pruebas en `tests/` | 67 pruebas en `tests/health.test.js` y `tests/asignaturas.test.js` (`node:test` y `fetch`); el agente las ejecutó y pasaron 67 de 67 | Se ejecutaron en local con `node --test tests/*.test.js`: 67 de 67 | Aceptadas tal cual |
| 2026-11-02 | Tester: ejecutar con `npm test` | `npm test` falla en Node 24 («Cannot find module») porque el script era `node --test tests/`; el agente propone `node --test tests/*.test.js` y no lo cambia | Se reprodujo el fallo | Corregido por el equipo en `package.json`; ahora `npm test` da 67 de 67 |
| 2026-11-02 | Tester: puntos del README que tuvo que interpretar | Orden por `nombre` con tildes («Cálculo» después de «Computación»), tipos estrictos (`"6"` y `"true"` dan 400) y el 500, que no se puede probar desde fuera | Se contrastó con el hallazgo del reviewer sobre la ordenación | Tipos estrictos: aceptado. Orden con tildes: limitación anotada (ver R-02). 500: sin prueba |
| 2026-11-02 | Comprobar que las pruebas no pasan siempre: se cambió a propósito el `POST` para que devolviera 200 en vez de 201 | Fallaron 3 de las 67 pruebas (`200 !== 201`) | Se revirtió el cambio y volvieron a pasar las 67 | Aceptado: las pruebas detectan errores reales |
| 2026-11-02 | Code reviewer: revisar `src/` y `public/` con la skill `code-quality` | GRAVE: el asistente muestra la pregunta en lugar de la respuesta (`asistente.js:146`) | Se releyó el código y se reprodujo | Aceptado y corregido en `public/asistente.js` |
| 2026-11-02 | Code reviewer | MEDIO: la ordenación con `<`/`>` deja «Álgebra» y «Ética…» al final | Coincide con la observación del tester | Real, no corregido en esta entrega; mejora pendiente con `localeCompare` |
| 2026-11-02 | Code reviewer | MEDIO: la consulta del buscador no se codifica («I&D» da 400, «C++» y «#» fallan) | Se releyó el código: es real | Real, no corregido en esta entrega; mejora pendiente con `encodeURIComponent` |
| 2026-11-02 | Code reviewer | MEDIO: respuestas tardías del buscador pueden sobrescribir las nuevas | Real según el código | Real, no corregido en esta entrega; mejora pendiente |
| 2026-11-02 | Code reviewer | MEDIO: errores del cliente como 413 o 415 devuelven 500; el agente avisó de que no lo había ejecutado | Se probó: un cuerpo grande devuelve 500 en vez de 413 (cierto); una cabecera con charset devuelve 400, no 415 (falso) | 413: real, no corregido en esta entrega. 415: rechazado por no ser cierto |
| 2026-11-02 | Code reviewer | LEVE: código sin usar, duplicaciones, `className = 'acciones'` que falta, comentario del aviso incorrecto, etc. | Sin comprobar uno a uno | Anotados; no se aplican en esta entrega |
| 2026-11-02 | Code reviewer | LEVE: texto «Autores: Nombre Apellidos…» en `asignaturas.html` y menú distinto en cada página | Pendiente de comprobar en el repositorio | A corregir antes de entregar (nombres reales) |

**Por qué solo se corrigió el hallazgo grave.** El equipo decidió aplicar solo la corrección del GRAVE porque rompía una función visible del asistente. Los demás son casos límite o mejoras de calidad que no afectan a lo que pide el enunciado, y el equipo prefiere mantener el código simple y explicable. Quedan anotados aquí como mejoras conocidas.

## Correcciones tras la revisión del profesor (2026-11-29)

La corrección de la práctica señaló que un cuerpo demasiado grande daba 500 y que la suite verde no cubría esa incidencia conocida, además del parpadeo del buscador, los saltos de la tabla y la construcción de la consulta. Se aplicaron estos cambios. Las comprobaciones de esta tabla son las ejecutadas el 2026-11-29; la mutación de la fila 3 es deliberada y está declarada como tal.

| Fecha | Cambio | Comprobación realizada | Resultado | Decisión |
|---|---|---|---|---|
| 2026-11-29 | `src/app.js`: el manejador devuelve 413 `{"error":"Payload too large"}` para `entity.too.large` | Petición real con un cuerpo de 200 KB | 413 en `POST` y `PUT` | Corregido (era la limitación R-05 del reviewer) |
| 2026-11-29 | Nueva `tests/errores-parser.test.js` con 4 pruebas: 413 en `POST`, 413 en `PUT`, 400 con JSON mal formado, y un cuerpo de 90 KB que no debe dar 413 | `node --test tests/*.test.js` con la API en marcha | 71 de 71 (las 67 anteriores más las 4 nuevas) | Aceptadas: cubren la incidencia que la suite anterior no probaba |
| 2026-11-29 | Mutación deliberada: se desactivó a propósito la rama del 413 | Ejecutar la suite con la rama desactivada | Fallaron 2 de 71 (las pruebas de 413 de `POST` y `PUT`); al restaurarla volvieron a pasar las 71 | Aceptado: las pruebas detectan la regresión |
| 2026-11-29 | `public/app.js`: debounce de 300 ms en el buscador; la tabla permanece visible y atenuada al recargar; `AbortController` para aplicar solo la última respuesta | Prueba en navegador: escribir «datos» tecla a tecla; recarga con respuesta ralentizada | Una sola petición al escribir; la tabla seguía visible durante la carga | Corregido |
| 2026-11-29 | `public/app.js`: consulta construida con `URLSearchParams` | Buscar «I&D #1+» en el navegador | La petición salió como `search=I%26D+%231%2B` y se mostró la lista vacía en vez de un error | Corregido (era el hallazgo del reviewer sobre `&` y `#`) |
| 2026-11-29 | `public/app.js` y `styles.css`: confirmar y cancelar solo repintan la celda de acciones, ancho reservado en la columna y foco al botón equivalente | Prueba en navegador: medir la tabla antes y después de pulsar Eliminar; comprobar el foco con confirmar, cancelar y borrar | Tabla de 1036 px de ancho y 1211 px de alto en ambos casos; el foco pasa a Confirmar, vuelve a Eliminar de la misma fila al cancelar y va a Eliminar de la fila vecina al borrar | Corregido |
| 2026-11-29 | Enfocar el formulario al editar sin salto brusco (`preventScroll` y desplazamiento mínimo) | Prueba en navegador: pulsar Editar en la última fila | El foco queda en «nombre» y el formulario se ve | Corregido |

Queda abierta la ordenación con tildes («Álgebra» al final). No la señaló la corrección del profesor y se mantiene anotada como limitación conocida.

