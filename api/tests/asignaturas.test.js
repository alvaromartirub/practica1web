const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { api, ADMIN, login, registerUser, validSubject, createSubject, deleteSubjects } = require("./helpers");

let adminToken;
let alice; // propietaria
let bob; // otro usuario
const created = [];

before(async () => {
  adminToken = await login(ADMIN);
  alice = await registerUser();
  bob = await registerUser();
});

after(async () => {
  await deleteSubjects(adminToken, created);
});

async function make(token, overrides) {
  const s = await createSubject(token, overrides);
  created.push(s.id);
  return s;
}

const fieldsOf = (r) => r.body.errors.map((e) => e.field);

// ---------- POST ----------

test("POST /asignaturas como usuario devuelve 201, Location y la asignatura con su ownerId", async () => {
  const payload = validSubject();
  const r = await api("POST", "/asignaturas", { token: alice.token, body: payload });
  assert.equal(r.status, 201);
  created.push(r.body.id);
  assert.match(r.headers.get("location"), new RegExp(`/asignaturas/${r.body.id}$`));
  assert.equal(r.body.nombre, payload.nombre);
  assert.equal(r.body.creditos, 6);
  assert.equal(r.body.curso, 2);
  assert.equal(r.body.obligatoria, true);
  assert.equal(r.body.area, "programacion");
  assert.equal(r.body.ownerId, alice.id);
  assert.ok(!Number.isNaN(Date.parse(r.body.createdAt)));
});

test("POST /asignaturas como administrador devuelve 201 con ownerId del administrador", async () => {
  const me = await api("GET", "/auth/me", { token: adminToken });
  const r = await api("POST", "/asignaturas", { token: adminToken, body: validSubject() });
  assert.equal(r.status, 201);
  created.push(r.body.id);
  assert.equal(r.body.ownerId, me.body.id);
});

test("POST /asignaturas sin token devuelve 401", async () => {
  const r = await api("POST", "/asignaturas", { body: validSubject() });
  assert.equal(r.status, 401);
  assert.equal(typeof r.body.error, "string");
});

test("POST /asignaturas con token inválido devuelve 401", async () => {
  const r = await api("POST", "/asignaturas", { token: "basura", body: validSubject() });
  assert.equal(r.status, 401);
});

test("POST /asignaturas ignora id, ownerId y createdAt del cuerpo", async () => {
  const r = await api("POST", "/asignaturas", {
    token: alice.token,
    body: { ...validSubject(), id: 999999, ownerId: bob.id, createdAt: "2000-01-01T00:00:00.000Z", extra: "x" },
  });
  assert.equal(r.status, 201);
  created.push(r.body.id);
  assert.notEqual(r.body.id, 999999);
  assert.equal(r.body.ownerId, alice.id);
  assert.notEqual(r.body.createdAt, "2000-01-01T00:00:00.000Z");
  assert.equal(r.body.extra, undefined);
});

test("POST /asignaturas con cuerpo vacío devuelve 400 con un error por cada campo obligatorio", async () => {
  const r = await api("POST", "/asignaturas", { token: alice.token, body: {} });
  assert.equal(r.status, 400);
  for (const f of ["nombre", "creditos", "curso", "obligatoria", "area"]) {
    assert.ok(fieldsOf(r).includes(f), `falta error para ${f}`);
  }
  for (const e of r.body.errors) assert.equal(typeof e.message, "string");
});

test("POST /asignaturas devuelve todos los errores a la vez", async () => {
  const r = await api("POST", "/asignaturas", {
    token: alice.token,
    body: { nombre: "ab", creditos: 13, curso: 0, obligatoria: "true", area: "otra" },
  });
  assert.equal(r.status, 400);
  assert.deepEqual([...new Set(fieldsOf(r))].sort(), ["area", "creditos", "curso", "nombre", "obligatoria"]);
});

test("POST /asignaturas rechaza tipos como cadena (\"6\") con 400", async () => {
  const r = await api("POST", "/asignaturas", { token: alice.token, body: validSubject({ creditos: "6" }) });
  assert.equal(r.status, 400);
  assert.ok(fieldsOf(r).includes("creditos"));
});

test("POST /asignaturas rechaza obligatoria como cadena con 400", async () => {
  const r = await api("POST", "/asignaturas", { token: alice.token, body: validSubject({ obligatoria: "true" }) });
  assert.equal(r.status, 400);
  assert.ok(fieldsOf(r).includes("obligatoria"));
});

