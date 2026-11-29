-- 001: usuarios. Los roles son 'member' (ordinario) y 'admin', como en el L7.
CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);
