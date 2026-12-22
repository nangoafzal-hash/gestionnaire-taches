const formulaire = document.getElementById('form-inscription');
const message = document.getElementById('message');

formulaire.addEventListener('submit', async (evenement) => {
  evenement.preventDefault();
  message.textContent = '';
  message.className = 'message';

  const nom = document.getElementById('nom').value.trim();
  const email = document.getElementById('email').value.trim();
  const mot_de_passe = document.getElementById('mot-de-passe').value;

  try {
    await appel('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ nom, email, mot_de_passe }),
    });
    message.textContent = 'Compte créé ! Redirection...';
    message.className = 'message succes';
    setTimeout(() => { window.location.href = 'login.html'; }, 1200);
  } catch (erreur) {
    message.textContent = erreur.message;
    message.className = 'message erreur';
  }
});