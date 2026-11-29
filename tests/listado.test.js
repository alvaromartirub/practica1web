const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { api, ADMIN, USER, login, registerUser, createSubject, deleteSubjects, unique } = require("./helpers");

let adminToken;
let owner; // usuario nuevo, dueño de todos los datos de este fichero
let other;
const created = [];
const tag = `zq${unique().replace(/[^a-z0-9]/g, "")}`; // palabra única para buscar solo mis datos

// nombre -> datos
const data = [
  { nombre: `Álgebra ${tag}`, creditos: 6, curso: 1, obligatoria: true, area: "matematicas" },
  { nombre: `Bases de datos ${tag}`, creditos: 4, curso: 2, obligatoria: true, area: "datos-ia" },
  { nombre: `Zoología ${tag}`, creditos: 3, curso: 2, obligatoria: false, area: "etica" },
  { nombre: `Cálculo ${tag}`, creditos: 6, curso: 3, obligatoria: false, area: "matematicas" },
  { nombre: `Redes ${tag}`, creditos: 5, curso: 3, obligatoria: true, area: "sistemas" },
];

before(async () => {
  adminToken = await login(ADMIN);
  owner = await registerUser();
  other = await registerUser();
  for (const d of data) created.push((await createSubject(owner.token, d)).id);
});

after(async () => {
  await deleteSubjects(adminToken, created);
});

const list = (qs, token) => api("GET", `/asignaturas?search=${tag}${qs ? "&" + qs : ""}`, { token });
const names = (r) => r.body.items.map((i) => i.nombre.replace(` ${tag}`, ""));

// ---------- visibilidad ----------

test("GET /asignaturas sin token devuelve 200 con page, limit, total e items", async () => {
  const r = await api("GET", "/asignaturas");
  assert.equal(r.status, 200);
  assert.equal(r.body.page, 1);
  assert.equal(r.body.limit, 10);
  assert.equal(typeof r.body.total, "number");
  assert.ok(Array.isArray(r.body.items));
  assert.ok(r.body.items.length <= 10);
  assert.ok(r.body.total >= 26);
});

test("GET /asignaturas devuelve los campos del contrato en cada elemento", async () => {
  const r = await list("");
  assert.equal(r.status, 200);
  for (const item of r.body.items) {
    assert.deepEqual(Object.keys(item).sort(), ["area", "createdAt", "creditos", "curso", "id", "nombre", "obligatoria", "ownerId"]);
  }
});

test("GET /asignaturas ve asignaturas de todos, también autenticado como otro usuario", async () => {
  const anon = await list("");
  const asOther = await list("", other.token);
  const asAdmin = await list("", adminToken);
  assert.equal(anon.body.total, 5);
  assert.equal(asOther.body.total, 5);
  assert.equal(asAdmin.body.total, 5);
});

// ---------- mine ----------

test("GET /asignaturas?mine=true sin token devuelve 401", async () => {
  const r = await api("GET", "/asignaturas?mine=true");
  assert.equal(r.status, 401);
  assert.equal(typeof r.body.error, "string");
});

test("GET /asignaturas?mine=true con token inválido devuelve 401", async () => {
  const r = await api("GET", "/asignaturas?mine=true", { token: "basura" });
  assert.equal(r.status, 401);
});

test("GET /asignaturas?mine=true devuelve solo las del usuario y su total", async () => {
  const r = await api("GET", "/asignaturas?mine=true", { token: owner.token });
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 5);
  assert.equal(r.body.items.length, 5);
  assert.ok(r.body.items.every((i) => i.ownerId === owner.id));
});

test("GET /asignaturas?mine=true de un usuario sin asignaturas devuelve total 0 e items vacío", async () => {
  const fresh = await registerUser();
  const r = await api("GET", "/asignaturas?mine=true", { token: fresh.token });
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 0);
  assert.deepEqual(r.body.items, []);
});

test("GET /asignaturas?mine=true del usuario de demostración devuelve al menos sus 5 iniciales", async () => {
  const token = await login(USER);
  const r = await api("GET", "/asignaturas?mine=true&limit=100", { token });
  assert.equal(r.status, 200);
  assert.ok(r.body.total >= 5, `total=${r.body.total}`); // 5 iniciales (otros procesos pueden añadir más)
  assert.equal(new Set(r.body.items.map((i) => i.ownerId)).size, 1);
});

test("GET /asignaturas?mine=true combina con search y filtros", async () => {
  const r = await api("GET", `/asignaturas?mine=true&search=${tag}&area=matematicas`, { token: owner.token });
  assert.equal(r.body.total, 2);
  const none = await api("GET", `/asignaturas?mine=true&search=${tag}`, { token: other.token });
  assert.equal(none.body.total, 0);
});

// ---------- search y filtros ----------

