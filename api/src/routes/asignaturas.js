// src/routes/asignaturas.js — como routes/tasks.js de la semana 8 y routes/fixtures.js del L7.
// Las lecturas son públicas (optionalAuth solo identifica a quien manda token, para ?mine=true).
// Las escrituras exigen token. Orden de errores: 401 (auth) -> 404 y 403 (requireOwned) -> 400 (validate).
const express = require("express");
const { validate } = require("../middleware/validate");
const { asignaturaSchema, asignaturaPatchSchema, listQuerySchema, statsQuerySchema } = require("../validators/schemas");
const { asyncHandler } = require("../lib/asyncHandler");

module.exports = (controller, { auth, optionalAuth }) => {
  const router = express.Router();
  router.get("/", optionalAuth, validate(listQuerySchema, "query"), asyncHandler(controller.list));
  // /stats ANTES de /:id; si no, "stats" se leería como un id.
  router.get("/stats", optionalAuth, validate(statsQuerySchema, "query"), asyncHandler(controller.stats));
  router.get("/:id", asyncHandler(controller.getOne));
  router.post("/", auth, validate(asignaturaSchema), asyncHandler(controller.create));
  router.put("/:id", auth, asyncHandler(controller.requireOwned), validate(asignaturaSchema), asyncHandler(controller.replace));
  router.patch("/:id", auth, asyncHandler(controller.requireOwned), validate(asignaturaPatchSchema), asyncHandler(controller.update));
  router.delete("/:id", auth, asyncHandler(controller.requireOwned), asyncHandler(controller.remove));
  return router;
};
