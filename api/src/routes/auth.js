// src/routes/auth.js — rutas públicas: no hace falta token para registrarse ni para entrar.
const express = require("express");
const { validate } = require("../middleware/validate");
const { registerSchema, loginSchema } = require("../validators/schemas");
const { asyncHandler } = require("../lib/asyncHandler");

module.exports = (controller, { auth }) => {
  const router = express.Router();
  router.post("/register", validate(registerSchema), asyncHandler(controller.register));
  router.post("/login", validate(loginSchema), asyncHandler(controller.login));
  router.get("/me", auth, asyncHandler(controller.me)); // privada: necesita token
  return router;
};