test("GET /asignaturas?search ignora mayúsculas y minúsculas", async () => {
  const r = await api("GET", `/asignaturas?search=${tag.toUpperCase()}`);
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 5);
  const r2 = await api("GET", `/asignaturas?search=${encodeURIComponent("BASES DE DATOS " + tag)}`);
  assert.equal(r2.body.total, 1);
});

test("GET /asignaturas?search busca texto contenido en el nombre", async () => {
  const r = await api("GET", `/asignaturas?search=${encodeURIComponent("ases de dat")}&mine=true`, { token: owner.token });
  assert.equal(r.body.total, 1);
});

test("GET /asignaturas?search=% no se trata como comodín", async () => {
  const r = await api("GET", `/asignaturas?search=${encodeURIComponent("%")}`);
  assert.equal(r.status, 200);
  assert.ok(r.body.items.every((i) => i.nombre.includes("%")));
  assert.equal(r.body.total, r.body.items.length === 0 ? 0 : r.body.total);
});

test("GET /asignaturas?search=_ no se trata como comodín", async () => {
  const r = await api("GET", `/asignaturas?search=${encodeURIComponent("_")}`);
  assert.equal(r.status, 200);
  assert.ok(r.body.items.every((i) => i.nombre.includes("_")));
});

test("GET /asignaturas?search con % escapado solo casa con el texto literal", async () => {
  const mine = await registerUser();
  const tag2 = `lit${unique().replace(/[^a-z0-9]/g, "")}`;
  const s = await createSubject(mine.token, { nombre: `Cien%puro ${tag2}` });
  created.push(s.id);
  const lit = await api("GET", `/asignaturas?search=${encodeURIComponent("n%p")}&mine=true`, { token: mine.token });
  assert.equal(lit.status, 200);
  assert.deepEqual(lit.body.items.map((i) => i.id), [s.id]);
  const wild = await api("GET", `/asignaturas?search=${encodeURIComponent("Cien%" + "zzzz")}&mine=true`, { token: mine.token });
  assert.equal(wild.body.total, 0);
  const under = await api("GET", `/asignaturas?search=${encodeURIComponent("Cien_puro")}&mine=true`, { token: mine.token });
  assert.equal(under.body.total, 0);
});

test("GET /asignaturas?area filtra por área", async () => {
  const r = await list("area=matematicas");
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 2);
  assert.ok(r.body.items.every((i) => i.area === "matematicas"));
});

test("GET /asignaturas?obligatoria=true y false filtran", async () => {
  const t = await list("obligatoria=true");
  const f = await list("obligatoria=false");
  assert.equal(t.body.total, 3);
  assert.ok(t.body.items.every((i) => i.obligatoria === true));
  assert.equal(f.body.total, 2);
  assert.ok(f.body.items.every((i) => i.obligatoria === false));
});

test("GET /asignaturas?curso filtra por curso", async () => {
  const r = await list("curso=2");
  assert.equal(r.body.total, 2);
  assert.ok(r.body.items.every((i) => i.curso === 2));
});

test("GET /asignaturas combina varios filtros", async () => {
  const r = await list("area=matematicas&obligatoria=false&curso=3");
  assert.equal(r.body.total, 1);
  assert.equal(r.body.items[0].nombre, `Cálculo ${tag}`);
});

test("GET /asignaturas con filtros sin resultados devuelve 200, total 0 e items vacío", async () => {
  const r = await list("area=programacion");
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 0);
  assert.deepEqual(r.body.items, []);
});

// ---------- orden ----------

test("GET /asignaturas ordena por nombre asc por defecto, con tildes (Álgebra antes que Bases)", async () => {
  const r = await list("");
  assert.deepEqual(names(r), ["Álgebra", "Bases de datos", "Cálculo", "Redes", "Zoología"]);
});

test("GET /asignaturas?order=desc invierte el orden por nombre", async () => {
  const r = await list("sort=nombre&order=desc");
  assert.deepEqual(names(r), ["Zoología", "Redes", "Cálculo", "Bases de datos", "Álgebra"]);
});

test("GET /asignaturas?sort=creditos&order=desc ordena por créditos con desempate por id", async () => {
  const r = await list("sort=creditos&order=desc");
  const credits = r.body.items.map((i) => i.creditos);
  assert.deepEqual(credits, [6, 6, 5, 4, 3]);
  assert.ok(r.body.items[0].id < r.body.items[1].id, "empate: id ascendente");
});

test("GET /asignaturas?sort=curso&order=asc ordena por curso", async () => {
  const r = await list("sort=curso&order=asc");
  const cursos = r.body.items.map((i) => i.curso);
  assert.deepEqual(cursos, [...cursos].sort((a, b) => a - b));
});

test("GET /asignaturas?sort=area ordena por área", async () => {
  const r = await list("sort=area&order=asc");
  const areas = r.body.items.map((i) => i.area);
  assert.deepEqual(areas, ["datos-ia", "etica", "matematicas", "matematicas", "sistemas"]);
});

// ---------- paginación ----------

