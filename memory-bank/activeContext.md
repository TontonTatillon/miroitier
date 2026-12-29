# Contexte actif et point de reprise

- Actualisé : 2026-12-29
- Le fetch `origin` du 29 décembre a confirmé que `main` et `origin/main` étaient alignés sur `0b908e4` avant le commit de navigation Mermaid.
- Navigation Mermaid ajoutée dans les sources : chaque diagramme du volet rendu principal a son propre zoom de 1 à 4000 %, un bouton d’ajustement, les barres de défilement et le glisser-déposer. Le bouton « Plein écran » ouvre une boîte de dialogue temporaire reprenant le zoom courant, avec une grande zone défilable; Échap ou « Quitter » la ferme. Le plafonnement visuel venait de `#pre img { max-height: min(65vh,480px) }`; l’image Mermaid navigable a maintenant sa hauteur naturelle et « Ajuster » calcule son facteur à partir de la largeur et de la hauteur disponibles. Build réussi (`dist/miroitier.html`, 5 910 300 octets).
- Test Chromium headless sur `D:/AGraver/D/logiciels/piqueux/docs/ARCHITECTURE.md` : « Ajuster » le premier schéma donne 299 % et 894 × 449 px dans une fenêtre de 1920 × 1080; à 350 %, 1045 %, 2000 % et 4000 %, la hauteur passe à 525, 1568, 3000 et 6001 px. Le plein écran reprend 4000 %, son propre « Ajuster » donne 633 % pour remplir sa zone (1893 × 950 px), et « Quitter » ferme le dialogue. Aucune erreur JavaScript. Build du 29 décembre réussi; suite générale, impression et export Word non lancés.
- Dernier retour Word : après le partage d’onglet, le toast annonçait six captures mais Word ne recevait qu’une image, une petite capture floue de texte. Le bookmarklet resynchronise désormais les balises exportées avec les sources à chaque étape ; cette resynchronisation préserve aussi les URL `data:image/` déjà obtenues par capture, au lieu de les remplacer par l’URL source avant la copie finale. Le toast post-capture donne le nombre de PNG prêts.
- Le sélecteur Brave avait aussi omis l’onglet appelant : `preferCurrentTab` était imbriqué dans `video` et `selfBrowserSurface` gardait sa valeur par défaut d’exclusion. Les deux options sont au niveau supérieur avec inclusion explicite. Build réussi ; retest navigateur/Word requis.
- Le bookmarklet autonome est sous `src/bookmarklet/`, partage la préparation d'images avec Miroitier dans `src/clipboard-images.js`, et est généré vers `dist/bookmarklet/copy-page-to-word.bookmarklet.txt`. Il garde H1–H6, choisit une sélection puis `article`/`main`/`body`, incorpore blobs/SVG/canevas accessibles et laisse les images distantes en URL. Compatibilité prioritaire : Chrome, Brave, Edge de bureau ; Firefox prévu en best effort, collage Word non validé.
- État local : C-02 est corrigé et vérifié dans les deux sens. `scrollAnchors()` associe le début et la fin des images Markdown, des blocs Mermaid et des formules MathJax ; les images enfants de Mermaid sont exclues. Les coordonnées du rendu sont relatives à `#pre` et ne rajoutent pas `right.scrollTop`. Les mises en page Mermaid/MathJax relancent la synchronisation sans inverser la dernière direction utilisateur. Voir [progress.md](progress.md) pour les résultats complets.
- Dernière suite automatisée consignée : `npm test` avait réussi avec 67 tests unitaires et 47 tests navigateur dans Chrome ; les 47 tests navigateur avaient aussi réussi dans Edge. Ce résultat antérieur ne couvre pas la navigation Mermaid ajoutée ici. Word de bureau avait reçu le document de démonstration complet : 13 pages, 2 099 mots, avec formules MathJax et images Mermaid visibles.

## Livré dans le dernier lot

Le commit `ef73c5a` a ajouté/corrigé :

- association explicite d'un dossier local pour afficher les images aux chemins relatifs, sans remplacer ces chemins par des URL blob dans le Markdown ;
- édition du lien d'une image, ouverture du lien et actions pour retirer le lien ou supprimer l'image ;
- confirmation avant fermeture d'un document modifié ;
- icônes et commandes des sélecteurs de documents, dossier d'images, démo et copie HTML vers Word ;
- documentation de reprise, architecture, briefs et conventions pour les prochains agents.

Le commit `1e73c55` a actualisé cette passation après la synchronisation GitHub. Les notes de changements restent sous « Non publié » jusqu'à une livraison/version, même si les commits sont déjà poussés.

Le commit `93bc42d` (« Fiabiliser la synchronisation et élargir les tests ») a été poussé sur `origin/main` par push normal.

## Prochaine action

1. Retester dans Brave puis Word le bookmarklet sur le cas Gemini : sélection de l’onglet appelant, captures PNG conservées après resynchronisation et images réellement reçues dans Word.
2. Continuer les cas limites des lots A–E : suppression/retours à la ligne au caret, matrice des commandes, erreurs et annulations de fichiers, impression dans l’application cible et dossier d’images local.
3. Automatiser sémantiquement les points 25/50/75 % du cas C-01 ; les cas sémantiques aux blocs et extrêmes passent déjà.
4. Confirmer la matrice officielle des navigateurs/versions et tester Firefox.

## Contexte de reprise et limites

- Point d'entrée : [AGENTS.md](../AGENTS.md), puis ce fichier et [progress.md](progress.md).
- Pour comprendre le produit : [projectbrief.md](projectbrief.md), [productContext.md](productContext.md), [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) et [techContext.md](techContext.md).
- Scripts et dépendances de référence : `package.json` et `package-lock.json`.
- `archives/` est volontairement ignoré et non poussé. Un agent sur une autre machine ne disposera pas de l'archive `Modele_Projet_IA_Niveau2.zip` ni des documents utilisateurs ; le contexte nécessaire au projet est résumé dans les fichiers versionnés ci-dessus.
- `test-results/` est ignoré par Git : sa copie locale de dépendances ne sera pas récupérée depuis GitHub. Sur un autre PC, exécuter `npm ci` à la racine du dépôt pour installer les dépendances verrouillées par `package-lock.json` (si elles ne sont pas déjà installées). Ne pas versionner `test-results/`.
- Aucun secret, export de conversation ou document utilisateur ne doit être ajouté à Git.

## Question durable ouverte

- La matrice officielle des navigateurs/versions supportés reste à confirmer avant d'en faire une exigence.
