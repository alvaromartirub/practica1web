// Datos iniciales: 5 usuarios y 26 asignaturas repartidas entre ellos.
// Se puede ejecutar varias veces: borra antes los datos de estas tablas (solo en local).
//   admin@asignaturas.test    Admin1234     (rol admin)
//   usuario@asignaturas.test  Usuario1234   (rol member)
const bcrypt = require("bcryptjs");
const pool = require("../src/db");

const USUARIOS = [
  { email: "admin@asignaturas.test", password: "Admin1234", role: "admin" },
  { email: "usuario@asignaturas.test", password: "Usuario1234", role: "member" },
  { email: "marta@asignaturas.test", password: "Marta1234", role: "member" },
  { email: "pablo@asignaturas.test", password: "Pablo1234", role: "member" },
  { email: "lucia@asignaturas.test", password: "Lucia1234", role: "member" },
];

// nombre, créditos, curso, obligatoria, área
const ASIGNATURAS = [
  ["Fundamentos de Programación", 6, 1, true, "programacion"],
  ["Álgebra", 6, 1, true, "matematicas"],
  ["Cálculo", 6, 1, true, "matematicas"],
  ["Probabilidad y Estadística", 6, 1, true, "matematicas"],
  ["Estructuras de Datos y Algoritmos", 6, 2, true, "programacion"],
  ["Bases de Datos", 6, 2, true, "datos-ia"],
  ["Programación de Aplicaciones Web", 6, 2, true, "programacion"],
  ["Matemática Discreta", 6, 3, true, "matematicas"],
  ["Desarrollo de la IA e Inteligencia Natural", 6, 3, true, "datos-ia"],
  ["Redes y Sistemas Operativos", 6, 3, true, "sistemas"],
  ["Computación en la Nube", 6, 3, true, "sistemas"],
  ["Lógica Basada en Datos", 6, 4, true, "datos-ia"],
  ["Ciberseguridad", 6, 4, true, "sistemas"],
  ["Procesamiento del Lenguaje Natural", 6, 4, true, "datos-ia"],
  ["Visualización de Datos", 6, 4, true, "datos-ia"],
  ["Ética y Regulación de la Inteligencia Artificial", 6, 5, true, "etica"],
  ["IoT", 6, 5, true, "sistemas"],
  ["Prácticas externas", 12, 5, true, "datos-ia"],
  ["Trabajo Fin de Grado", 12, 5, true, "datos-ia"],
  ["Aprendizaje por Refuerzo", 3, 4, false, "datos-ia"],
  ["Big Data y Computación Distribuida", 3, 4, false, "sistemas"],
  ["Series Temporales", 3, 4, false, "matematicas"],
  ["Computación Cuántica", 3, 5, false, "sistemas"],
  ["Sesgos y Equidad en Algoritmos", 3, 5, false, "etica"],
  ["Desarrollo de Videojuegos", 3, 3, false, "programacion"],
  ["Robótica", 3, 5, false, "sistemas"],
];

async function main() {
  await pool.query("TRUNCATE asignaturas, users RESTART IDENTITY CASCADE");

  const ids = [];
  for (const u of USUARIOS) {
    const hash = await bcrypt.hash(u.password, 10); // coste 10, como en clase
    const { rows } = await pool.query(
      "INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id",
      [u.email, hash, u.role]
    );
    ids.push(rows[0].id);
  }

  // Reparto rotatorio entre todos los usuarios.
  for (const [i, a] of ASIGNATURAS.entries()) {
    await pool.query(
      "INSERT INTO asignaturas (nombre, creditos, curso, obligatoria, area, owner_id) VALUES ($1, $2, $3, $4, $5, $6)",
      [...a, ids[i % ids.length]]
    );
  }
  console.log(`Datos iniciales: ${USUARIOS.length} usuarios y ${ASIGNATURAS.length} asignaturas`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
