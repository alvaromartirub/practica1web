// Fábrica: recibe la base de datos (db) y devuelve las operaciones (como en el L7).
function createUsersModel(db) {
  return {
    async findByEmail(email) {
      const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [email]);
      return rows[0] ?? null;
    },

    async findById(id) {
      const { rows } = await db.query("SELECT * FROM users WHERE id = $1", [id]);
      return rows[0] ?? null;
    },

    // El rol no se recibe: todo registro crea un usuario ordinario ('member').
    async create({ email, passwordHash }) {
      const { rows } = await db.query(
        "INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, role, created_at",
        [email, passwordHash]
      );
      return rows[0];
    },
  };
}

module.exports = { createUsersModel };
