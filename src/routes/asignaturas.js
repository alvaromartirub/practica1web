const express = require("express");
const c = require("../controllers/asignaturasController");
const { auth, optionalAuth } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { asignaturaCompleta, asignaturaParcial, listaQuery, statsQuery } = require("../validators/schemas");

const router = express.Router();

// Lecturas públicas. optionalAuth solo identifica a quien manda token (para ?mine=true).
router.get("/", optionalAuth, validate(listaQuery, "query"), c.listAsignaturas);
// /stats ANTES de /:id; si no, "stats" se leería como un id.
router.get("/stats", optionalAuth, validate(statsQuery, "query"), c.getStats);
router.get("/:id", c.getAsignatura);

// Escrituras: token. Orden de errores: 401 (auth) -> 404 y 403 (cargarPropia) -> 400 (validate).
router.post("/", auth, validate(asignaturaCompleta), c.createAsignatura);
router.put("/:id", auth, c.cargarPropia, validate(asignaturaCompleta), c.replaceAsignatura);
router.patch("/:id", auth, c.cargarPropia, validate(asignaturaParcial), c.updateAsignatura);
router.delete("/:id", auth, c.cargarPropia, c.deleteAsignatura);

module.exports = router;
