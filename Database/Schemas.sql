CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  nom           VARCHAR(100) NOT NULL,
  email         VARCHAR(150) UNIQUE NOT NULL,
  mot_de_passe  VARCHAR(255) NOT NULL,
  cree_le       TIMESTAMP DEFAULT NOW()
);

CREATE TABLE tasks (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  titre       VARCHAR(200) NOT NULL,
  description TEXT,
  statut      VARCHAR(20) NOT NULL DEFAULT 'a_faire'
              CHECK (statut IN ('a_faire', 'en_cours', 'terminee')),
  priorite    VARCHAR(10) NOT NULL DEFAULT 'moyenne'
              CHECK (priorite IN ('basse', 'moyenne', 'haute')),
  date_limite DATE,
  cree_le     TIMESTAMP DEFAULT NOW()
);