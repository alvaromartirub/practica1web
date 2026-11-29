// scripts/database.js — órdenes de base de datos (como la semana 8). Se usan desde package.json:
//   npm run db:migrate   aplica las migraciones pendientes
//   npm run db:status    muestra cuáles están aplicadas y cuáles pendientes
//   npm run db:seed      inserta los usuarios y asignaturas de demostración (se puede repetir)
//   npm run db:check     comprueba que la base está preparada
//   npm run db:reset     SOLO LOCAL: borra las tablas y vuelve a migrar y a insertar los datos
const createPool = require("../src/db/pool");
const migrate = require("../src/db/migrate");
const { seed } = require("../db/seed");

async function main() {
  const orden = process.argv[2];
  const pool = createPool();
  try {
    if (orden === "migrate") {
      const { aplicadasAhora } = await migrate(pool);
      console.log(aplicadasAhora.length ? `Migraciones aplicadas: ${aplicadasAhora.join(", ")}` : "No hay migraciones pendientes.");
    } else if (orden === "status") {
      const { pendientes, yaAplicadas } = await migrate(pool, { soloEstado: true });
      console.log("Aplicadas:", yaAplicadas.join(", ") || "ninguna");
      console.log("Pendientes:", pendientes.join(", ") || "ninguna");
    } else if (orden === "seed") {
      if (process.env.NODE_ENV === "production") throw new Error("db:seed crea usuarios con contraseñas conocidas y no se puede usar en producción.");
      const resumen = await seed(pool);
      console.log(`Datos iniciales: ${resumen.usuarios} usuarios y ${resumen.asignaturas} asignaturas en la base.`);
    } else if (orden === "check") {
      await pool.query("SELECT u.id, u.password_hash, u.role, a.owner_id FROM users u LEFT JOIN asignaturas a ON a.owner_id = u.id LIMIT 0");
      console.log("Base de datos preparada.");
    } else if (orden === "reset") {
      if (process.env.NODE_ENV === "production") throw new Error("db:reset no se puede usar en producción.");
      await pool.query("DROP TABLE IF EXISTS asignaturas, users, schema_migrations CASCADE; DROP COLLATION IF EXISTS espanol;");
      const { aplicadasAhora } = await migrate(pool);
      const resumen = await seed(pool);
      console.log(`Base reiniciada. Migraciones: ${aplicadasAhora.join(", ")}. Datos: ${resumen.usuarios} usuarios y ${resumen.asignaturas} asignaturas.`);
    } else {
      throw new Error("Uso: node scripts/database.js migrate | status | seed | check | reset");
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error.code === "42P01" ? "La base no está preparada: ejecuta npm run db:migrate" : error.message);
  process.exitCode = 1;
});
