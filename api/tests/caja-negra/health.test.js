const { test } = require("node:test");
const assert = require("node:assert/strict");

const baseUrl = process.env.BASE_URL || "http://localhost:3000";

async function call(method, path, { token, body, rawBody } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (rawBody !== undefined) {
    payload = rawBody;
    headers["Content-Type"] = "application/json";
  } else if (body !== undefined) {
    payload = JSON.stringify(body);
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(baseUrl + path, { method, headers, body: payload });
  const text = await res.text();
  let json;
  try { json = text ? JSON.parse(text) : undefined; } catch { json = undefined; }
  return { status: res.status, headers: res.headers, text, body: json };
}

const creds = {
  admin: { email: "admin@asignaturas.test", password: "Admin1234" },
  usuario: { email: "usuario@asignaturas.test", password: "Usuario1234" },
};

async function login(rol) {
  const r = await call("POST", "/auth/login", { body: creds[rol] });
  assert.equal(r.status, 200, `login de ${rol} debe dar 200`);
  return { token: r.body.token, user: r.body.user };
}

const valida = (extra = {}) => ({
  nombre: `Prueba CN ${Date.now()}-${Math.floor(Math.random() * 1e6)}`,
  creditos: 6, curso: 2, obligatoria: true, area: "programacion", ...extra,
});

// Crea una asignatura con el token dado y la borra al terminar el test (como admin).
async function crearTemporal(t, token, extra) {
  const r = await call("POST", "/asignaturas", { token, body: valida(extra) });
  assert.equal(r.status, 201, "la creación de apoyo debe dar 201");
  const id = r.body.id;
  t.after(async () => {
    const adm = await login("admin");
    await call("DELETE", `/asignaturas/${id}`, { token: adm.token });
  });
  return r.body;
}

test("anónimo: GET /health devuelve 200 {status:ok}", async () => {
  const r = await call("GET", "/health");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { status: "ok" });
});

test("anónimo: GET /health/db devuelve 200 {status:ok, database:ready}", async () => {
  const r = await call("GET", "/health/db");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { status: "ok", database: "ready" });
});

test("anónimo: GET /ruta-inexistente devuelve 404 Route not found", async () => {
  const r = await call("GET", "/ruta-inexistente");
  assert.equal(r.status, 404);
  assert.deepEqual(r.body, { error: "Route not found" });
});

test("anónimo: POST /auth/login con JSON mal formado devuelve 400 con field body", async () => {
  const r = await call("POST", "/auth/login", { rawBody: "{no es json" });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.some((e) => e.field === "body"));
});

test("anónimo: POST /auth/login con cuerpo de más de 100 KB devuelve 413", async () => {
  const r = await call("POST", "/auth/login", {
    body: { email: "a@b.c", password: "x".repeat(150 * 1024) },
  });
  assert.equal(r.status, 413);
  assert.deepEqual(r.body, { error: "Payload too large" });
});
