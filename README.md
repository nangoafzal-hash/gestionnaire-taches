# Gestionnaire de tâches

Application web pour organiser ses tâches. Chaque utilisateur crée un compte, se connecte et gère ses propres tâches dans un tableau à trois colonnes : à faire, en cours, terminées.

J'ai réalisé ce projet pour m'entraîner à construire une application web de bout en bout : base de données, API, authentification et interface.

## Aperçu

![Page de connexion](Photo/connexion.png)

![Tableau des tâches](Photo/Page d'accueil.png)

## Ce que fait l'application

- Inscription et connexion, avec mot de passe haché (bcrypt) et session par jeton JWT
- Ajout de tâches avec une priorité et une date limite
- Changement de statut et suppression
- Tri par date de création, priorité ou date limite, et signalement en rouge des tâches en retard
- Chaque utilisateur ne voit que ses propres tâches

## Technologies

- Node.js et Express pour le serveur
- PostgreSQL pour la base de données
- bcrypt et JSON Web Token pour l'authentification
- HTML, CSS et JavaScript pour l'interface

## Installation

Il faut avoir installé Node.js, PostgreSQL et Git.

1. Récupérer le projet et installer les dépendances :

```bash
git clone https://github.com/nangoafzal-hash/gestionnaire-taches.git
cd gestionnaire-taches
npm install
```

2. Créer la base de données et les tables :

```bash
psql -U postgres -c "CREATE DATABASE taches_db;"
psql -U postgres -d taches_db -f database/schema.sql
```

3. Créer le fichier `.env` à partir du modèle, puis le remplir avec ses propres valeurs :

```bash
cp .env.example .env
```

Sous Windows, la commande est `copy .env.example .env`. Pour obtenir une valeur de `JWT_SECRET` :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

4. Lancer l'application :

```bash
npm run dev
```

Elle est alors disponible sur http://localhost:3000.

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `PORT` | Port du serveur (3000 par défaut) |
| `DB_HOST` | Adresse de PostgreSQL (`localhost`) |
| `DB_PORT` | Port de PostgreSQL (`5432`) |
| `DB_USER` | Utilisateur de la base |
| `DB_PASSWORD` | Mot de passe de la base |
| `DB_NAME` | Nom de la base (`taches_db`) |
| `JWT_SECRET` | Clé secrète qui signe les jetons |
| `JWT_EXPIRES` | Durée de vie d'un jeton (par exemple `1h`) |

Le fichier `.env` n'est pas versionné : il reste sur ma machine.

## API

Les routes de tâches demandent l'en-tête `Authorization: Bearer <jeton>`, que l'on reçoit à la connexion.

| Méthode | Route | Connecté | Rôle |
|---|---|---|---|
| POST | `/api/auth/register` | Non | Créer un compte |
| POST | `/api/auth/login` | Non | Se connecter et recevoir un jeton |
| GET | `/api/auth/me` | Oui | Voir le profil connecté |
| GET | `/api/tasks` | Oui | Lister ses tâches |
| GET | `/api/tasks/:id` | Oui | Lire une tâche |
| POST | `/api/tasks` | Oui | Créer une tâche |
| PUT | `/api/tasks/:id` | Oui | Modifier une tâche |
| DELETE | `/api/tasks/:id` | Oui | Supprimer une tâche |