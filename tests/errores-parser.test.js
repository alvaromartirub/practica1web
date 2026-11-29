// Errores del parser de JSON (express.json). Caja negra: solo peticiones HTTP.
// Estas pruebas cubren la incidencia que la revisión señaló: un cuerpo demasiado
// grande debe dar 413 y no un 500.
const { test } = require("node:test");
const assert = require("node:assert/strict");

const baseUrl = process.env.BASE_URL || "http://localhost:3000";

function enviar(body) {
  return fetch(`${baseUrl}/asignaturas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

test("POST /asignaturas con un cuerpo de más de 100 KB devuelve 413", async () => {
  const grande = JSON.stringify({ nombre: "x".repeat(200 * 1024), creditos: 6, curso: 3, obligatoria: true, area: "etica" });
  const response = await enviar(grande);
  assert.equal(response.status, 413);
  assert.deepEqual(await response.json(), { error: "Payload too large" });
});

test("PUT /asignaturas/1 con un cuerpo de más de 100 KB devuelve 413 (no 404 ni 500)", async () => {
  const grande = JSON.stringify({ nombre: "x".repeat(200 * 1024) });
  const response = await fetch(`${baseUrl}/asignaturas/1`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: grande,
  });
  assert.equal(response.status, 413);
});

test("POST /asignaturas con JSON mal formado sigue devolviendo 400", async () => {
  const response = await enviar("{ no es json");
  assert.equal(response.status, 400);
  const datos = await response.json();
  assert.equal(datos.errors[0].field, "body");
});

test("POST /asignaturas con un cuerpo justo por debajo del límite no da 413", async () => {
  const response = await enviar(JSON.stringify({ nombre: "x".repeat(90 * 1024), creditos: 6, curso: 3, obligatoria: true, area: "etica" }));
  assert.equal(response.status, 400); // pasa el parser; la validación rechaza el nombre
});
