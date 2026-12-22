const path = require('path');
require('dotenv').config();
const express = require('express');
const pool = require('./db');
const authRoutes = require('./routes/auth');
const verifierToken = require('./middleware/auth');


const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);

app.get('/api/tasks', verifierToken, async (req, res) => {
  try {
    const { statut } = req.query;
    let resultat;

    if (statut) {
      resultat = await pool.query(
        'SELECT * FROM tasks WHERE user_id = $1 AND statut = $2 ORDER BY id',
        [req.user.id, statut]
      );
    } else {
      resultat = await pool.query(
        'SELECT * FROM tasks WHERE user_id = $1 ORDER BY id',
        [req.user.id]
      );
    }

    res.json(resultat.rows);
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});
app.get('/api/tasks/:id', verifierToken, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    return res.status(400).json({ erreur: 'Identifiant invalide' });
  }

  try {
    const resultat = await pool.query(
      'SELECT * FROM tasks WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );

    if (resultat.rowCount === 0) {
      return res.status(404).json({ erreur: 'Tâche introuvable' });
    }
    res.json(resultat.rows[0]);
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

app.post('/api/tasks', verifierToken, async (req, res) => {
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
      [req.user.id, titre, description, statut, priorite, date_limite]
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
app.put('/api/tasks/:id', verifierToken, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    return res.status(400).json({ erreur: 'Identifiant invalide' });
  }

  const { titre, description, statut, priorite, date_limite } = req.body;

  if (titre !== undefined && titre.trim() === '') {
    return res.status(400).json({ erreur: 'Le titre ne peut pas être vide' });
  }

  try {
    const resultat = await pool.query(
      `UPDATE tasks
       SET titre       = COALESCE($1, titre),
           description = COALESCE($2, description),
           statut      = COALESCE($3, statut),
           priorite    = COALESCE($4, priorite),
           date_limite = COALESCE($5, date_limite)
       WHERE id = $6 AND user_id = $7
       RETURNING *`,
      [titre, description, statut, priorite, date_limite, id, req.user.id]
    );

    if (resultat.rowCount === 0) {
      return res.status(404).json({ erreur: 'Tâche introuvable' });
    }
    res.json(resultat.rows[0]);
  } catch (erreur) {
    if (erreur.code === '23514') {
      return res.status(400).json({ erreur: 'Statut ou priorité invalide' });
    }
    console.error(erreur);
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

app.delete('/api/tasks/:id', verifierToken, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    return res.status(400).json({ erreur: 'Identifiant invalide' });
  }

  try {
    const resultat = await pool.query(
      'DELETE FROM tasks WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );

    if (resultat.rowCount === 0) {
      return res.status(404).json({ erreur: 'Tâche introuvable' });
    }
    res.json({ message: 'Tâche supprimée' });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Serveur sur http://localhost:${PORT}`);
});