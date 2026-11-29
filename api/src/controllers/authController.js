// src/controllers/authController.js — como el del L7.
// La validación del body la hace el middleware validate (en la ruta); aquí llega en req.valid.body.
// register: cifra la contraseña con bcrypt (coste 10) y guarda el usuario (rol member).
// login:    comprueba la contraseña y entrega un JWT con { sub, role }.
// me:       devuelve quién es el dueño del token (el cliente lo usa al recargar la página).
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

function createAuthController({ usersModel, secret }) {
  async function register(req, res) {
    const { email, password } = req.valid.body;
    if (await usersModel.findByEmail(email)) {
      return res.status(409).json({ error: "email already registered" });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    try {
      const user = await usersModel.create({ email, passwordHash }); // el rol lo pone la base de datos: member
      res.status(201).json({ id: user.id, email: user.email, role: user.role });
    } catch (error) {
      // Dos registros a la vez con el mismo correo: lo frena la restricción UNIQUE (23505).
      if (error.code === "23505") return res.status(409).json({ error: "email already registered" });
      throw error;
    }
  }

  async function login(req, res) {
    const { email, password } = req.valid.body;
    const user = await usersModel.findByEmail(email);
    // Mismo 401 si el correo no existe o la contraseña falla: no se revela qué cuentas hay.
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const token = jwt.sign({ sub: user.id, role: user.role }, secret, { expiresIn: "1h" });
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  }

  async function me(req, res) {
    const user = await usersModel.findById(req.user.sub);
    if (!user) return res.status(401).json({ error: "Invalid or expired token" });
    res.json({ id: user.id, email: user.email, role: user.role });
  }

  return { register, login, me };
}

module.exports = createAuthController;
