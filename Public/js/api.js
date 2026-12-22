const API = '/api';

function getToken() {
  return localStorage.getItem('token');
}

function setToken(token) {
  localStorage.setItem('token', token);
}

function logout() {
  localStorage.removeItem('token');
  window.location.href = 'login.html';
}

async function appel(chemin, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const reponse = await fetch(API + chemin, { ...options, headers });
  const donnees = await reponse.json().catch(() => ({}));

  if (reponse.status === 401 && !chemin.startsWith('/auth')) {
    logout();
  }
  if (!reponse.ok) {
    throw new Error(donnees.erreur || 'Erreur inconnue');
  }
  return donnees;
}