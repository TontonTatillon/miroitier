# Avancement du projet

- Actualisé : 2026-12-20
- Commit de base : `main` / `origin/main` à `e1f30d9` ; changements locaux non commités. Toujours revérifier avant de travailler.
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

- Bouton d'affichage des volets ajouté : cycle deux volets → source seule → aperçu seul.
- Mermaid mis à jour de 11.17.2 à 12.4.1, version stable ; le flowchart d’évaluation cite les libellés qui contiennent des caractères réservés. Les notices de licence et l'exigence Node ont été mises à jour.
- Vérification complète après ces changements : build réussi, 62 tests unitaires et 34 tests navigateur réussis. Le scénario navigateur Mermaid couvre le flowchart d’évaluation, le diagramme de séquence et Agentflow.
- Correction du formatage inline dans la source : les espaces de bord restent hors des délimiteurs, et un second clic retire le format au lieu d'empiler des marqueurs. Couverture unitaire dédiée au helper et scénario Chromium des sélections avec espace final pour gras, italique, barré et code.
- Ajout de scénarios fonctionnels Chromium pour les commandes de listes, citation, bloc de code, tableau, séparateur et cycle d'affichage des volets. La suite actuelle passe avec 67 tests unitaires et 38 tests navigateur.

- Étendre la matrice fonctionnelle aux cas de création/fermeture de documents et à l'insertion de liens/images depuis le volet source.

## À faire ensuite

- **T-002 — Confirmer les navigateurs et versions supportés** avec le responsable produit avant d'en faire une exigence.
- Après l'extension de couverture, actualiser ce fichier et `activeContext.md` avec les résultats observés.

## Résultats de vérification connus

- `npm run build` a réussi et a produit `dist/miroitier.html` (5 893 426 octets).
- `npm run test:unit` : 67 réussis, 0 échec.
- `npm run test:browser` : 38 réussis, 0 échec (Chromium).
- Build et suites lancés après les changements de ce lot ; aucun commit ni push effectué.

## Limites de transfert

- `archives/` et `test-results/` sont exclus/ignorés ; leur contenu local n'est pas livré à un autre agent via Git.
- Sur un autre PC, exécuter `npm ci` à la racine du dépôt pour installer les dépendances listées dans `package-lock.json` (si elles ne sont pas déjà installées). La copie locale `test-results/node_modules-avant-npm-ci-2026-12-17` n'est pas transférée ; ne pas versionner `test-results/` ni modifier les fichiers de dépendances sans nécessité.
- Ne pas considérer les anciens résultats ou un résumé d'archive comme preuve d'un état de code plus récent que les commits.
