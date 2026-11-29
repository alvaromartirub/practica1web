// src/middleware/auth.js — AUTENTICACIÓN: demuestra QUIÉN hace la petición (como en el L7 y la semana 8).
// Verifica el JWT de "Authorization: Bearer <token>" y deja { sub, role, iat, exp } en req.user.
// NO decide qué puede hacer: eso es AUTORIZACIÓN (ownsOrAdmin en el controlador).
// Recibe el secreto desde app.js: createAuth(secret).
const jwt = require("jsonwebtoken");

function createAuth(secret) {
  function leerToken(req) {
    const header = req.headers.authorization || "";
    return header.startsWith("Bearer ") ? header.slice("Bearer ".length) : null;
  }

  function auth(req, res, next) {
    const token = leerToken(req);
    if (!token) return res.status(401).json({ error: "Missing token" });
    try {
      req.user = jwt.verify(token, secret, { algorithms: ["HS256"] }); // { sub, role, iat, exp }
      next();
    } catch {
      return res.status(401).json({ error: "Invalid or expired token" });
    }
  }

  // Para las lecturas públicas que cambian si hay sesión (?mine=true): sin token sigue
  // como anónimo; con un token inválido responde 401.
  function optionalAuth(req, res, next) {
    if (!leerToken(req)) return next();
    return auth(req, res, next);
  }

  return { auth, optionalAuth };
}

module.exports = createAuth;
