// app.js — construye la aplicación Express (sin ponerla a escuchar), como createApp de la semana 8.
// Recibe sus dependencias (db, secret, origins): así server.js y los tests montan la misma app.
// El ORDEN importa: Express recorre los app.use de arriba abajo.
//   1. helmet + cors + límite de peticiones   seguridad y CORS ANTES de las rutas
//   2. express.json                           convierte el cuerpo JSON en req.body
//   3. logger                                 apunta la petición
//   4. rutas                                  /health, /echo, /auth, /asignaturas
//   5. 404                                    nada de lo anterior respondió
//   6. errores                                lo que falle en cualquier paso acaba aquí
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const createUsersModel = require("./models/usersModel");
const createAsignaturasModel = require("./models/asignaturasModel");
const createAuthController = require("./controllers/authController");
const createAsignaturasController = require("./controllers/asignaturasController");
const createAuth = require("./middleware/auth");
const logger = require("./middleware/logger");
const errorHandler = require("./middleware/errorHandler");
const authRoutes = require("./routes/auth");
const asignaturasRoutes = require("./routes/asignaturas");

function createApp({ db, secret, origins = ["http://localhost:5173"], requestLimit = 1000 }) {
  const app = express();
  const usersModel = createUsersModel(db);
  const asignaturasModel = createAsignaturasModel(db);
  const authController = createAuthController({ usersModel, secret });
  const asignaturasController = createAsignaturasController({ asignaturasModel });
  const middlewareAuth = createAuth(secret); // { auth, optionalAuth }

  app.use(helmet());
  // CORS con lista blanca (semana 8): solo los orígenes del cliente de Vite.
  app.use(cors({ origin: origins }));
  app.use(rateLimit({
    windowMs: 60000,
    limit: requestLimit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many requests" },
  }));
  app.use(express.json({ limit: "100kb" }));
  app.use(logger);

  // Salud pública: /health = el proceso vive; /health/db = la base está preparada.
  app.get("/health", (req, res) => {
    res.json({ status: "ok" });
  });
  app.get("/health/db", async (req, res) => {
    try {
      await db.query("SELECT u.id, u.password_hash, u.role, a.owner_id FROM users u LEFT JOIN asignaturas a ON a.owner_id = u.id LIMIT 0");
      res.json({ status: "ok", database: "ready" });
    } catch {
      res.status(503).json({ status: "error", database: "unavailable" });
    }
  });

  // Ejemplo de clase de parámetro de ruta: GET /echo/hola -> { "echo": "hola" }.
  app.get("/echo/:message", (req, res) => {
    res.json({ echo: req.params.message });
  });

  app.use("/auth", authRoutes(authController, middlewareAuth));
  app.use("/asignaturas", asignaturasRoutes(asignaturasController, middlewareAuth));

  app.use((req, res) => {
    res.status(404).json({ error: "Route not found" });
  });
  // Manejador de errores: va el último y recoge lo que falle en cualquier paso anterior.
  app.use(errorHandler);
  return app;
}

module.exports = createApp;
