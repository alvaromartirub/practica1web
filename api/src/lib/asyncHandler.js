// src/lib/asyncHandler.js — igual que el del profesor (L7).
// Envuelve un controlador async: si la promesa falla, el error pasa a next(err) y
// lo recoge el manejador de errores central de app.js.
// (Express 5 ya hace esto solo, pero se mantiene como en clase: es inofensivo y
// deja las rutas escritas igual que las del profesor.)
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { asyncHandler };
