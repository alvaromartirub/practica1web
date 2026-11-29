require("dotenv").config();
const { Pool } = require("pg");

// Un solo pool para toda la aplicación; los modelos lo reciben o lo importan.
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

module.exports = pool;
