// server.js — punto de entrada: arranca el servidor (lo que ejecuta "npm start").
require("dotenv").config();
const app = require("./app");

// Sin JWT_SECRET los tokens no se pueden firmar: mejor parar al arrancar que fallar luego.
if (!process.env.JWT_SECRET) {
  console.error("Falta JWT_SECRET en el archivo .env");
  process.exit(1);
}

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`API de asignaturas escuchando en http://localhost:${PORT}`);
});
