const express = require('express');
const app = express();

app.use(express.json());

const taches = [
  { id: 1, titre: 'Réviser SQL', statut: 'a_faire' }
];

app.get('/api/tasks', (req, res) => {
  res.json(taches);
});

app.post('/api/tasks', (req, res) => {
  const nouvelle = { id: taches.length + 1, ...req.body };
  taches.push(nouvelle);
  res.status(201).json(nouvelle);
});

app.listen(3000, () => {
  console.log('Serveur sur http://localhost:3000');
});