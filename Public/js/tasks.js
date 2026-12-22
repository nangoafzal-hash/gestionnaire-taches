if (!getToken()) {
  window.location.href = 'login.html';
}

const STATUTS = { a_faire: 'À faire', en_cours: 'En cours', terminee: 'Terminée' };
const ORDRE_PRIORITE = { haute: 0, moyenne: 1, basse: 2 };

const message = document.getElementById('message');
const selectTri = document.getElementById('tri');
const formulaire = document.getElementById('form-tache');

let taches = [];

document.getElementById('deconnexion').addEventListener('click', logout);
selectTri.addEventListener('change', afficherTableau);

function afficherErreur(texte) {
  message.textContent = texte;
  message.className = 'message erreur';
}

function effacerMessage() {
  message.textContent = '';
  message.className = 'message';
}

function creer(balise, classe, texte) {
  const element = document.createElement(balise);
  if (classe) element.className = classe;
  if (texte) element.textContent = texte;
  return element;
}

function trier(liste, critere) {
  const copie = [...liste];

  if (critere === 'priorite') {
    copie.sort((a, b) => ORDRE_PRIORITE[a.priorite] - ORDRE_PRIORITE[b.priorite]);
  } else if (critere === 'date') {
    copie.sort((a, b) => {
      if (!a.date_limite) return 1;
      if (!b.date_limite) return -1;
      return new Date(a.date_limite) - new Date(b.date_limite);
    });
  } else {
    copie.sort((a, b) => b.id - a.id);
  }
  return copie;
}

function enRetard(tache) {
  if (!tache.date_limite || tache.statut === 'terminee') return false;
  const aujourdhui = new Date();
  aujourdhui.setHours(0, 0, 0, 0);
  return new Date(tache.date_limite) < aujourdhui;
}

function creerTache(tache) {
  const li = creer('li', 'tache' + (tache.statut === 'terminee' ? ' terminee' : ''));
  li.appendChild(creer('span', 'titre', tache.titre));

  const meta = creer('div', 'meta');
  meta.appendChild(creer('span', 'badge ' + tache.priorite, tache.priorite));

  if (tache.date_limite) {
    const date = new Date(tache.date_limite).toLocaleDateString('fr-FR');
    const retard = enRetard(tache);
    meta.appendChild(creer(
      'span',
      'date' + (retard ? ' retard' : ''),
      (retard ? 'En retard : ' : 'Avant le ') + date
    ));
  }
  li.appendChild(meta);

  const actions = creer('div', 'actions');

  const choix = document.createElement('select');
  for (const [valeur, libelle] of Object.entries(STATUTS)) {
    const option = creer('option', '', libelle);
    option.value = valeur;
    option.selected = valeur === tache.statut;
    choix.appendChild(option);
  }
  choix.addEventListener('change', () => changerStatut(tache.id, choix.value));
  actions.appendChild(choix);

  const bouton = creer('button', 'btn-suppr', 'Supprimer');
  bouton.addEventListener('click', () => supprimerTache(tache.id));
  actions.appendChild(bouton);

  li.appendChild(actions);
  return li;
}

function afficherTableau() {
  const triees = trier(taches, selectTri.value);

  for (const statut of Object.keys(STATUTS)) {
    const liste = document.getElementById('liste-' + statut);
    const duStatut = triees.filter((tache) => tache.statut === statut);

    liste.replaceChildren();
    document.getElementById('compteur-' + statut).textContent = duStatut.length;

    if (duStatut.length === 0) {
      liste.appendChild(creer('li', 'vide', 'Aucune tâche'));
    }
    for (const tache of duStatut) {
      liste.appendChild(creerTache(tache));
    }
  }
}

async function chargerUtilisateur() {
  try {
    const utilisateur = await appel('/auth/me');
    document.getElementById('nom-utilisateur').textContent = utilisateur.nom;
    document.getElementById('avatar').textContent = utilisateur.nom.charAt(0).toUpperCase();
  } catch (erreur) {
    afficherErreur(erreur.message);
  }
}

async function chargerTaches() {
  effacerMessage();
  try {
    taches = await appel('/tasks');
    afficherTableau();
  } catch (erreur) {
    afficherErreur(erreur.message);
  }
}

async function changerStatut(id, statut) {
  try {
    await appel('/tasks/' + id, {
      method: 'PUT',
      body: JSON.stringify({ statut }),
    });
  } catch (erreur) {
    afficherErreur(erreur.message);
  }
  await chargerTaches();
}

async function supprimerTache(id) {
  if (!confirm('Supprimer cette tâche ?')) return;

  try {
    await appel('/tasks/' + id, { method: 'DELETE' });
  } catch (erreur) {
    afficherErreur(erreur.message);
  }
  await chargerTaches();
}

formulaire.addEventListener('submit', async (evenement) => {
  evenement.preventDefault();
  effacerMessage();

  const titre = document.getElementById('titre').value.trim();
  const priorite = document.getElementById('priorite').value;
  const date_limite = document.getElementById('date-limite').value || null;

  try {
    await appel('/tasks', {
      method: 'POST',
      body: JSON.stringify({ titre, priorite, date_limite }),
    });
    formulaire.reset();
    await chargerTaches();
  } catch (erreur) {
    afficherErreur(erreur.message);
  }
});

chargerUtilisateur();
chargerTaches();