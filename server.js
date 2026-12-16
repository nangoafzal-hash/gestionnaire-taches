require('dotenv').config();
const express = require('express');
const pool = require('./db');
const authRoutes = require('./routes/auth');

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);

// Temporaire : sera remplacé par l'utilisateur connecté à l'étape 5
const USER_ID_TEMPORAIRE = 1;

app.get('/api/tasks', async (req, res) => {
  try {
    const { statut } = req.query;
    let resultat;

    if (statut) {
      resultat = await pool.query(
        'SELECT * FROM tasks WHERE user_id = $1 AND statut = $2 ORDER BY id',
        [USER_ID_TEMPORAIRE, statut]
      );
    } else {
      resultat = await pool.query(
        'SELECT * FROM tasks WHERE user_id = $1 ORDER BY id',
        [USER_ID_TEMPORAIRE]
      );
    }

    res.json(resultat.rows);
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

app.post('/api/tasks', async (req, res) => {
  const {
    titre,
    description = null,
    statut = 'a_faire',
    priorite = 'moyenne',
    date_limite = null,
  } = req.body;

  if (!titre) {
    return res.status(400).json({ erreur: 'Le titre est obligatoire' });
  }

  try {
    const resultat = await pool.query(
      `INSERT INTO tasks (user_id, titre, description, statut, priorite, date_limite)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [USER_ID_TEMPORAIRE, titre, description, statut, priorite, date_limite]
    );
    res.status(201).json(resultat.rows[0]);
  } catch (erreur) {
    if (erreur.code === '23514') {
      return res.status(400).json({ erreur: 'Statut ou priorité invalide' });
    }
    console.error(erreur);
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Serveur sur http://localhost:${PORT}`);
});