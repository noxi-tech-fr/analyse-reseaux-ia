# NoXi Insights 📊

Dépose tes exports de statistiques Instagram et LinkedIn : le code calcule tes moyennes, tes meilleurs formats, jours et créneaux, ton top et ton flop, puis l'IA (Gemini) en tire un bilan et 3 actions pour la semaine.

> Le code calcule, l'IA restitue, l'humain valide.

Jour 5/10 du défi « 10 jours, 10 projets IA ».

## Fonctionnement
1. **Import** : un CSV par réseau (export Meta Business Suite, export LinkedIn, ou fichier maison). Séparateur `,` ou `;`, colonnes reconnues en français ou en anglais (couverture/reach/impressions/vues, j'aime/likes/réactions, commentaires, partages, enregistrements, type, date).
2. **Calcul** (`public/stats.js`, dans le navigateur) : taux d'engagement = interactions / portée, regroupé par format, jour et créneau, tendance de portée, top 3 et flop 3.
3. **Bilan** (`api/analyse.js`) : seules les statistiques agrégées partent à Gemini, avec la consigne de ne citer que les chiffres fournis. Réponse JSON vérifiée et tronquée. Sans clé ou en cas d'erreur, un bilan de secours est calculé par le code.

Les fichiers ne quittent pas le navigateur. Bouton « Essayer avec la démo » : données fictives (`public/demo-*.csv`).

## Lancer
```bash
npm test          # 4 tests, node --test
node dev.js       # http://localhost:3000 (GEMINI_API_KEY facultative)
```

## Déployer sur Vercel
Importer le repo, aucune commande de build. Variable d'environnement `GEMINI_API_KEY` (https://aistudio.google.com/apikey). `GEMINI_MODEL` facultatif (défaut : `gemini-3.8-flash,gemini-flash-lite-latest`).

## Stack
JavaScript vanilla (modules ES), fonction Vercel, API Gemini avec modèle de secours, `node --test`.
