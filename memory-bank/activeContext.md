# Contexte actif et point de reprise

- Actualisé : 2026-12-18 13:22 Europe/Paris
- Branche : `main`
- Commit de base observé : `36927ea8d99b077cb965282a73864be03cb789c6bbffd8133d52e03b23dd94dd`
- État du dépôt : changements non committés ; `main` et `origin/main` étaient à égalité lors de l'audit
- Dernière tâche : appliquer la méthodologie Modele_IA_Niveau2 au dépôt existant sans déplacer le code

## Changements réalisés

- Ajout du point d'entrée agents, de l'architecture, du journal non publié et des six documents de mémoire.
- Mise à jour du README avec les références de démarrage et les fonctions actuellement disponibles ; le dossier `archives/` demeure ignoré et non suivi.
- Des modifications produit préexistantes restent non committées dans `src/`, `dist/` et les tests : images locales relatives, édition de liens sur les images, ajustements d'icônes et confirmation de fermeture en cas de modifications non exportées.

## Vérifications

- `git status --short --branch`, HEAD, branche et divergence locale/distante examinés.
- `package.json`, `build.mjs`, README et `.gitignore` examinés.
- `node build.mjs` a réussi le 18 décembre 2026 après les derniers changements de code.
- Les liens relatifs des documents ont été vérifiés ; `git diff --check` a réussi après les modifications documentaires. Les nouveaux fichiers Markdown ont aussi été contrôlés pour les espaces finaux.
- Non exécuté sur le code produit actuel : `npm test`. La dernière suite complète connue (62 unitaires, 33 navigateur) précède les derniers changements d'icône et de confirmation.

## Blocages et décisions à obtenir

- Aucun blocage pour les fichiers documentaires.
- La matrice officielle des navigateurs supportés reste à confirmer.
- Aucune autorisation de commit ou de push n'a été donnée pour les changements locaux actuels.

## Prochaine action

- Vérifier les liens et le diff documentaire, puis relancer `npm test` sur l'état courant.
- Vérifier les deux chemins de confirmation de fermeture (garder ouvert / fermer) et la fermeture d'un document inchangé.
- Critère de réussite : build et suite à jour réussis, ou anomalies précises consignées avant toute synchronisation.

## Dépendances locales non transférées

- Une copie ignorée des dépendances de build/test se trouve sous `test-results/node_modules-avant-npm-ci-2026-12-17` sur cette machine. Sinon, installer les dépendances décrites par `package-lock.json`.
- Aucun secret, export de conversation ou fichier utilisateur n'est inclus dans cette passation.
