// src/controllers/asignaturasController.js — como tasksController de la semana 8 y ticketsController del L7.
// Aquí se juntan el ROL y la PROPIEDAD:
//   list/get/stats: públicos. Con ?mine=true (necesita token) solo las del usuario.
//   create:         el dueño sale del TOKEN, nunca del body.
//   put/patch/delete: solo el dueño o un admin (si no, 403).
// La validación del body/query la hace el middleware validate (en la ruta) y llega en req.valid.
// Los errores se lanzan con httpError y los recoge el errorHandler.
const httpError = require("../utils/httpError");
const { toApi, fromApi } = require("../mappers/asignaturaMapper");

// Un id válido es un entero positivo que cabe en la columna (SERIAL = int4, máximo 2147483647):
// "abc", "1.5" o un número demasiado grande no existen (404), no llegan a SQL.
function readId(texto) {
  return /^[1-9]\d*$/.test(texto) && Number(texto) <= 2147483647 ? Number(texto) : null;
}

function ownsOrAdmin(req, asignatura) {
  return req.user.role === "admin" || asignatura.owner_id === req.user.sub;
}

function createAsignaturasController({ asignaturasModel }) {
  // Va en la ruta DESPUÉS de auth y ANTES de validate: así el orden de errores es
  // 401 (auth) -> 404 -> 403 -> 400 (validate). Deja la asignatura en req.asignatura.
  async function requireOwned(req, res, next) {
    const id = readId(req.params.id);
    const asignatura = id === null ? null : await asignaturasModel.findById(id);
    if (!asignatura) throw httpError(404, "Subject not found");
    if (!ownsOrAdmin(req, asignatura)) throw httpError(403, "Not your subject");
    req.asignatura = asignatura;
    next();
  }

  // ?mine=true pide sesión. Lista, total y estadísticas usan siempre el mismo alcance.
  function scope(req) {
    const { mine } = req.valid.query;
    if (mine && !req.user) throw httpError(401, "Missing token");
    return mine ? { ownerId: req.user.sub } : {};
  }

  async function list(req, res) {
    const dueno = scope(req);
    const { search, area, obligatoria, curso, sort, order, page, limit } = req.valid.query;
    const { items, total } = await asignaturasModel.list({
      filtros: { search, area, obligatoria, curso, ...dueno },
      sort,
      order,
      page,
      limit,
    });
    res.json({ page, limit, total, items: items.map(toApi) });
  }

  async function stats(req, res) {
    res.json(await asignaturasModel.stats(scope(req)));
  }

  async function getOne(req, res) {
    const id = readId(req.params.id);
    const asignatura = id === null ? null : await asignaturasModel.findById(id);
    if (!asignatura) throw httpError(404, "Subject not found");
    res.json(toApi(asignatura));
  }

  async function create(req, res) {
    const creada = await asignaturasModel.create(req.user.sub, fromApi(req.valid.body)); // dueño = quien tiene el token
    res.status(201).location(`/asignaturas/${creada.id}`).json(toApi(creada));
  }

  // PUT: sustituye la asignatura entera.
  async function replace(req, res) {
    const actualizada = await asignaturasModel.replace(req.asignatura.id, fromApi(req.valid.body));
    if (!actualizada) throw httpError(404, "Subject not found"); // borrada justo antes por otra petición
    res.json(toApi(actualizada));
  }

  // PATCH: cambia solo los campos enviados.
  async function update(req, res) {
    const actualizada = await asignaturasModel.update(req.asignatura.id, fromApi(req.valid.body));
    if (!actualizada) throw httpError(404, "Subject not found"); // borrada justo antes por otra petición
    res.json(toApi(actualizada));
  }

  async function remove(req, res) {
    await asignaturasModel.remove(req.asignatura.id);
    res.status(204).end();
  }

  return { requireOwned, list, stats, getOne, create, replace, update, remove };
}

module.exports = createAsignaturasController;
