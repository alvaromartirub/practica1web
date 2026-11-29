// src/db/migrate.js — aplica las migraciones de db/migrations/ en orden y apunta cuáles se aplicaron
// en la tabla schema_migrations (como la semana 8, en versión corta). Una migración ya aplicada no se repite.
const fs = require("node:fs");
const path = require("node:path");
const { configurationError } = require("../config");

const carpeta = path.join(__dirname, "../../db/migrations");

async function migrate(pool, { soloEstado = false } = {}) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(247002)"); // dos migrate a la vez no se pisan
    await client.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMP NOT NULL DEFAULT NOW())"
    );

    const archivos = fs.readdirSync(carpeta).filter((nombre) => nombre.endsWith(".sql")).sort();
    const { rows } = await client.query("SELECT name FROM schema_migrations");
    const aplicadas = new Set(rows.map((fila) => fila.name));

    // Tablas creadas a mano (con psql) y sin historial: no se pisan, se pide empezar de nuevo.
    const existentes = await client.query("SELECT to_regclass('public.users') AS users, to_regclass('public.asignaturas') AS asignaturas");
    if (!aplicadas.size && (existentes.rows[0].users || existentes.rows[0].asignaturas)) {
      throw configurationError("La base de datos ya tiene tablas sin historial de migraciones. Para empezar de cero en local: npm run db:reset");
    }

    const pendientes = archivos.filter((archivo) => !aplicadas.has(archivo));
    if (!soloEstado) {
      for (const archivo of pendientes) {
        await client.query(fs.readFileSync(path.join(carpeta, archivo), "utf8"));
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [archivo]);
      }
    }
    await client.query("COMMIT");
    return { aplicadasAhora: soloEstado ? [] : pendientes, pendientes: soloEstado ? pendientes : [], yaAplicadas: [...aplicadas] };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

module.exports = migrate;
