// app.js — construye la aplicación Express (sin ponerla a escuchar).
// El ORDEN importa: Express recorre los app.use de arriba abajo.
//   1. cors            deja que el cliente de Vite (localhost:5173) llame a la API
//   2. express.json    convierte el cuerpo JSON en req.body
//   3. logger          apunta la petición
//   4. rutas           /health, /echo, /auth, /asignaturas
//   5. 404             nada de lo anterior respondió
//   6. errores         lo que falle en cualquier paso acaba aquí
const express = require("express");
const cors = require("cors");
const logger = require("./middleware/logger");
const errorHandler = require("./middleware/errorHandler");
const authRouter = require("./routes/auth");
const asignaturasRouter = require("./routes/asignaturas");

const app = express();

// CORS con lista blanca: solo el origen de Vite (semana 8 de clase).
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());
app.use(logger);

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Ejemplo de clase de parámetro de ruta: GET /echo/hola -> { "echo": "hola" }.
app.get("/echo/:message", (req, res) => {
  res.json({ echo: req.params.message });
});

app.use("/auth", authRouter);
app.use("/asignaturas", asignaturasRouter);

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Manejador de errores: va el último y recoge lo que falle en cualquier paso anterior.
app.use(errorHandler);

module.exports = app;
