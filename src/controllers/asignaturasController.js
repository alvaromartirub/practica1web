// src/controllers/asignaturasController.js — como ticketsController del L7.
// Aquí se juntan el ROL y la PROPIEDAD:
//   list/get/stats: públicos. Con ?mine=true (necesita token) solo las del usuario.
//   create:         el dueño sale del TOKEN, nunca del body.
//   put/patch/delete: solo el dueño o un admin (si no, 403).
// La validación del body/query la hace el middleware validate (en la ruta) y llega en req.valid.
const { asignaturas } = require("../models");
const { toApi, fromApi } = require("../mappers/asignaturaMapper");

// Un id válido es un entero positivo: "abc" o "1.5" no existen (404).
function leerId(texto) {
  return /^[1-9]\d*$/.test(texto) && Number.isSafeInteger(Number(texto)) ? Number(texto) : null;
}

function ownsOrAdmin(req, asignatura) {
  return req.user.role === "admin" || asignatura.owner_id === req.user.sub;
}

// Va en la ruta DESPUÉS de auth y ANTES de validate: así el orden de errores es
// 401 (auth) -> 404 -> 403 -> 400 (validate). Deja la asignatura en req.asignatura.
async function cargarPropia(req, res, next) {
  const id = leerId(req.params.id);
  const asignatura = id === null ? null : await asignaturas.findById(id);
  if (!asignatura) return res.status(404).json({ error: "Subject not found" });
  if (!ownsOrAdmin(req, asignatura)) return res.status(403).json({ error: "Not your subject" });
  req.asignatura = asignatura;
  next();
}

// ?mine=true pide sesión. Lista, total y estadísticas usan siempre el mismo alcance.
function alcance(req, res) {
  const { mine } = req.valid.query;
  if (mine && !req.user) {
    res.status(401).json({ error: "Missing token" });
    return null;
  }
  return mine ? { ownerId: req.user.sub } : {};
}

async function listAsignaturas(req, res) {
  const dueno = alcance(req, res);
  if (!dueno) return;
  const { search, area, obligatoria, curso, sort, order, page, limit } = req.valid.query;
  const { items, total } = await asignaturas.list({
    filtros: { search, area, obligatoria, curso, ...dueno },
    sort,
    order,
    page,
    limit,
  });
  res.json({ page, limit, total, items: items.map(toApi) });
}

async function getStats(req, res) {
  const dueno = alcance(req, res);
  if (!dueno) return;
  res.json(await asignaturas.stats(dueno));
}

async function getAsignatura(req, res) {
  const id = leerId(req.params.id);
  const asignatura = id === null ? null : await asignaturas.findById(id);
  if (!asignatura) return res.status(404).json({ error: "Subject not found" });
  res.json(toApi(asignatura));
}

async function createAsignatura(req, res) {
  const creada = await asignaturas.create(req.user.sub, fromApi(req.valid.body)); // dueño = quien tiene el token
  res.status(201).location(`/asignaturas/${creada.id}`).json(toApi(creada));
}

// PUT: sustituye la asignatura entera.
async function replaceAsignatura(req, res) {
  res.json(toApi(await asignaturas.replace(req.asignatura.id, fromApi(req.valid.body))));
}

// PATCH: cambia solo los campos enviados.
async function updateAsignatura(req, res) {
  res.json(toApi(await asignaturas.update(req.asignatura.id, fromApi(req.valid.body))));
}

async function deleteAsignatura(req, res) {
  await asignaturas.remove(req.asignatura.id);
  res.status(204).end();
}

module.exports = {
  ownsOrAdmin,
  cargarPropia,
  listAsignaturas,
  getStats,
  getAsignatura,
  createAsignatura,
  replaceAsignatura,
  updateAsignatura,
  deleteAsignatura,
};