test("POST /asignaturas rechaza creditos no enteros con 400", async () => {
  const r = await api("POST", "/asignaturas", { token: alice.token, body: validSubject({ creditos: 2.5 }) });
  assert.equal(r.status, 400);
  assert.ok(fieldsOf(r).includes("creditos"));
});

test("POST /asignaturas valida los límites de creditos (0 y 13 fallan, 1 y 12 valen)", async () => {
  for (const bad of [0, 13]) {
    const r = await api("POST", "/asignaturas", { token: alice.token, body: validSubject({ creditos: bad }) });
    assert.equal(r.status, 400, `creditos=${bad}`);
  }
  for (const ok of [1, 12]) {
    const r = await api("POST", "/asignaturas", { token: alice.token, body: validSubject({ creditos: ok }) });
    assert.equal(r.status, 201, `creditos=${ok}`);
    created.push(r.body.id);
  }
});

test("POST /asignaturas valida los límites de curso (0 y 6 fallan, 1 y 5 valen)", async () => {
  for (const bad of [0, 6]) {
    const r = await api("POST", "/asignaturas", { token: alice.token, body: validSubject({ curso: bad }) });
    assert.equal(r.status, 400, `curso=${bad}`);
  }
  for (const ok of [1, 5]) {
    const r = await api("POST", "/asignaturas", { token: alice.token, body: validSubject({ curso: ok }) });
    assert.equal(r.status, 201, `curso=${ok}`);
    created.push(r.body.id);
  }
});

test("POST /asignaturas valida el nombre (2 y 81 caracteres fallan; 3 y 80 valen)", async () => {
  for (const bad of ["ab", "a".repeat(81)]) {
    const r = await api("POST", "/asignaturas", { token: alice.token, body: validSubject({ nombre: bad }) });
    assert.equal(r.status, 400, `longitud=${bad.length}`);
    assert.ok(fieldsOf(r).includes("nombre"));
  }
  for (const ok of ["abc", "b".repeat(80)]) {
    const r = await api("POST", "/asignaturas", { token: alice.token, body: validSubject({ nombre: ok }) });
    assert.equal(r.status, 201, `longitud=${ok.length}`);
    created.push(r.body.id);
  }
});

test("POST /asignaturas quita los espacios sobrantes del nombre", async () => {
  const r = await api("POST", "/asignaturas", { token: alice.token, body: validSubject({ nombre: "  Nombre con espacios  " }) });
  assert.equal(r.status, 201);
  created.push(r.body.id);
  assert.equal(r.body.nombre, "Nombre con espacios");
});

test("POST /asignaturas con area fuera de la lista devuelve 400 en area", async () => {
  const r = await api("POST", "/asignaturas", { token: alice.token, body: validSubject({ area: "cocina" }) });
  assert.equal(r.status, 400);
  assert.ok(fieldsOf(r).includes("area"));
});

test("POST /asignaturas con JSON mal formado devuelve 400 con field body", async () => {
  const r = await api("POST", "/asignaturas", { token: alice.token, rawBody: '{"nombre": "x",' });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.some((e) => e.field === "body"));
});

// ---------- GET detalle ----------

test("GET /asignaturas/:id sin token devuelve 200 con la asignatura", async () => {
  const s = await make(alice.token);
  const r = await api("GET", `/asignaturas/${s.id}`);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, s);
});

test("GET /asignaturas/:id inexistente devuelve 404 Subject not found", async () => {
  const r = await api("GET", "/asignaturas/987654321");
  assert.equal(r.status, 404);
  assert.deepEqual(r.body, { error: "Subject not found" });
});

test("GET /asignaturas/:id fuera del rango de la columna devuelve 404 y no 500", async () => {
  for (const id of ["2147483648", "99999999999", "9007199254740993"]) {
    const r = await api("GET", `/asignaturas/${id}`);
    assert.equal(r.status, 404, `id ${id}`);
    assert.deepEqual(r.body, { error: "Subject not found" });
  }
});

test("GET /asignaturas/:id no numérico devuelve 404", async () => {
  const r = await api("GET", "/asignaturas/abc");
  assert.equal(r.status, 404);
});

// ---------- PUT ----------

test("PUT /asignaturas/:id del propietario devuelve 200 y reemplaza los campos", async () => {
  const s = await make(alice.token);
  const next = { nombre: `Reemplazada ${s.id}`, creditos: 3, curso: 4, obligatoria: false, area: "etica" };
  const r = await api("PUT", `/asignaturas/${s.id}`, { token: alice.token, body: next });
  assert.equal(r.status, 200);
  assert.deepEqual({ ...r.body, id: undefined, ownerId: undefined, createdAt: undefined }, { ...next, id: undefined, ownerId: undefined, createdAt: undefined });
  assert.equal(r.body.id, s.id);
  assert.equal(r.body.ownerId, alice.id);
  assert.equal(r.body.createdAt, s.createdAt);
  const again = await api("GET", `/asignaturas/${s.id}`);
  assert.equal(again.body.nombre, next.nombre);
});

