// scripts/createDatabase.js — crea la base de datos de DATABASE_URL si no existe (npm run db:create).
// Se conecta a la base "postgres" con el mismo usuario; ese usuario necesita permiso CREATEDB.
// Si no lo tiene, crea la base a mano con psql (está en el README).
const { Client } = require("pg");
const { databaseConfig } = require("../src/config");

async function main() {
  const config = databaseConfig();
  const url = new URL(config.connectionString);
  const nombre = decodeURIComponent(url.pathname.slice(1));
  url.pathname = "/postgres";
  const admin = new Client({ ...config, connectionString: url.href });
  await admin.connect();
  try {
    const { rowCount } = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [nombre]);
    if (rowCount) return console.log(`La base de datos "${nombre}" ya existe.`);
    await admin.query(`CREATE DATABASE "${nombre.replaceAll('"', '""')}"`);
    console.log(`Base de datos "${nombre}" creada.`);
  } finally {
    await admin.end();
  }
}

main().catch((error) => {
  console.error(error.code === "42501" ? "Este usuario no puede crear bases de datos (falta CREATEDB). Créala con psql, como indica el README." : error.message);
  process.exitCode = 1;
});
