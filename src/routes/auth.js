const express = require("express");
const { register, login, me } = require("../controllers/authController");
const { auth } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const { registro, login: loginSchema } = require("../validators/schemas");

const router = express.Router();

// Públicas: no hace falta token para registrarse ni para entrar.
router.post("/register", validate(registro, "body"), register);
router.post("/login", validate(loginSchema, "body"), login);
// Privada: necesita token.
router.get("/me", auth, me);

module.exports = router;
