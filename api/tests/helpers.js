// tests/helpers.js — utilidades comunes de los tests (como el L7: node:test + supertest).
// Caja negra: solo se hacen peticiones HTTP a la app (request(app)); los tests no miran el código.
// La app se prueba dentro del mismo proceso, por eso NO hace falta arrancar el servidor, pero sí
// PostgreSQL con las migraciones y el seed (usuarios de demostración).
const { after } = require("node:test");
const request = require("supertest");
const createApp = require("../src/app");
const createPool = require("../src/db/pool");
const { jwtSecret } = require("../src/config"); // config.js ya lee el .env

const db = createPool();
const app = createApp({ db, secret: jwtSecret() });

// Cierra el pool de PostgreSQL al terminar; si no, el proceso de test no acaba.
process.nextTick(() => {
  after(async () => {
    if (db && db.end) await db.end();
  });
});

const ADMIN = { email: "admin@asignaturas.test", password: "Admin1234" };
const USER = { email: "usuario@asignaturas.test", password: "Usuario1234" };

let counter = 0;
function unique() {
  counter += 1;
  return `${Date.now().toString(36)}${process.pid.toString(36)}${counter}${Math.random().toString(36).slice(2, 6)}`;
}

// Envuelve supertest para devolver { status, headers, text, body }.
async function api(method, path, { token, body, rawBody, headers = {} } = {}) {
  let req = request(app)[method.toLowerCase()](path);
  if (token) req = req.set("Authorization", `Bearer ${token}`);
  for (const [nombre, valor] of Object.entries(headers)) req = req.set(nombre, valor);
  if (rawBody !== undefined) req = req.set("Content-Type", "application/json").send(rawBody);
  else if (body !== undefined) req = req.send(body);
  const res = await req;
  let json;
  try {
    json = res.text ? JSON.parse(res.text) : undefined;
  } catch {
    json = undefined;
  }
  return { status: res.status, headers: { get: (nombre) => res.headers[nombre.toLowerCase()] }, text: res.text, body: json };
}

async function login(credentials) {
  const r = await api("POST", "/auth/login", { body: credentials });
  if (r.status !== 200) throw new Error(`login fallido (${r.status}) para ${credentials.email}`);
  return r.body.token;
}

async function registerUser() {
  const email = `tester-${unique()}@asignaturas.test`;
  const password = "Clave12345";
  const r = await api("POST", "/auth/register", { body: { email, password } });
  if (r.status !== 201) throw new Error(`registro fallido (${r.status})`);
  const token = await login({ email, password });
  return { id: r.body.id, email, password, token };
}

function validSubject(overrides = {}) {
  return {
    nombre: `Asignatura de prueba ${unique()}`,
    creditos: 6,
    curso: 2,
    obligatoria: true,
    area: "programacion",
    ...overrides,
  };
}

async function createSubject(token, overrides = {}) {
  const r = await api("POST", "/asignaturas", { token, body: validSubject(overrides) });
  if (r.status !== 201) throw new Error(`creación fallida (${r.status}): ${r.text}`);
  return r.body;
}

async function deleteSubjects(adminToken, ids) {
  for (const id of ids) {
    await api("DELETE", `/asignaturas/${id}`, { token: adminToken });
  }
}

module.exports = { ADMIN, USER, unique, api, login, registerUser, validSubject, createSubject, deleteSubjects };
