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

test("usuario: POST /asignaturas crea y devuelve 201, Location y ownerId propio", async (t) => {
  const { token, user } = await login("usuario");
  const datos = valida();
  const r = await call("POST", "/asignaturas", { token, body: datos });
  assert.equal(r.status, 201);
  t.after(async () => { await call("DELETE", `/asignaturas/${r.body.id}`, { token }); });
  assert.match(r.headers.get("location") || "", new RegExp(`/asignaturas/${r.body.id}$`));
  assert.equal(r.body.nombre, datos.nombre);
  assert.equal(r.body.ownerId, user.id);
  assert.ok(r.body.createdAt);
});

test("usuario: POST /asignaturas ignora id y ownerId enviados por el cliente", async (t) => {
  const { token, user } = await login("usuario");
  const r = await call("POST", "/asignaturas", { token, body: { ...valida(), id: 99999, ownerId: 1 } });
  assert.equal(r.status, 201);
  t.after(async () => { await call("DELETE", `/asignaturas/${r.body.id}`, { token }); });
  assert.notEqual(r.body.id, 99999);
  assert.equal(r.body.ownerId, user.id);
});

test("anónimo: POST /asignaturas devuelve 401 Missing token", async () => {
  const r = await call("POST", "/asignaturas", { body: valida() });
  assert.equal(r.status, 401);
  assert.deepEqual(r.body, { error: "Missing token" });
});

test("usuario: POST /asignaturas con todos los campos inválidos devuelve 400 con todos los fallos", async () => {
  const { token } = await login("usuario");
  const r = await call("POST", "/asignaturas", {
    token, body: { nombre: "ab", creditos: 13, curso: 6, obligatoria: "si", area: "otra" },
  });
  assert.equal(r.status, 400);
  const campos = r.body.errors.map((e) => e.field);
  for (const c of ["nombre", "creditos", "curso", "obligatoria", "area"]) assert.ok(campos.includes(c), `falta ${c}`);
});

test("usuario: POST /asignaturas rechaza tipos como texto (\"6\" y \"true\")", async () => {
  const { token } = await login("usuario");
  const r = await call("POST", "/asignaturas", { token, body: { ...valida(), creditos: "6", obligatoria: "true" } });
  assert.equal(r.status, 400);
});

test("usuario: PUT /asignaturas/:id propia reemplaza y devuelve 200", async (t) => {
  const { token } = await login("usuario");
  const creada = await crearTemporal(t, token);
  const nuevo = valida({ nombre: "Nombre reemplazado", creditos: 9, curso: 3, obligatoria: false, area: "etica" });
  const r = await call("PUT", `/asignaturas/${creada.id}`, { token, body: nuevo });
  assert.equal(r.status, 200);
  assert.deepEqual({ ...r.body, id: undefined, ownerId: undefined, createdAt: undefined },
    { ...nuevo, id: undefined, ownerId: undefined, createdAt: undefined });
  assert.equal(r.body.id, creada.id);
  assert.equal(r.body.ownerId, creada.ownerId);
});

test("usuario: PUT /asignaturas/:id propia con un campo ausente devuelve 400", async (t) => {
  const { token } = await login("usuario");
  const creada = await crearTemporal(t, token);
  const { area, ...incompleto } = valida();
  const r = await call("PUT", `/asignaturas/${creada.id}`, { token, body: incompleto });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.some((e) => e.field === "area"));
});

test("usuario: PATCH /asignaturas/:id propia cambia solo el campo enviado", async (t) => {
  const { token } = await login("usuario");
  const creada = await crearTemporal(t, token);
  const r = await call("PATCH", `/asignaturas/${creada.id}`, { token, body: { creditos: 4 } });
  assert.equal(r.status, 200);
  assert.equal(r.body.creditos, 4);
  assert.equal(r.body.nombre, creada.nombre);
  assert.equal(r.body.area, creada.area);
});

test("usuario: PATCH /asignaturas/:id propia con cuerpo vacío devuelve 400", async (t) => {
  const { token } = await login("usuario");
  const creada = await crearTemporal(t, token);
  const r = await call("PATCH", `/asignaturas/${creada.id}`, { token, body: {} });
  assert.equal(r.status, 400);
});

test("usuario: DELETE /asignaturas/:id propia devuelve 204 sin cuerpo y luego 404", async () => {
  const { token } = await login("usuario");
  const c = await call("POST", "/asignaturas", { token, body: valida() });
  assert.equal(c.status, 201);
  const r = await call("DELETE", `/asignaturas/${c.body.id}`, { token });
  assert.equal(r.status, 204);
  assert.equal(r.text, "");
  const g = await call("GET", `/asignaturas/${c.body.id}`);
  assert.equal(g.status, 404);
});

test("usuario: PUT /asignaturas/:id inexistente devuelve 404 Subject not found", async () => {
  const { token } = await login("usuario");
  const r = await call("PUT", "/asignaturas/99999999", { token, body: valida() });
  assert.equal(r.status, 404);
  assert.deepEqual(r.body, { error: "Subject not found" });
});

test("usuario: PUT /asignaturas/:id inexistente con cuerpo inválido devuelve 404 (antes que 400)", async () => {
  const { token } = await login("usuario");
  const r = await call("PUT", "/asignaturas/99999999", { token, body: { nombre: "x" } });
  assert.equal(r.status, 404);
});
