// src/db/pool.js — crea el Pool de conexiones a PostgreSQL (como la semana 8).
// Un solo pool por proceso, compartido por todos los modelos: no uno por petición.
const { Pool } = require("pg");
const { databaseConfig } = require("../config");

function createPool() {
  const pool = new Pool(databaseConfig());
  // Una conexión inactiva que se pierde no debe tumbar el servidor.
  pool.on("error", (error) => console.error("[DB] Conexión inactiva perdida:", error.code || "desconocido"));
  return pool;
}

module.exports = createPool;
