// tests/config.test.js — comprueba que config.js rechaza la configuración incorrecta (como config.test.js de la semana 7).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { databaseConfig, jwtSecret, serverConfig } = require("../src/config");

// Cambia variables de entorno solo durante una prueba y las restaura después.
function conEntorno(valores, fn) {
  const antes = {};
  for (const [clave, valor] of Object.entries(valores)) {
    antes[clave] = process.env[clave];
    if (valor === undefined) delete process.env[clave];
    else process.env[clave] = valor;
  }
  try {
    return fn();
  } finally {
    for (const [clave, valor] of Object.entries(antes)) {
      if (valor === undefined) delete process.env[clave];
      else process.env[clave] = valor;
    }
  }
}

test("JWT_SECRET: exige al menos 32 caracteres", () => {
  assert.throws(() => conEntorno({ JWT_SECRET: undefined }, jwtSecret), /JWT_SECRET/);
  assert.throws(() => conEntorno({ JWT_SECRET: "corto" }, jwtSecret), /JWT_SECRET/);
  assert.equal(conEntorno({ JWT_SECRET: "a".repeat(32) }, jwtSecret), "a".repeat(32));
});

test("DATABASE_URL: debe ser una URL de PostgreSQL con base de datos", () => {
  assert.throws(() => conEntorno({ DATABASE_URL: undefined }, databaseConfig), /DATABASE_URL/);
  assert.throws(() => conEntorno({ DATABASE_URL: "http://localhost/db" }, databaseConfig), /DATABASE_URL/);
  assert.throws(() => conEntorno({ DATABASE_URL: "postgres://u:p@localhost:5432" }, databaseConfig), /DATABASE_URL/);
  const config = conEntorno({ DATABASE_URL: "postgres://u:p@localhost:5432/prueba" }, databaseConfig);
  assert.match(config.connectionString, /\/prueba$/);
});

test("PORT y CORS_ORIGINS: valores válidos y por defecto", () => {
  assert.throws(() => conEntorno({ PORT: "0" }, serverConfig), /PORT/);
  assert.throws(() => conEntorno({ PORT: "abc" }, serverConfig), /PORT/);
  assert.throws(() => conEntorno({ CORS_ORIGINS: "*" }, serverConfig), /CORS_ORIGINS/);
  assert.throws(() => conEntorno({ CORS_ORIGINS: "http://localhost:5173/ruta" }, serverConfig), /CORS_ORIGINS/);
  const config = conEntorno({ PORT: "4000", CORS_ORIGINS: "http://localhost:5173, http://127.0.0.1:5173" }, serverConfig);
  assert.deepEqual(config, { port: 4000, origins: ["http://localhost:5173", "http://127.0.0.1:5173"] });
  assert.deepEqual(conEntorno({ PORT: undefined, CORS_ORIGINS: undefined }, serverConfig), { port: 3000, origins: ["http://localhost:5173"] });
});
