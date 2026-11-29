// server.js — punto de entrada: arranca el servidor (lo que ejecuta "npm start").
// Valida la configuración, crea el pool de PostgreSQL y monta la app con createApp.
const { jwtSecret, serverConfig } = require("./config");
const createPool = require("./db/pool");
const createApp = require("./app");
const diagnose = require("./db/diagnose");

async function main() {
  // Si falta la configuración, mejor parar al arrancar con un mensaje claro que fallar después.
  const secret = jwtSecret();
  const { port, origins } = serverConfig();
  const db = createPool();
  try {
    await db.query("SELECT 1"); // comprueba la conexión antes de aceptar peticiones
  } catch (error) {
    console.error(diagnose(error));
    await db.end();
    process.exit(1);
  }
  const app = createApp({ db, secret, origins });
  app.listen(port, () => {
    console.log(`API de asignaturas escuchando en http://localhost:${port}`);
  });
}

main().catch((error) => {
  console.error(diagnose(error));
  process.exit(1);
});
