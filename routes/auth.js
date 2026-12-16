const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../db');

const router = express.Router();

router.post('/register', async (req, res) => {
  const { nom, email, mot_de_passe } = req.body;

  if (!nom || !email || !mot_de_passe) {
    return res.status(400).json({ erreur: 'Nom, e-mail et mot de passe sont obligatoires' });
  }
  if (mot_de_passe.length < 8) {
    return res.status(400).json({ erreur: 'Le mot de passe doit contenir au moins 8 caractères' });
  }

  try {
    const hash = await bcrypt.hash(mot_de_passe, 10);

    const resultat = await pool.query(
      `INSERT INTO users (nom, email, mot_de_passe)
       VALUES ($1, $2, $3)
       RETURNING id, nom, email, cree_le`,
      [nom, email.toLowerCase(), hash]
    );

    res.status(201).json(resultat.rows[0]);
  } catch (erreur) {
    if (erreur.code === '23505') {
      return res.status(409).json({ erreur: 'Un compte existe déjà avec cet e-mail' });
    }
    console.error(erreur);
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

module.exports = router;