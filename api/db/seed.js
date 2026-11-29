// Datos iniciales: 5 usuarios y 26 asignaturas repartidas entre ellos (npm run db:seed).
// Se puede ejecutar varias veces: lo que ya existe no se duplica ni se cambia.
//   admin@asignaturas.test    Admin1234     (rol admin)
//   usuario@asignaturas.test  Usuario1234   (rol member)
const bcrypt = require("bcryptjs");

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

// Inserta los datos de demostración. Recibe el pool (como la semilla de la semana 8).
async function seed(pool) {
  const ids = [];
  for (const u of USUARIOS) {
    const hash = await bcrypt.hash(u.password, 10); // coste 10, como en clase
    // Repetir la semilla no cambia contraseñas ni roles de usuarios que ya existen.
    await pool.query(
      "INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING",
      [u.email, hash, u.role]
    );
    const { rows } = await pool.query("SELECT id FROM users WHERE email = $1", [u.email]);
    ids.push(rows[0].id);
  }

  // Reparto rotatorio entre los usuarios. Una asignatura (mismo nombre y propietario) no se repite.
  for (const [i, [nombre, creditos, curso, obligatoria, area]] of ASIGNATURAS.entries()) {
    await pool.query(
      `INSERT INTO asignaturas (nombre, creditos, curso, obligatoria, area, owner_id)
       SELECT $1::varchar, $2::smallint, $3::smallint, $4::boolean, $5::text, $6::int
       WHERE NOT EXISTS (SELECT 1 FROM asignaturas WHERE nombre = $1::varchar AND owner_id = $6::int)`,
      [nombre, creditos, curso, obligatoria, area, ids[i % ids.length]]
    );
  }
  const usuarios = (await pool.query("SELECT COUNT(*)::int AS n FROM users")).rows[0].n;
  const asignaturas = (await pool.query("SELECT COUNT(*)::int AS n FROM asignaturas")).rows[0].n;
  return { usuarios, asignaturas };
}

module.exports = { seed };
