// register: guarda el usuario con la contraseña cifrada (bcrypt, coste 10).
// login:    comprueba la contraseña y entrega un token JWT con { sub, role } (semana 8).
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { users } = require("../models");

async function register(req, res) {
  const { email, password } = req.valid.body;

  if (await users.findByEmail(email)) {
    return res.status(409).json({ error: "El correo ya está registrado" });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const user = await users.create({ email, passwordHash });
    res.status(201).json({ id: user.id, email: user.email });
  } catch (error) {
    // Dos registros a la vez con el mismo correo: lo frena la restricción UNIQUE (23505).
    if (error.code === "23505") return res.status(409).json({ error: "El correo ya está registrado" });
    throw error;
  }
}

async function login(req, res) {
  const { email, password } = req.valid.body;
  const user = await users.findByEmail(email);

  // Mismo 401 si el correo no existe o la contraseña falla: no se revela qué cuentas hay.
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: "Credenciales incorrectas" });
  }
  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "2h" });
  res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
}

// Devuelve quién es el usuario del token (el cliente lo usa al recargar la página).
async function me(req, res) {
  const user = await users.findById(req.user.sub);
  if (!user) return res.status(401).json({ error: "Invalid or expired token" });
  res.json({ id: user.id, email: user.email, role: user.role });
}

module.exports = { register, login, me };
