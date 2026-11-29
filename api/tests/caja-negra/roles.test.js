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

test("anónimo: PUT /asignaturas/:id devuelve 401", async (t) => {
  const { token } = await login("usuario");
  const a = await crearTemporal(t, token);
  const r = await call("PUT", `/asignaturas/${a.id}`, { body: valida() });
  assert.equal(r.status, 401);
  assert.deepEqual(r.body, { error: "Missing token" });
});

test("anónimo: DELETE /asignaturas/:id devuelve 401 y no borra", async (t) => {
  const { token } = await login("usuario");
  const a = await crearTemporal(t, token);
  const r = await call("DELETE", `/asignaturas/${a.id}`);
  assert.equal(r.status, 401);
  const g = await call("GET", `/asignaturas/${a.id}`);
  assert.equal(g.status, 200);
});

test("anónimo: DELETE con token inválido devuelve 401 Invalid or expired token", async (t) => {
  const { token } = await login("usuario");
  const a = await crearTemporal(t, token);
  const r = await call("DELETE", `/asignaturas/${a.id}`, { token: "basura.token.falso" });
  assert.equal(r.status, 401);
  assert.deepEqual(r.body, { error: "Invalid or expired token" });
});

test("usuario: PUT /asignaturas/:id ajena devuelve 403 Not your subject", async (t) => {
  const adm = await login("admin");
  const usr = await login("usuario");
  const ajena = await crearTemporal(t, adm.token);
  const r = await call("PUT", `/asignaturas/${ajena.id}`, { token: usr.token, body: valida() });
  assert.equal(r.status, 403);
  assert.deepEqual(r.body, { error: "Not your subject" });
});

test("usuario: DELETE /asignaturas/:id ajena devuelve 403 y no borra", async (t) => {
  const adm = await login("admin");
  const usr = await login("usuario");
  const ajena = await crearTemporal(t, adm.token);
  const r = await call("DELETE", `/asignaturas/${ajena.id}`, { token: usr.token });
  assert.equal(r.status, 403);
  const g = await call("GET", `/asignaturas/${ajena.id}`);
  assert.equal(g.status, 200);
});

test("usuario: PUT /asignaturas/:id ajena con cuerpo inválido devuelve 403 (antes que 400)", async (t) => {
  const adm = await login("admin");
  const usr = await login("usuario");
  const ajena = await crearTemporal(t, adm.token);
  const r = await call("PUT", `/asignaturas/${ajena.id}`, { token: usr.token, body: { nombre: "x" } });
  assert.equal(r.status, 403);
});

test("administrador: PUT /asignaturas/:id de otro usuario devuelve 200 y conserva ownerId", async (t) => {
  const adm = await login("admin");
  const usr = await login("usuario");
  const ajena = await crearTemporal(t, usr.token);
  const r = await call("PUT", `/asignaturas/${ajena.id}`, { token: adm.token, body: valida({ nombre: "Editada por admin" }) });
  assert.equal(r.status, 200);
  assert.equal(r.body.nombre, "Editada por admin");
  assert.equal(r.body.ownerId, usr.user.id);
});

test("administrador: PATCH /asignaturas/:id de otro usuario devuelve 200", async (t) => {
  const adm = await login("admin");
  const usr = await login("usuario");
  const ajena = await crearTemporal(t, usr.token);
  const r = await call("PATCH", `/asignaturas/${ajena.id}`, { token: adm.token, body: { creditos: 2 } });
  assert.equal(r.status, 200);
  assert.equal(r.body.creditos, 2);
});

test("administrador: DELETE /asignaturas/:id de otro usuario devuelve 204", async () => {
  const adm = await login("admin");
  const usr = await login("usuario");
  const c = await call("POST", "/asignaturas", { token: usr.token, body: valida() });
  assert.equal(c.status, 201);
  const r = await call("DELETE", `/asignaturas/${c.body.id}`, { token: adm.token });
  assert.equal(r.status, 204);
  const g = await call("GET", `/asignaturas/${c.body.id}`);
  assert.equal(g.status, 404);
});

test("administrador: PUT /asignaturas/:id ajena con cuerpo inválido devuelve 400", async (t) => {
  const adm = await login("admin");
  const usr = await login("usuario");
  const ajena = await crearTemporal(t, usr.token);
  const r = await call("PUT", `/asignaturas/${ajena.id}`, { token: adm.token, body: { nombre: "x" } });
  assert.equal(r.status, 400);
});

test("administrador: GET /asignaturas?mine=true solo devuelve las suyas", async (t) => {
  const adm = await login("admin");
  const usr = await login("usuario");
  const mia = await crearTemporal(t, adm.token);
  const deUsr = await crearTemporal(t, usr.token);
  const r = await call("GET", "/asignaturas?mine=true&limit=100", { token: adm.token });
  assert.equal(r.status, 200);
  assert.ok(r.body.items.some((i) => i.id === mia.id));
  assert.ok(!r.body.items.some((i) => i.id === deUsr.id));
  assert.ok(r.body.items.every((i) => i.ownerId === adm.user.id));
});
