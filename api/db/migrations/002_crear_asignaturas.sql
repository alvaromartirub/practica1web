-- 002: asignaturas. Cada una pertenece a un usuario (clave foránea owner_id).
CREATE TABLE asignaturas (
  id          SERIAL PRIMARY KEY,
  nombre      VARCHAR(80) NOT NULL CHECK (char_length(trim(nombre)) >= 3),
  creditos    SMALLINT NOT NULL CHECK (creditos BETWEEN 1 AND 12),
  curso       SMALLINT NOT NULL CHECK (curso BETWEEN 1 AND 5),
  obligatoria BOOLEAN NOT NULL,
  area        TEXT NOT NULL CHECK (area IN ('programacion','matematicas','datos-ia','sistemas','etica')),
  owner_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX asignaturas_owner_id_idx ON asignaturas(owner_id);
