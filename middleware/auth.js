const jwt = require('jsonwebtoken');

function verifierToken(req, res, next) {
  const enTete = req.headers.authorization;

  if (!enTete || !enTete.startsWith('Bearer ')) {
    return res.status(401).json({ erreur: 'Jeton manquant' });
  }

  const token = enTete.split(' ')[1];

  try {
    const donnees = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: donnees.id };
    next();
  } catch (erreur) {
    return res.status(401).json({ erreur: 'Jeton invalide ou expiré' });
  }
}

module.exports = verifierToken;