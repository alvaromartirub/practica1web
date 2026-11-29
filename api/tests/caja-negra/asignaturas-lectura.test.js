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

const CAMPOS = ["id", "nombre", "creditos", "curso", "obligatoria", "area", "ownerId", "createdAt"];

test("anónimo: GET /asignaturas devuelve 200 con page, limit, total e items por defecto", async () => {
  const r = await call("GET", "/asignaturas");
  assert.equal(r.status, 200);
  assert.equal(r.body.page, 1);
  assert.equal(r.body.limit, 10);
  assert.equal(typeof r.body.total, "number");
  assert.ok(r.body.total >= 26);
  assert.equal(r.body.items.length, 10);
});

test("anónimo: GET /asignaturas devuelve items con los campos del contrato", async () => {
  const r = await call("GET", "/asignaturas");
  for (const it of r.body.items) {
    for (const c of CAMPOS) assert.ok(c in it, `falta ${c}`);
    assert.equal(typeof it.obligatoria, "boolean");
    assert.equal(typeof it.ownerId, "number");
  }
});

test("anónimo: GET /asignaturas?limit=5&page=2 pagina y mantiene el total", async () => {
  const p1 = await call("GET", "/asignaturas?limit=5&page=1");
  const p2 = await call("GET", "/asignaturas?limit=5&page=2");
  assert.equal(p2.status, 200);
  assert.equal(p2.body.page, 2);
  assert.equal(p2.body.limit, 5);
  assert.equal(p2.body.items.length, 5);
  assert.equal(p2.body.total, p1.body.total);
  const ids1 = p1.body.items.map((i) => i.id);
  assert.ok(p2.body.items.every((i) => !ids1.includes(i.id)));
});

test("anónimo: GET /asignaturas?area=etica solo devuelve esa área", async () => {
  const r = await call("GET", "/asignaturas?area=etica&limit=100");
  assert.equal(r.status, 200);
  assert.ok(r.body.items.length > 0);
  assert.ok(r.body.items.every((i) => i.area === "etica"));
  assert.equal(r.body.total, r.body.items.length);
});

test("anónimo: GET /asignaturas?search busca en el nombre sin distinguir mayúsculas", async () => {
  const r = await call("GET", "/asignaturas?search=ALGEBRA&limit=100");
  assert.equal(r.status, 200);
  const r2 = await call("GET", "/asignaturas?search=lgebra&limit=100");
  assert.ok(r2.body.items.length > 0);
  assert.ok(r2.body.items.every((i) => i.nombre.toLowerCase().includes("lgebra")));
});

test("anónimo: GET /asignaturas?sort=creditos&order=desc ordena de mayor a menor", async () => {
  const r = await call("GET", "/asignaturas?sort=creditos&order=desc&limit=100");
  assert.equal(r.status, 200);
  const c = r.body.items.map((i) => i.creditos);
  assert.deepEqual(c, [...c].sort((a, b) => b - a));
});

test("anónimo: GET /asignaturas?mine=true sin token devuelve 401", async () => {
  const r = await call("GET", "/asignaturas?mine=true");
  assert.equal(r.status, 401);
});

test("usuario: GET /asignaturas?mine=true solo devuelve las suyas con total coherente", async () => {
  const { token, user } = await login("usuario");
  const r = await call("GET", "/asignaturas?mine=true&limit=100", { token });
  assert.equal(r.status, 200);
  assert.ok(r.body.items.every((i) => i.ownerId === user.id));
  assert.equal(r.body.total, r.body.items.length);
  const todas = await call("GET", "/asignaturas");
  assert.ok(r.body.total <= todas.body.total);
});

test("anónimo: GET /asignaturas/stats devuelve 200 con el resumen", async () => {
  const r = await call("GET", "/asignaturas/stats");
  assert.equal(r.status, 200);
  const b = r.body;
  assert.equal(typeof b.total, "number");
  assert.equal(b.obligatorias + b.optativas, b.total);
  assert.equal(typeof b.creditosTotales, "number");
  assert.equal(Object.values(b.porArea).reduce((a, n) => a + n, 0), b.total);
  assert.equal(Object.values(b.porCurso).reduce((a, n) => a + n, 0), b.total);
});

test("anónimo: GET /asignaturas/stats?mine=true sin token devuelve 401", async () => {
  const r = await call("GET", "/asignaturas/stats?mine=true");
  assert.equal(r.status, 401);
});

test("usuario: GET /asignaturas/stats?mine=true coincide con el total de su listado", async () => {
  const { token } = await login("usuario");
  const s = await call("GET", "/asignaturas/stats?mine=true", { token });
  const l = await call("GET", "/asignaturas?mine=true", { token });
  assert.equal(s.status, 200);
  assert.equal(s.body.total, l.body.total);
});

test("anónimo: GET /asignaturas/stats con un parámetro que no es mine devuelve 400", async () => {
  const r = await call("GET", "/asignaturas/stats?area=etica");
  assert.equal(r.status, 400);
});

test("anónimo: GET /asignaturas/:id devuelve 200 con la asignatura", async () => {
  const lista = await call("GET", "/asignaturas?limit=1");
  const esperada = lista.body.items[0];
  const r = await call("GET", `/asignaturas/${esperada.id}`);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, esperada);
});

test("anónimo: GET /asignaturas/:id inexistente devuelve 404 Subject not found", async () => {
  const r = await call("GET", "/asignaturas/99999999");
  assert.equal(r.status, 404);
  assert.deepEqual(r.body, { error: "Subject not found" });
});