test("PUT /asignaturas/:id incompleto devuelve 400 con los campos que faltan", async () => {
  const s = await make(alice.token);
  const r = await api("PUT", `/asignaturas/${s.id}`, { token: alice.token, body: { nombre: "Solo el nombre" } });
  assert.equal(r.status, 400);
  for (const f of ["creditos", "curso", "obligatoria", "area"]) assert.ok(fieldsOf(r).includes(f), f);
  const again = await api("GET", `/asignaturas/${s.id}`);
  assert.equal(again.body.nombre, s.nombre);
});

test("PUT /asignaturas/:id no permite fijar id ni ownerId", async () => {
  const s = await make(alice.token);
  const r = await api("PUT", `/asignaturas/${s.id}`, {
    token: alice.token,
    body: { ...validSubject(), id: 123456, ownerId: bob.id },
  });
  assert.equal(r.status, 200);
  assert.equal(r.body.id, s.id);
  assert.equal(r.body.ownerId, alice.id);
});

test("PUT /asignaturas/:id sin token devuelve 401", async () => {
  const s = await make(alice.token);
  const r = await api("PUT", `/asignaturas/${s.id}`, { body: validSubject() });
  assert.equal(r.status, 401);
});

test("PUT /asignaturas/:id de otro usuario devuelve 403 y no modifica", async () => {
  const s = await make(alice.token);
  const r = await api("PUT", `/asignaturas/${s.id}`, { token: bob.token, body: validSubject() });
  assert.equal(r.status, 403);
  assert.equal(typeof r.body.error, "string");
  const again = await api("GET", `/asignaturas/${s.id}`);
  assert.equal(again.body.nombre, s.nombre);
});

test("PUT /asignaturas/:id como administrador sobre una ajena devuelve 200 y conserva el propietario", async () => {
  const s = await make(alice.token);
  const next = validSubject({ nombre: `Editada por admin ${s.id}` });
  const r = await api("PUT", `/asignaturas/${s.id}`, { token: adminToken, body: next });
  assert.equal(r.status, 200);
  assert.equal(r.body.nombre, next.nombre);
  assert.equal(r.body.ownerId, alice.id);
});

test("PUT /asignaturas/:id inexistente devuelve 404 aunque el cuerpo sea inválido", async () => {
  const r = await api("PUT", "/asignaturas/987654321", { token: alice.token, body: {} });
  assert.equal(r.status, 404);
});

test("PUT /asignaturas/:id inexistente sin token devuelve 401 (401 antes que 404)", async () => {
  const r = await api("PUT", "/asignaturas/987654321", { body: validSubject() });
  assert.equal(r.status, 401);
});

test("PUT /asignaturas/:id ajena con cuerpo inválido devuelve 403 (403 antes que 400)", async () => {
  const s = await make(alice.token);
  const r = await api("PUT", `/asignaturas/${s.id}`, { token: bob.token, body: {} });
  assert.equal(r.status, 403);
});

// ---------- PATCH ----------

test("PATCH /asignaturas/:id modifica solo los campos enviados", async () => {
  const s = await make(alice.token);
  const r = await api("PATCH", `/asignaturas/${s.id}`, { token: alice.token, body: { creditos: 9 } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ...s, creditos: 9 });
});

test("PATCH /asignaturas/:id con cuerpo vacío devuelve 400", async () => {
  const s = await make(alice.token);
  const r = await api("PATCH", `/asignaturas/${s.id}`, { token: alice.token, body: {} });
  assert.equal(r.status, 400);
  assert.ok(Array.isArray(r.body.errors));
});

test("PATCH /asignaturas/:id con valor inválido devuelve 400 en ese campo y no cambia nada", async () => {
  const s = await make(alice.token);
  const r = await api("PATCH", `/asignaturas/${s.id}`, { token: alice.token, body: { curso: 9 } });
  assert.equal(r.status, 400);
  assert.ok(fieldsOf(r).includes("curso"));
  const again = await api("GET", `/asignaturas/${s.id}`);
  assert.equal(again.body.curso, s.curso);
});

