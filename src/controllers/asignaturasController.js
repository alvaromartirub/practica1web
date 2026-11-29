// Lógica de /asignaturas (semanas 7 y 8 de clase).
// Autenticación (quién eres) -> middleware auth. Autorización (qué puedes hacer) -> aquí,
// con ownsOrAdmin, igual que ticketsController del L7.
const { asignaturas } = require("../models");

// ---- Traducción base de datos <-> API ---------------------------------------
// La tabla usa snake_case (owner_id, created_at); la API usa camelCase (ownerId, createdAt).
function toApi(fila) {
  return {
    id: fila.id,
    nombre: fila.nombre,
    creditos: fila.creditos,
    curso: fila.curso,
    obligatoria: fila.obligatoria,
    area: fila.area,
    ownerId: fila.owner_id,
    createdAt: fila.created_at,
  };
}

// Del body validado solo pasan los 5 campos del recurso: owner_id NUNCA viene del cliente.
function fromApi(cuerpo) {
  const datos = {};
  for (const campo of ["nombre", "creditos", "curso", "obligatoria", "area"]) {
    if (cuerpo[campo] !== undefined) datos[campo] = cuerpo[campo];
  }
  return datos;
}

// Un id válido es un entero positivo. "abc" o "1.5" -> null (se responderá 404).
function leerId(texto) {
  return /^[1-9]\d*$/.test(texto) && Number.isSafeInteger(Number(texto)) ? Number(texto) : null;
}

// ---- Permisos ----------------------------------------------------------------
// ¿Puede esta persona modificar esta asignatura? Admin: todas. Member: solo las suyas.
function ownsOrAdmin(req, asignatura) {
  return req.user.role === "admin" || asignatura.owner_id === req.user.sub;
}

// Va en la ruta DESPUÉS de auth y ANTES de validate, para que el orden sea 401 -> 404 -> 403 -> 400.
// Busca la asignatura, comprueba permisos y la deja en req.asignatura.
async function cargarPropia(req, res, next) {
  const id = leerId(req.params.id);
  const asignatura = id === null ? null : await asignaturas.findById(id);
  if (!asignatura) return res.status(404).json({ error: "Subject not found" });
  if (!ownsOrAdmin(req, asignatura)) return res.status(403).json({ error: "Not your subject" });
  req.asignatura = asignatura;
  next();
}

// ---- Lecturas (públicas) -----------------------------------------------------
// ?mine=true pide sesión y restringe lista, total y estadísticas a las del usuario.
function alcance(req, res) {
  const { mine } = req.valid.query;
  if (mine && !req.user) {
    res.status(401).json({ error: "Missing token" });
    return null;
  }
  return mine ? { ownerId: req.user.sub } : {};
}

async function listAsignaturas(req, res) {
  const filtroDueno = alcance(req, res);
  if (!filtroDueno) return;
  const { search, area, obligatoria, curso, sort, order, page, limit } = req.valid.query;
  const { items, total } = await asignaturas.list({
    filtros: { search, area, obligatoria, curso, ...filtroDueno },
    sort,
    order,
    page,
    limit,
  });
  res.json({ page, limit, total, items: items.map(toApi) });
}

async function getStats(req, res) {
  const filtroDueno = alcance(req, res);
  if (!filtroDueno) return;
  res.json(await asignaturas.stats(filtroDueno));
}

async function getAsignatura(req, res) {
  const id = leerId(req.params.id);
  const asignatura = id === null ? null : await asignaturas.findById(id);
  if (!asignatura) return res.status(404).json({ error: "Subject not found" });
  res.json(toApi(asignatura));
}

// ---- Escrituras (requieren token) --------------------------------------------
async function createAsignatura(req, res) {
  // El dueño es quien hace la petición (token), no algo que envíe el cliente.
  const creada = await asignaturas.create(req.user.sub, fromApi(req.valid.body));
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
