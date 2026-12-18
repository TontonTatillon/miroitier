# Avancement du projet

- Actualisé : 2026-12-18
- État Git lors de la dernière passation : `main` / `origin/main` à `1e73c55`, arbre propre. Toujours revérifier avant de travailler.
- Jalon : lot images locales, liens d'images, documents multiples et commandes d'interface poussé sur GitHub.

## Réalisé et poussé

- Images locales relatives affichées après association du dossier ; le chemin d'origine reste dans la source Markdown.
- Les images liées peuvent être ouvertes ou éditées ; le lien peut être retiré et l'image supprimée.
- Confirmation avant fermeture d'un document modifié.
- Icônes/commandes revues pour les documents ouverts, la démo, le dossier d'images et la copie HTML vers Word.
- Documentation de projet et continuité multi-agent ajoutées.
- Commits de livraison de travail : `ef73c5a` ; passation actualisée dans `1e73c55`. Les deux sont sur `origin/main`.
- `archives/` est ignoré par Git (`.gitignore: /archives/`) et n'est pas suivi.

## En cours

- **T-001 — Valider les changements récents** (non fait après les derniers ajustements visuels et de confirmation).
  - Vérifier les scénarios : fermer sans modification ; fermer après modification ; annuler la fermeture ; confirmer la fermeture ; modification non encore répercutée par l'autosauvegarde.
  - Vérifier le comportement des actions d'image et des icônes avec les tests appropriés.
  - Lancer `npm test` puis consigner le résultat exact.
  - Critère de clôture : tests verts ou échecs résolus, diff examiné, livrable `dist/miroitier.html` cohérent avec `src/`.

## À faire ensuite

- **T-002 — Confirmer les navigateurs et versions supportés** avec le responsable produit avant d'en faire une exigence.
- Après T-001, actualiser `activeContext.md`, ce fichier, et `techContext.md` avec les résultats réellement observés.

## Résultats de vérification connus

- `node build.mjs` a réussi après les changements de code du lot.
- Dernière suite complète antérieure aux derniers changements : 62 tests unitaires et 33 tests navigateur réussis. Ce résultat n'est pas une validation du code actuel.
- Le `git diff --cached --check` avant les commits a réussi ; le push de `1e73c55` a réussi et la divergence était `0 0`.
- `npm test` n'a pas été relancé dans le cadre de la synchronisation GitHub.

## Limites de transfert

- `archives/` et `test-results/` sont exclus/ignorés ; leur contenu local n'est pas livré à un autre agent via Git.
- Sur un autre PC, exécuter `npm ci` à la racine du dépôt pour installer les dépendances listées dans `package-lock.json` (si elles ne sont pas déjà installées). La copie locale `test-results/node_modules-avant-npm-ci-2026-12-17` n'est pas transférée ; ne pas versionner `test-results/` ni modifier les fichiers de dépendances sans nécessité.
- Ne pas considérer les anciens résultats ou un résumé d'archive comme preuve d'un état de code plus récent que les commits.
