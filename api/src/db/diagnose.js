// src/db/diagnose.js — traduce un error de conexión o de PostgreSQL en una pista para el alumno (como la semana 8).
// No imprime error.message de pg: podría incluir consultas o datos sensibles.
function diagnose(error) {
  if (error.code === "CONFIG") return `[CONFIG] ${error.message}`;
  const pistas = {
    ECONNREFUSED: "PostgreSQL parado o puerto incorrecto en DATABASE_URL.",
    ENOTFOUND: "Revisa el servidor de DATABASE_URL.",
    "28P01": "Usuario o contraseña incorrectos en DATABASE_URL.",
    "3D000": "La base no existe: ejecuta npm run db:create.",
    "42P01": "Faltan tablas: ejecuta npm run db:migrate.",
    "42703": "Esquema distinto del esperado: usa una base nueva (npm run db:reset en local).",
    "42501": "Permisos insuficientes; db:create necesita el permiso CREATEDB.",
  };
  const code = error.code || error.errors?.[0]?.code;
  return `[${code || "CONEXIÓN"}] ${pistas[code] || "Revisa la configuración y que PostgreSQL esté en marcha."}`;
}

module.exports = diagnose;
