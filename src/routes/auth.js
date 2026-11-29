// src/routes/auth.js — rutas públicas: no hace falta token para registrarse ni para entrar.
const express = require("express");
const { register, login, me } = require("../controllers/authController");
const { auth } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { registerSchema, loginSchema } = require("../validators/schemas");
const { asyncHandler } = require("../lib/asyncHandler");

const router = express.Router();

router.post("/register", validate(registerSchema), asyncHandler(register));
router.post("/login", validate(loginSchema), asyncHandler(login));
router.get("/me", auth, asyncHandler(me)); // privada: necesita token

module.exports = router;
