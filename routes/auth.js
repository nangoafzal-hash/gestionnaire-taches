const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const verifierToken = require('../middleware/auth');

const router = express.Router();

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function estTexte(valeur) {
  return typeof valeur === 'string';
}

router.post('/register', async (req, res) => {
  const { nom, email, mot_de_passe } = req.body || {};

  if (!estTexte(nom) || !estTexte(email) || !estTexte(mot_de_passe) ||
      !nom.trim() || !email.trim() || !mot_de_passe) {
    return res.status(400).json({ erreur: 'Nom, e-mail et mot de passe sont obligatoires' });
  }

  const nomPropre = nom.trim();
  const emailPropre = email.trim().toLowerCase();

  if (nomPropre.length > 100 || emailPropre.length > 150) {
    return res.status(400).json({ erreur: 'Nom ou e-mail trop long' });
  }
  if (!REGEX_EMAIL.test(emailPropre)) {
    return res.status(400).json({ erreur: 'Adresse e-mail invalide' });
  }
  if (mot_de_passe.length < 8 || mot_de_passe.length > 72) {
    return res.status(400).json({ erreur: 'Le mot de passe doit contenir entre 8 et 72 caractères' });
  }

  try {
    const hash = await bcrypt.hash(mot_de_passe, 10);

    const resultat = await pool.query(
      `INSERT INTO users (nom, email, mot_de_passe)
       VALUES ($1, $2, $3)
       RETURNING id, nom, email, cree_le`,
      [nomPropre, emailPropre, hash]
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

router.post('/login', async (req, res) => {
  const { email, mot_de_passe } = req.body || {};

  if (!estTexte(email) || !estTexte(mot_de_passe) || !email.trim() || !mot_de_passe) {
    return res.status(400).json({ erreur: 'E-mail et mot de passe sont obligatoires' });
  }

  try {
    const resultat = await pool.query(
      'SELECT id, nom, email, mot_de_passe FROM users WHERE email = $1',
      [email.trim().toLowerCase()]
    );
    const user = resultat.rows[0];

    const motDePasseValide = user && await bcrypt.compare(mot_de_passe, user.mot_de_passe);
    if (!motDePasseValide) {
      return res.status(401).json({ erreur: 'Identifiants invalides' });
    }

    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || '1h' }
    );

    res.json({
      token,
      user: { id: user.id, nom: user.nom, email: user.email },
    });
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

router.get('/me', verifierToken, async (req, res) => {
  try {
    const resultat = await pool.query(
      'SELECT id, nom, email FROM users WHERE id = $1',
      [req.user.id]
    );

    if (resultat.rowCount === 0) {
      return res.status(404).json({ erreur: 'Utilisateur introuvable' });
    }
    res.json(resultat.rows[0]);
  } catch (erreur) {
    console.error(erreur);
    res.status(500).json({ erreur: 'Erreur serveur' });
  }
});

module.exports = router;