const { test } = require("node:test");
const assert = require("node:assert/strict");
const { api, ADMIN, USER, unique } = require("./helpers");

const newEmail = () => `auth-${unique()}@asignaturas.test`;

test("POST /auth/register devuelve 201 con id y email", async () => {
  const email = newEmail();
  const r = await api("POST", "/auth/register", { body: { email, password: "Clave12345" } });
  assert.equal(r.status, 201);
  assert.equal(typeof r.body.id, "number");
  assert.equal(r.body.email, email);
  assert.equal(r.body.password, undefined);
});

test("POST /auth/register ignora el campo role y crea un usuario ordinario", async () => {
  const email = newEmail();
  const reg = await api("POST", "/auth/register", { body: { email, password: "Clave12345", role: "admin" } });
  assert.equal(reg.status, 201);
  const login = await api("POST", "/auth/login", { body: { email, password: "Clave12345" } });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.role, "member");
});

test("POST /auth/register con correo repetido devuelve 409", async () => {
  const email = newEmail();
  const body = { email, password: "Clave12345" };
  assert.equal((await api("POST", "/auth/register", { body })).status, 201);
  const r = await api("POST", "/auth/register", { body });
  assert.equal(r.status, 409);
  assert.equal(typeof r.body.error, "string");
});

test("POST /auth/register con correo repetido en otras mayúsculas devuelve 409", async () => {
  const email = newEmail();
  assert.equal((await api("POST", "/auth/register", { body: { email, password: "Clave12345" } })).status, 201);
  const r = await api("POST", "/auth/register", { body: { email: email.toUpperCase(), password: "Clave12345" } });
  assert.equal(r.status, 409);
});

test("POST /auth/register con correo inválido devuelve 400 con error en email", async () => {
  const r = await api("POST", "/auth/register", { body: { email: "no-es-correo", password: "Clave12345" } });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.some((e) => e.field === "email"));
});

test("POST /auth/register con contraseña corta (7) devuelve 400 con error en password", async () => {
  const r = await api("POST", "/auth/register", { body: { email: newEmail(), password: "1234567" } });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.some((e) => e.field === "password"));
});

test("POST /auth/register con contraseña de 73 caracteres devuelve 400", async () => {
  const r = await api("POST", "/auth/register", { body: { email: newEmail(), password: "a".repeat(73) } });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.some((e) => e.field === "password"));
});

test("POST /auth/register acepta contraseñas de 8 y 72 caracteres", async () => {
  const a = await api("POST", "/auth/register", { body: { email: newEmail(), password: "a".repeat(8) } });
  const b = await api("POST", "/auth/register", { body: { email: newEmail(), password: "a".repeat(72) } });
  assert.equal(a.status, 201);
  assert.equal(b.status, 201);
});

test("POST /auth/register sin cuerpo devuelve 400 con errores por campo", async () => {
  const r = await api("POST", "/auth/register", { body: {} });
  assert.equal(r.status, 400);
  const fields = r.body.errors.map((e) => e.field);
  assert.ok(fields.includes("email"));
  assert.ok(fields.includes("password"));
});

test("POST /auth/login con administrador devuelve 200, token y role admin", async () => {
  const r = await api("POST", "/auth/login", { body: ADMIN });
  assert.equal(r.status, 200);
  assert.equal(typeof r.body.token, "string");
  assert.equal(r.body.user.email, ADMIN.email);
  assert.equal(r.body.user.role, "admin");
  assert.equal(typeof r.body.user.id, "number");
});

test("POST /auth/login con usuario devuelve 200 y role member", async () => {
  const r = await api("POST", "/auth/login", { body: USER });
  assert.equal(r.status, 200);
  assert.equal(r.body.user.role, "member");
});

test("POST /auth/login con contraseña incorrecta devuelve 401", async () => {
  const r = await api("POST", "/auth/login", { body: { email: USER.email, password: "Incorrecta1" } });
  assert.equal(r.status, 401);
  assert.equal(typeof r.body.error, "string");
});

test("POST /auth/login con correo inexistente devuelve 401 con el mismo mensaje", async () => {
  const wrongPass = await api("POST", "/auth/login", { body: { email: USER.email, password: "Incorrecta1" } });
  const noUser = await api("POST", "/auth/login", { body: { email: newEmail(), password: "Incorrecta1" } });
  assert.equal(noUser.status, 401);
  assert.deepEqual(noUser.body, wrongPass.body);
});

test("POST /auth/login sin cuerpo válido devuelve 400", async () => {
  const r = await api("POST", "/auth/login", { body: {} });
  assert.equal(r.status, 400);
  assert.ok(Array.isArray(r.body.errors));
});

test("GET /auth/me con token devuelve id, email y role", async () => {
  const login = await api("POST", "/auth/login", { body: USER });
  const r = await api("GET", "/auth/me", { token: login.body.token });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { id: login.body.user.id, email: USER.email, role: "member" });
});

test("GET /auth/me como administrador devuelve role admin", async () => {
  const login = await api("POST", "/auth/login", { body: ADMIN });
  const r = await api("GET", "/auth/me", { token: login.body.token });
  assert.equal(r.status, 200);
  assert.equal(r.body.role, "admin");
});

test("GET /auth/me sin token devuelve 401", async () => {
  const r = await api("GET", "/auth/me");
  assert.equal(r.status, 401);
  assert.equal(typeof r.body.error, "string");
});

test("GET /auth/me con token basura devuelve 401", async () => {
  const r = await api("GET", "/auth/me", { token: "esto.no.es.un.jwt" });
  assert.equal(r.status, 401);
});

test("GET /auth/me con esquema de autorización distinto de Bearer devuelve 401", async () => {
  const login = await api("POST", "/auth/login", { body: USER });
  const r = await api("GET", "/auth/me", { headers: { Authorization: `Token ${login.body.token}` } });
  assert.equal(r.status, 401);
});
