// errorHandler.js — manejador de errores: tiene CUATRO parámetros y va el último en app.js.
// Convierte los fallos del parser de JSON en 400 y 413 (no en 500) y no envía la traza al cliente.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ errors: [{ field: "body", message: "El JSON del cuerpo no es válido" }] });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Payload too large" });
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
}

module.exports = errorHandler;
