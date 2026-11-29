// Errores del parser de JSON (express.json), en caja negra. Cubre la incidencia que señaló
// la revisión de la Práctica 1: un cuerpo demasiado grande debe dar 413 y no un 500.
// El parser va antes que la autenticación, así que el 413 no depende del token.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { api, login, ADMIN } = require("./helpers");

const grande = () => JSON.stringify({ nombre: "x".repeat(200 * 1024), creditos: 6, curso: 3, obligatoria: true, area: "etica" });

test("POST /asignaturas con más de 100 KB y sin token devuelve 413", async () => {
  const r = await api("POST", "/asignaturas", { rawBody: grande() });
  assert.equal(r.status, 413);
  assert.equal(typeof r.body.error, "string");
});

test("POST /asignaturas con más de 100 KB y con token devuelve 413", async () => {
  const token = await login(ADMIN);
  const r = await api("POST", "/asignaturas", { token, rawBody: grande() });
  assert.equal(r.status, 413);
});

test("PUT /asignaturas/1 con más de 100 KB devuelve 413 (no 404 ni 500)", async () => {
  const token = await login(ADMIN);
  const r = await api("PUT", "/asignaturas/1", { token, rawBody: grande() });
  assert.equal(r.status, 413);
});

test("POST /auth/login con más de 100 KB devuelve 413", async () => {
  const r = await api("POST", "/auth/login", { rawBody: JSON.stringify({ email: "a".repeat(200 * 1024), password: "x" }) });
  assert.equal(r.status, 413);
});

test("POST /asignaturas con JSON mal formado sigue devolviendo 400 en el campo body", async () => {
  const token = await login(ADMIN);
  const r = await api("POST", "/asignaturas", { token, rawBody: "{ no es json" });
  assert.equal(r.status, 400);
  assert.equal(r.body.errors[0].field, "body");
});

test("Un cuerpo justo por debajo del límite no da 413: pasa el parser y falla la validación", async () => {
  const token = await login(ADMIN);
  const cuerpo = JSON.stringify({ nombre: "x".repeat(90 * 1024), creditos: 6, curso: 3, obligatoria: true, area: "etica" });
  const r = await api("POST", "/asignaturas", { token, rawBody: cuerpo });
  assert.equal(r.status, 400);
});
