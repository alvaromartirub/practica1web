// errorHandler.js — manejador de errores: tiene CUATRO parámetros y va el último en app.js (como la semana 8).
//   - JSON roto -> 400 y cuerpo demasiado grande -> 413 (no 500).
//   - Errores con status 4xx (throw httpError(404, "...")) -> ese status y { error }.
//   - Base de datos caída o sin preparar -> 503.
//   - Cualquier otro -> 500 sin enseñar la traza al cliente.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ errors: [{ field: "body", message: "El JSON del cuerpo no es válido" }] });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "Payload too large" });
  }
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  const code = err.code || err.errors?.[0]?.code;
  const noDisponible =
    ["ECONNREFUSED", "ECONNRESET", "ENOTFOUND", "57P01", "57P02", "57P03", "42P01", "42703", "3D000", "28P01"].includes(code) ||
    err.message === "Connection terminated unexpectedly";
  // Solo se registra un identificador técnico: sin SQL, contraseñas ni tokens.
  console.error("[API]", code || "INTERNAL_ERROR");
  if (noDisponible) return res.status(503).json({ error: "Database unavailable" });
  res.status(500).json({ error: "Internal server error" });
}

module.exports = errorHandler;
