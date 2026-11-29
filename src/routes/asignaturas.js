// src/routes/asignaturas.js — como routes/fixtures.js del L7.
// Las lecturas son públicas (optionalAuth solo identifica a quien manda token, para ?mine=true).
// Las escrituras exigen token. Orden de errores: 401 (auth) -> 404 y 403 (cargarPropia) -> 400 (validate).
const express = require("express");
const {
  cargarPropia,
  listAsignaturas,
  getStats,
  getAsignatura,
  createAsignatura,
  replaceAsignatura,
  updateAsignatura,
  deleteAsignatura,
} = require("../controllers/asignaturasController");
const { auth, optionalAuth } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const {
  asignaturaSchema,
  asignaturaPatchSchema,
  listQuerySchema,
  statsQuerySchema,
} = require("../validators/schemas");
const { asyncHandler } = require("../lib/asyncHandler");

const router = express.Router();

router.get("/", optionalAuth, validate(listQuerySchema, "query"), asyncHandler(listAsignaturas));
// /stats ANTES de /:id; si no, "stats" se leería como un id.
router.get("/stats", optionalAuth, validate(statsQuerySchema, "query"), asyncHandler(getStats));
router.get("/:id", asyncHandler(getAsignatura));
router.post("/", auth, validate(asignaturaSchema), asyncHandler(createAsignatura));
router.put("/:id", auth, asyncHandler(cargarPropia), validate(asignaturaSchema), asyncHandler(replaceAsignatura));
router.patch("/:id", auth, asyncHandler(cargarPropia), validate(asignaturaPatchSchema), asyncHandler(updateAsignatura));
router.delete("/:id", auth, asyncHandler(cargarPropia), asyncHandler(deleteAsignatura));

module.exports = router;