test("PATCH /asignaturas/:id descarta id y ownerId", async () => {
  const s = await make(alice.token);
  const r = await api("PATCH", `/asignaturas/${s.id}`, {
    token: alice.token,
    body: { creditos: 4, id: 777777, ownerId: bob.id },
  });
  assert.equal(r.status, 200);
  assert.equal(r.body.id, s.id);
  assert.equal(r.body.ownerId, alice.id);
  assert.equal(r.body.creditos, 4);
});

test("PATCH /asignaturas/:id solo con campos desconocidos devuelve 400", async () => {
  const s = await make(alice.token);
  const r = await api("PATCH", `/asignaturas/${s.id}`, { token: alice.token, body: { ownerId: bob.id } });
  assert.equal(r.status, 400);
  const again = await api("GET", `/asignaturas/${s.id}`);
  assert.equal(again.body.ownerId, alice.id);
});

test("PATCH /asignaturas/:id sin token devuelve 401", async () => {
  const s = await make(alice.token);
  const r = await api("PATCH", `/asignaturas/${s.id}`, { body: { creditos: 2 } });
  assert.equal(r.status, 401);
});

test("PATCH /asignaturas/:id de otro usuario devuelve 403", async () => {
  const s = await make(alice.token);
  const r = await api("PATCH", `/asignaturas/${s.id}`, { token: bob.token, body: { creditos: 2 } });
  assert.equal(r.status, 403);
  const again = await api("GET", `/asignaturas/${s.id}`);
  assert.equal(again.body.creditos, s.creditos);
});

test("PATCH /asignaturas/:id como administrador sobre una ajena devuelve 200", async () => {
  const s = await make(alice.token);
  const r = await api("PATCH", `/asignaturas/${s.id}`, { token: adminToken, body: { area: "etica" } });
  assert.equal(r.status, 200);
  assert.equal(r.body.area, "etica");
  assert.equal(r.body.ownerId, alice.id);
});

test("PATCH /asignaturas/:id inexistente devuelve 404", async () => {
  const r = await api("PATCH", "/asignaturas/987654321", { token: alice.token, body: { creditos: 2 } });
  assert.equal(r.status, 404);
  assert.deepEqual(r.body, { error: "Subject not found" });
});

test("PATCH /asignaturas/:id con id no numérico devuelve 404", async () => {
  const r = await api("PATCH", "/asignaturas/abc", { token: alice.token, body: { creditos: 2 } });
  assert.equal(r.status, 404);
});

test("PATCH /asignaturas/:id con JSON mal formado devuelve 400 con field body", async () => {
  const s = await make(alice.token);
  const r = await api("PATCH", `/asignaturas/${s.id}`, { token: alice.token, rawBody: "{no json" });
  assert.equal(r.status, 400);
  assert.ok(r.body.errors.some((e) => e.field === "body"));
});

// ---------- DELETE ----------

test("DELETE /asignaturas/:id del propietario devuelve 204 sin cuerpo y luego 404", async () => {
  const s = await make(alice.token);
  const r = await api("DELETE", `/asignaturas/${s.id}`, { token: alice.token });
  assert.equal(r.status, 204);
  assert.equal(r.text, "");
  const again = await api("GET", `/asignaturas/${s.id}`);
  assert.equal(again.status, 404);
});

test("DELETE /asignaturas/:id sin token devuelve 401 y no borra", async () => {
  const s = await make(alice.token);
  const r = await api("DELETE", `/asignaturas/${s.id}`);
  assert.equal(r.status, 401);
  assert.equal((await api("GET", `/asignaturas/${s.id}`)).status, 200);
});

test("DELETE /asignaturas/:id de otro usuario devuelve 403 y no borra", async () => {
  const s = await make(alice.token);
  const r = await api("DELETE", `/asignaturas/${s.id}`, { token: bob.token });
  assert.equal(r.status, 403);
  assert.equal((await api("GET", `/asignaturas/${s.id}`)).status, 200);
});

test("DELETE /asignaturas/:id como administrador sobre una ajena devuelve 204", async () => {
  const s = await make(alice.token);
  const r = await api("DELETE", `/asignaturas/${s.id}`, { token: adminToken });
  assert.equal(r.status, 204);
  assert.equal((await api("GET", `/asignaturas/${s.id}`)).status, 404);
});

test("DELETE /asignaturas/:id inexistente devuelve 404", async () => {
  const r = await api("DELETE", "/asignaturas/987654321", { token: alice.token });
  assert.equal(r.status, 404);
  assert.deepEqual(r.body, { error: "Subject not found" });
});

test("DELETE /asignaturas/:id inexistente sin token devuelve 401", async () => {
  const r = await api("DELETE", "/asignaturas/987654321");
  assert.equal(r.status, 401);
});
