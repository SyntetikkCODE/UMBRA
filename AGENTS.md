# HEXAGONE — notes de mise à jour

- Écrire en français simple et naturel, pour les joueurs.
- Un point par changement utile. Regrouper ses détails dans ce point, au lieu de les répartir en plusieurs lignes.
- Une phrase courte suffit généralement ; une deuxième seulement si elle aide vraiment à utiliser la fonction.
- Dire ce qui change concrètement. Éviter les longues explications, les répétitions, le jargon technique et les formules de présentation.
- Un petit correctif peut tenir en une seule ligne. Ne pas chercher à remplir un nombre minimum de points.
- Garder les précisions qui comptent : qui a accès à la fonction, une limite importante ou le chemin d’un réglage difficile à trouver.
- Les tests, détails de déploiement et explications techniques vont dans les documents de validation, pas dans les patchnotes.
- Source commune : `src/release-notes.mjs`. Régénérer le site et `CHANGELOG.md` avec `npm run build:notes`.
- Ne pas annoncer dans les patchs un travail que l’utilisateur a demandé d’en exclure. La réécriture de l’historique du 1er décembre 2026 n’a pas d’entrée dédiée.

## Version de maintenance sans annonce

La version cliente 0.22.2 utilise `patchnotesVersion: "0.22.1"` dans `package.json` pour distribuer les textes sans ajouter une fausse nouveauté. Pour la prochaine mise à jour avec des changements à annoncer, retirer ce champ et ajouter les notes de la nouvelle version. Ne jamais remplacer un installeur déjà publié sous le même numéro.
