// src/config.js — lee las variables de entorno (.env) y comprueba que son válidas (como la semana 8).
// Cada parte pide solo lo que necesita: preparar la base de datos no exige JWT_SECRET.
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "../.env"), quiet: true });

function configurationError(message) {
  return Object.assign(new Error(message), { code: "CONFIG" });
}

// DATABASE_URL: postgres://USUARIO:CONTRASEÑA@HOST:PUERTO/BASE
function databaseConfig() {
  let url;
  try {
    url = new URL(process.env.DATABASE_URL);
  } catch {
    throw configurationError("Falta DATABASE_URL en .env o no es una URL de PostgreSQL válida.");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || url.pathname.length < 2) {
    throw configurationError("DATABASE_URL debe indicar servidor y nombre de base de datos.");
  }
  return { connectionString: url.href, connectionTimeoutMillis: 3000, max: 5 };
}

// JWT_SECRET: con un secreto corto los tokens serían fáciles de falsificar.
function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw configurationError("JWT_SECRET en .env debe tener al menos 32 caracteres (usa una cadena larga y aleatoria).");
  }
  return secret;
}

function serverConfig() {
  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw configurationError("PORT debe ser un número entre 1 y 65535.");
  }
  // Orígenes del cliente permitidos por CORS (separados por comas). Origen completo, sin rutas ni comodín.
  const origins = (process.env.CORS_ORIGINS || "http://localhost:5173").split(",").map((valor) => valor.trim());
  if (origins.some((origin) => { try { return new URL(origin).origin !== origin; } catch { return true; } })) {
    throw configurationError("CORS_ORIGINS debe contener orígenes completos (http://localhost:5173) separados por comas, sin rutas ni comodines.");
  }
  return { port, origins };
}

module.exports = { databaseConfig, jwtSecret, serverConfig, configurationError };
