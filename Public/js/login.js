const formulaire = document.getElementById('form-connexion');
const message = document.getElementById('message');

formulaire.addEventListener('submit', async (evenement) => {
  evenement.preventDefault();
  message.textContent = '';
  message.className = 'message';

  const email = document.getElementById('email').value.trim();
  const mot_de_passe = document.getElementById('mot-de-passe').value;

  try {
    const donnees = await appel('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, mot_de_passe }),
    });
    setToken(donnees.token);
    window.location.href = 'tasks.html';
  } catch (erreur) {
    message.textContent = erreur.message;
    message.className = 'message erreur';
  }
});