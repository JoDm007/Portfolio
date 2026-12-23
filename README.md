# Portfolio de Joseph DATE-MASSE

Un site et sa base de données (D1), hébergés ensemble sur l'offre gratuite de Cloudflare.

## Modifier le contenu

Ouvrir `/admin`, se connecter, puis ajouter, modifier, classer ou supprimer. Les changements sont visibles tout de suite.

- Les images sont réduites automatiquement avant l'envoi. Un PDF peut peser 1,5 Mo au maximum.
- Dans Google Drive, partager les démos avec « Tous les utilisateurs disposant du lien ».

## Sur l'ordinateur

```
npm install
npm run dev
```

Le site s'ouvre sur http://localhost:8787 et l'admin sur http://localhost:8787/admin. Le mot de passe local est dans `.dev.vars`. Cette base locale est séparée de la base en ligne.

## Mettre en ligne

La première fois, suivre `docs/plan_deploie.md` (guide gardé en local, hors de Git) : ne pas lancer `npm run deploy` directement, le contenu modifié en local ne serait pas envoyé.

Ensuite, `npm run deploy` suffit, et seulement quand le code change.

Sauvegarder la base en ligne, hors du projet : `npx wrangler d1 export DB --remote --output "$HOME\Documents\sauvegarde-portfolio.sql"`

## Fichiers

| Fichier | Rôle |
|---|---|
| `src/champs.js` | Liste des contenus et de leurs champs |
| `src/page.js` | Page publique, en français et en anglais |
| `src/worker.js` | Adresses, connexion, base de données |
| `public/site.css`, `site.js`, `theme.js` | Apparence et interactions |
| `public/admin.*` | Espace admin |
| `public/sw.js` | Accès hors ligne |
| `migrations/` | Structure de la base et contenu de départ |
| `scripts/preparer-base.mjs` | Prépare la base locale pour le premier envoi en ligne |
