require('dotenv').config();
const path = require('path');
const express = require('express');
const pool = require('./db');
const authRoutes = require('./routes/auth');
const verifierToken = require('./middleware/auth');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/api/auth', authRoutes);

const STATUTS = ['a_faire', 'en_cours', 'terminee'];
const PRIORITES = ['basse', 'moyenne', 'haute'];
const REGEX_DATE = /^\d{4}-\d{2}-\d{2}$/;
const CODES_DONNEES_INVALIDES = ['22001', '22007', '22008', '23514'];

function lireId(valeur) {
  const id = Number(valeur);
  return Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
}

function validerTache(corps, titreObligatoire) {
  const { titre, description, statut, priorite, date_limite } = corps;

  if (titreObligatoire || titre !== undefined) {
    if (typeof titre !== 'string' || !titre.trim()) {
      return 'Le titre est obligatoire';
    }
    if (titre.trim().length > 200) {
      return 'Le titre ne doit pas dépasser 200 caractères';
    }
  }
  if (description !== undefined && description !== null && typeof description !== 'string') {
    return 'Description invalide';
  }
  if (statut !== undefined && !STATUTS.includes(statut)) {
    return 'Statut invalide';
  }
  if (priorite !== undefined && !PRIORITES.includes(priorite)) {
    return 'Priorité invalide';
  }
  if (date_limite !== undefined && date_limite !== null && !REGEX_DATE.test(date_limite)) {
    return 'Date limite invalide (format AAAA-MM-JJ)';
  }
  return null;
}

function repondreErreur(res, erreur) {
  if (CODES_DONNEES_INVALIDES.includes(erreur.code)) {
    return res.status(400).json({ erreur: 'Données invalides' });
  }
  console.error(erreur);
  res.status(500).json({ erreur: 'Erreur serveur' });
}

app.get('/api/tasks', verifierToken, async (req, res) => {
  const { statut } = req.query;
  if (statut !== undefined && !STATUTS.includes(statut)) {
    return res.status(400).json({ erreur: 'Statut invalide' });
  }

  try {
    const resultat = statut
      ? await pool.query(
          'SELECT * FROM tasks WHERE user_id = $1 AND statut = $2 ORDER BY id',
          [req.user.id, statut]
        )
      : await pool.query(
          'SELECT * FROM tasks WHERE user_id = $1 ORDER BY id',
          [req.user.id]
        );
    res.json(resultat.rows);
  } catch (erreur) {
    repondreErreur(res, erreur);
  }
});

app.get('/api/tasks/:id', verifierToken, async (req, res) => {
  const id = lireId(req.params.id);
  if (id === null) {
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
    repondreErreur(res, erreur);
  }
});

app.post('/api/tasks', verifierToken, async (req, res) => {
  const corps = req.body || {};
  const probleme = validerTache(corps, true);
  if (probleme) {
    return res.status(400).json({ erreur: probleme });
  }

  const titre = corps.titre.trim();
  const description = corps.description ?? null;
  const statut = corps.statut ?? 'a_faire';
  const priorite = corps.priorite ?? 'moyenne';
  const date_limite = corps.date_limite ?? null;

  try {
    const resultat = await pool.query(
      `INSERT INTO tasks (user_id, titre, description, statut, priorite, date_limite)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [req.user.id, titre, description, statut, priorite, date_limite]
    );
    res.status(201).json(resultat.rows[0]);
  } catch (erreur) {
    repondreErreur(res, erreur);
  }
});

app.put('/api/tasks/:id', verifierToken, async (req, res) => {
  const id = lireId(req.params.id);
  if (id === null) {
    return res.status(400).json({ erreur: 'Identifiant invalide' });
  }

  const corps = req.body || {};
  const probleme = validerTache(corps, false);
  if (probleme) {
    return res.status(400).json({ erreur: probleme });
  }

  const titre = corps.titre !== undefined ? corps.titre.trim() : null;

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
      [titre, corps.description, corps.statut, corps.priorite, corps.date_limite, id, req.user.id]
    );

    if (resultat.rowCount === 0) {
      return res.status(404).json({ erreur: 'Tâche introuvable' });
    }
    res.json(resultat.rows[0]);
  } catch (erreur) {
    repondreErreur(res, erreur);
  }
});

app.delete('/api/tasks/:id', verifierToken, async (req, res) => {
  const id = lireId(req.params.id);
  if (id === null) {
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
    repondreErreur(res, erreur);
  }
});

app.use('/api', (req, res) => {
  res.status(404).json({ erreur: 'Route introuvable' });
});

app.use((erreur, req, res, next) => {
  if (erreur.type === 'entity.parse.failed') {
    return res.status(400).json({ erreur: 'JSON invalide' });
  }
  console.error(erreur);
  res.status(500).json({ erreur: 'Erreur serveur' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Serveur sur http://localhost:${PORT}`);
});