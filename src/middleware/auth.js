// AUTENTICACIÓN: comprueba QUIÉN hace la petición (semana 8).
// Lee el token de la cabecera "Authorization: Bearer <token>", lo verifica y deja los
// datos del usuario en req.user ({ sub, role, iat, exp }). NO decide qué puede hacer:
// eso es AUTORIZACIÓN y se hace en permisos.js.
const jwt = require("jsonwebtoken");

function leerToken(req) {
  const cabecera = req.headers.authorization || "";
  return cabecera.startsWith("Bearer ") ? cabecera.slice("Bearer ".length) : null;
}

// Obliga a tener sesión: sin token válido responde 401.
function auth(req, res, next) {
  const token = leerToken(req);
  if (!token) return res.status(401).json({ error: "Missing token" });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

// Para rutas públicas que cambian si hay sesión (por ejemplo ?mine=true): sin token
// sigue como anónimo, pero si envía un token inválido responde 401.
function optionalAuth(req, res, next) {
  if (!leerToken(req)) return next();
  return auth(req, res, next);
}

module.exports = { auth, optionalAuth };
