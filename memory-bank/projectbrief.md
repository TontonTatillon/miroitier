# Brief du projet

## Finalité

Miroitier est un éditeur Markdown local qui permet de saisir dans une source textuelle et de modifier le rendu correspondant dans un second volet.

## Objectifs

- Permettre un aller-retour lisible entre Markdown et rendu modifiable.
- Fournir une application distribuable sous la forme d'un fichier HTML autonome.
- Proposer des outils pour les tableaux, les images, Mermaid, les formules, l'impression et la copie vers Word.
- Garder les documents sur l'appareil de l'utilisateur.

## Exigences principales

- La source et le rendu restent synchronisés sans perdre le sens des constructions prises en charge.
- Le livrable de production est `dist/miroitier.html`, construit depuis `src/`.
- Les fichiers Markdown peuvent être ouverts et téléchargés ; les images à chemins relatifs peuvent être affichées après association du dossier local.
- La fermeture d'un document modifié depuis son dernier export doit demander confirmation.

## Hors périmètre connu

- Service serveur, collaboration en ligne et stockage distant des documents.
- Compatibilité intégrale avec toutes les extensions possibles de Markdown.

## Contraintes

- Application autonome, sans installation requise par l'utilisateur final.
- Les images locales nécessitent une sélection explicite du dossier dans le navigateur.
- MathJax est chargé depuis un CDN lorsque des formules doivent être rendues.

## Critères de réussite

- `npm run build` produit le fichier autonome.
- Les tests unitaires et navigateur couvrent la conversion, les interactions et les invariants documentés.
- Les chemins d'images originaux ne sont pas remplacés par des URL blob lors de la sérialisation.
- Les parcours de l’utilisateur sont vérifiés sur les trois fixtures longues et mixtes définies dans [le plan de tests fonctionnels](../docs/PLAN_TESTS_FONCTIONNELS.md), dont synchronisation sémantique du défilement dans les deux sens.
- Une suite rouge liée à une promesse du produit empêche de déclarer le lot terminé ; ne pas substituer un test de ratio simple à la vérification du contenu effectivement visible.

## Questions ouvertes

- Matrice officielle des navigateurs et versions supportées : à confirmer.
- Priorités de produit au-delà des demandes déjà réalisées : à confirmer.
- Sélection synchronisée entre volets : non promise actuellement ; ne pas la présenter comme une fonction existante sans décision produit.
