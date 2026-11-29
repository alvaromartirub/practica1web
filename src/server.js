// server.js — punto de entrada: arranca el servidor (lo que ejecuta "npm start").
require("dotenv").config();
const app = require("./app");

// Sin un JWT_SECRET largo los tokens serían fáciles de falsificar: mejor parar al arrancar que fallar luego.
const secret = process.env.JWT_SECRET;
if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
  console.error("JWT_SECRET en .env debe tener al menos 32 caracteres (usa una cadena larga y aleatoria).");
  process.exit(1);
}

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`API de asignaturas escuchando en http://localhost:${PORT}`);
});
