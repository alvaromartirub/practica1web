const { test } = require("node:test");
const assert = require("node:assert/strict");
const { api } = require("./helpers");

test("GET /health devuelve status ok", async () => {
  const r = await api("GET", "/health");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { status: "ok" });
});

test("GET /health/db confirma que la base de datos está preparada", async () => {
  const r = await api("GET", "/health/db");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { status: "ok", database: "ready" });
});

test("GET /echo/:message devuelve el mensaje", async () => {
  const r = await api("GET", "/echo/hola");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { echo: "hola" });
});

test("GET /ruta-inexistente devuelve 404 Route not found", async () => {
  const r = await api("GET", "/ruta-que-no-existe");
  assert.equal(r.status, 404);
  assert.deepEqual(r.body, { error: "Route not found" });
});
