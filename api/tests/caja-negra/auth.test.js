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

const nuevoEmail = () => `auth-cn-${Date.now()}-${Math.floor(Math.random() * 1e6)}@asignaturas.test`;

test("anónimo: POST /auth/register crea un usuario member y responde 201", async () => {
  const email = nuevoEmail();
  const r = await call("POST", "/auth/register", { body: { email, password: "Clave12345" } });
  assert.equal(r.status, 201);
  assert.equal(r.body.email, email);
  assert.equal(r.body.role, "member");
  assert.equal(typeof r.body.id, "number");
});

test("anónimo: POST /auth/register ignora el rol enviado y crea member", async () => {
  const r = await call("POST", "/auth/register", {
    body: { email: nuevoEmail(), password: "Clave12345", role: "admin" },
  });
  assert.equal(r.status, 201);
  assert.equal(r.body.role, "member");
});

test("anónimo: POST /auth/register con correo repetido devuelve 409", async () => {
  const email = nuevoEmail();
  const a = await call("POST", "/auth/register", { body: { email, password: "Clave12345" } });
  assert.equal(a.status, 201);
  const b = await call("POST", "/auth/register", { body: { email, password: "Clave12345" } });
  assert.equal(b.status, 409);
});

test("anónimo: POST /auth/register con contraseña de 7 caracteres devuelve 400", async () => {
  const r = await call("POST", "/auth/register", { body: { email: nuevoEmail(), password: "Abc1234" } });
  assert.equal(r.status, 400);
  assert.ok(Array.isArray(r.body.errors));
});

test("administrador: POST /auth/login devuelve 200 con token y user admin", async () => {
  const r = await call("POST", "/auth/login", { body: creds.admin });
  assert.equal(r.status, 200);
  assert.equal(typeof r.body.token, "string");
  assert.equal(r.body.user.email, creds.admin.email);
  assert.equal(r.body.user.role, "admin");
});

test("usuario: POST /auth/login devuelve 200 con token y user member", async () => {
  const r = await call("POST", "/auth/login", { body: creds.usuario });
  assert.equal(r.status, 200);
  assert.equal(r.body.user.email, creds.usuario.email);
  assert.equal(r.body.user.role, "member");
});

test("anónimo: POST /auth/login con contraseña errónea devuelve 401 Invalid credentials", async () => {
  const r = await call("POST", "/auth/login", { body: { ...creds.usuario, password: "Incorrecta1" } });
  assert.equal(r.status, 401);
  assert.deepEqual(r.body, { error: "Invalid credentials" });
});

test("anónimo: POST /auth/login con correo desconocido devuelve el mismo 401", async () => {
  const r = await call("POST", "/auth/login", { body: { email: "nadie@asignaturas.test", password: "Incorrecta1" } });
  assert.equal(r.status, 401);
  assert.deepEqual(r.body, { error: "Invalid credentials" });
});

test("anónimo: POST /auth/login sin contraseña devuelve 400", async () => {
  const r = await call("POST", "/auth/login", { body: { email: creds.usuario.email } });
  assert.equal(r.status, 400);
  assert.ok(Array.isArray(r.body.errors));
});

test("usuario: GET /auth/me devuelve 200 con su id, email y role", async () => {
  const { token, user } = await login("usuario");
  const r = await call("GET", "/auth/me", { token });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { id: user.id, email: creds.usuario.email, role: "member" });
});

test("anónimo: GET /auth/me sin token devuelve 401 Missing token", async () => {
  const r = await call("GET", "/auth/me");
  assert.equal(r.status, 401);
  assert.deepEqual(r.body, { error: "Missing token" });
});

test("anónimo: GET /auth/me con token inválido devuelve 401 Invalid or expired token", async () => {
  const r = await call("GET", "/auth/me", { token: "esto.no.es.un.jwt" });
  assert.equal(r.status, 401);
  assert.deepEqual(r.body, { error: "Invalid or expired token" });
});

test("usuario: GET /auth/me con token manipulado devuelve 401", async () => {
  const { token } = await login("usuario");
  const [h, , s] = token.split(".");
  const payload = Buffer.from(JSON.stringify({ sub: 1, role: "admin" })).toString("base64url");
  const r = await call("GET", "/auth/me", { token: `${h}.${payload}.${s}` });
  assert.equal(r.status, 401);
});