test("GET /asignaturas con limit y page: total se calcula antes de paginar", async () => {
  const p1 = await list("limit=2&page=1");
  const p2 = await list("limit=2&page=2");
  const p3 = await list("limit=2&page=3");
  for (const p of [p1, p2, p3]) assert.equal(p.body.total, 5);
  assert.equal(p1.body.items.length, 2);
  assert.equal(p2.body.items.length, 2);
  assert.equal(p3.body.items.length, 1);
  assert.equal(p2.body.page, 2);
  assert.equal(p2.body.limit, 2);
  assert.deepEqual([...names(p1), ...names(p2), ...names(p3)], ["Álgebra", "Bases de datos", "Cálculo", "Redes", "Zoología"]);
});

test("GET /asignaturas con página fuera de rango devuelve 200, items vacío y total correcto", async () => {
  const r = await list("page=99");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.items, []);
  assert.equal(r.body.total, 5);
  assert.equal(r.body.page, 99);
});

test("GET /asignaturas acepta limit=100 y limit=1", async () => {
  assert.equal((await list("limit=100")).status, 200);
  const r = await list("limit=1");
  assert.equal(r.status, 200);
  assert.equal(r.body.items.length, 1);
});

// ---------- 400 en parámetros ----------

const bad = [
  "foo=1",
  "page=0",
  "page=-1",
  "page=abc",
  "page=1.5",
  "limit=0",
  "limit=101",
  "limit=abc",
  "sort=otro",
  "order=arriba",
  "area=otra",
  "obligatoria=si",
  "curso=0",
  "curso=6",
  "curso=x",
  "mine=false",
  "page=1&page=2",
  "sort=nombre&sort=creditos",
];
for (const qs of bad) {
  test(`GET /asignaturas?${qs} devuelve 400`, async () => {
    const r = await api("GET", `/asignaturas?${qs}`, { token: owner.token });
    assert.equal(r.status, 400);
    assert.ok(Array.isArray(r.body.errors), "cuerpo con errors");
  });
}

// ---------- stats ----------

test("GET /asignaturas/stats sin token devuelve 200 con la forma del contrato", async () => {
  const r = await api("GET", "/asignaturas/stats");
  assert.equal(r.status, 200);
  for (const k of ["total", "obligatorias", "optativas", "creditosTotales"]) assert.equal(typeof r.body[k], "number", k);
  assert.equal(typeof r.body.porArea, "object");
  assert.equal(typeof r.body.porCurso, "object");
  assert.ok(r.body.total >= 26);
  assert.equal(r.body.obligatorias + r.body.optativas, r.body.total);
  const sumArea = Object.values(r.body.porArea).reduce((a, b) => a + b, 0);
  const sumCurso = Object.values(r.body.porCurso).reduce((a, b) => a + b, 0);
  assert.equal(sumArea, r.body.total);
  assert.equal(sumCurso, r.body.total);
});

test("GET /asignaturas/stats?mine=true sin token devuelve 401", async () => {
  const r = await api("GET", "/asignaturas/stats?mine=true");
  assert.equal(r.status, 401);
});

test("GET /asignaturas/stats?mine=true calcula el resumen del usuario", async () => {
  const r = await api("GET", "/asignaturas/stats?mine=true", { token: owner.token });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, {
    total: 5,
    obligatorias: 3,
    optativas: 2,
    creditosTotales: 24,
    porArea: { "datos-ia": 1, etica: 1, matematicas: 2, sistemas: 1 },
    porCurso: { 1: 1, 2: 2, 3: 2 },
  });
});

test("GET /asignaturas/stats?mine=true de un usuario sin asignaturas devuelve ceros", async () => {
  const fresh = await registerUser();
  const r = await api("GET", "/asignaturas/stats?mine=true", { token: fresh.token });
  assert.equal(r.status, 200);
  assert.equal(r.body.total, 0);
  assert.equal(r.body.obligatorias, 0);
  assert.equal(r.body.optativas, 0);
  assert.equal(r.body.creditosTotales, 0);
});

test("GET /asignaturas/stats?mine=true del usuario de demostración suma al menos 5", async () => {
  const token = await login(USER);
  const r = await api("GET", "/asignaturas/stats?mine=true", { token });
  assert.equal(r.status, 200);
  assert.ok(r.body.total >= 5, `total=${r.body.total}`);
});

test("GET /asignaturas/stats?mine=true no se ve afectado por asignaturas de otro usuario", async () => {
  const before = await api("GET", "/asignaturas/stats?mine=true", { token: other.token });
  assert.equal(before.body.total, 0);
});

test("GET /asignaturas/stats con parámetro desconocido devuelve 400", async () => {
  const r = await api("GET", "/asignaturas/stats?foo=1");
  assert.equal(r.status, 400);
});

test("GET /asignaturas/stats?mine=false devuelve 400", async () => {
  const r = await api("GET", "/asignaturas/stats?mine=false");
  assert.equal(r.status, 400);
});
