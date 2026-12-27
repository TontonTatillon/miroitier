# Contexte actif et point de reprise

- Actualisé : 2026-12-26
- Dernier retour Word : après le partage d’onglet, le toast annonçait six captures mais Word ne recevait qu’une image, une petite capture floue de texte. Le bookmarklet resynchronise désormais les balises exportées avec les sources à chaque étape ; cette resynchronisation préserve aussi les URL `data:image/` déjà obtenues par capture, au lieu de les remplacer par l’URL source avant la copie finale. Le toast post-capture donne le nombre de PNG prêts.
- Le sélecteur Brave avait aussi omis l’onglet appelant : `preferCurrentTab` était imbriqué dans `video` et `selfBrowserSurface` gardait sa valeur par défaut d’exclusion. Les deux options sont au niveau supérieur avec inclusion explicite. Build réussi ; retest navigateur/Word requis.
- Le bookmarklet autonome est sous `src/bookmarklet/`, partage la préparation d'images avec Miroitier dans `src/clipboard-images.js`, et est généré vers `dist/bookmarklet/copy-page-to-word.bookmarklet.txt`. Il garde H1–H6, choisit une sélection puis `article`/`main`/`body`, incorpore blobs/SVG/canevas accessibles et laisse les images distantes en URL. Compatibilité prioritaire : Chrome, Brave, Edge de bureau ; Firefox prévu en best effort, collage Word non validé.
- Actualisé : 2026-12-22
- Branche : `main`
- Commit de reprise avant la synchronisation Git : `3fb834a`, `main` et `origin/main` alignées ; le fetch demandé n’a trouvé aucun commit distant plus récent.
- Dernière demande : intégrer le distant puis committer et pousser les fichiers locaux modifiés/nouveaux non ignorés, sans inclure de suppressions ni forcer le push. Cette autorisation a été donnée explicitement. Les symptômes de frappe destructive montrés dans une capture concernaient un autre éditeur, pas Miroitier.
- État local : C-02 est corrigé et vérifié dans les deux sens. `scrollAnchors()` associe le début et la fin des images Markdown, des blocs Mermaid et des formules MathJax ; les images enfants de Mermaid sont exclues. Les coordonnées du rendu sont relatives à `#pre` et ne rajoutent pas `right.scrollTop`. Les mises en page Mermaid/MathJax relancent la synchronisation sans inverser la dernière direction utilisateur. Voir [progress.md](progress.md) pour les résultats complets.
- Dernière vérification : `npm test` passe avec 67 tests unitaires et 47 tests navigateur dans Chrome ; les 47 tests navigateur passent aussi dans Edge. Word de bureau a reçu le document de démonstration complet : 13 pages, 2 099 mots, avec formules MathJax et images Mermaid visibles.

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

1. Continuer les cas limites des lots A–E : suppression/retours à la ligne au caret, matrice des commandes, erreurs et annulations de fichiers, impression dans l’application cible et dossier d’images local.
2. Automatiser sémantiquement les points 25/50/75 % du cas C-01 ; les cas sémantiques aux blocs et extrêmes passent déjà.
3. La suite complète passe dans Chrome et Edge ; la matrice officielle et Firefox restent à définir/valider.

## Contexte de reprise et limites

- Point d'entrée : [AGENTS.md](../AGENTS.md), puis ce fichier et [progress.md](progress.md).
- Pour comprendre le produit : [projectbrief.md](projectbrief.md), [productContext.md](productContext.md), [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) et [techContext.md](techContext.md).
- Scripts et dépendances de référence : `package.json` et `package-lock.json`.
- `archives/` est volontairement ignoré et non poussé. Un agent sur une autre machine ne disposera pas de l'archive `Modele_Projet_IA_Niveau2.zip` ni des documents utilisateurs ; le contexte nécessaire au projet est résumé dans les fichiers versionnés ci-dessus.
- `test-results/` est ignoré par Git : sa copie locale de dépendances ne sera pas récupérée depuis GitHub. Sur un autre PC, exécuter `npm ci` à la racine du dépôt pour installer les dépendances verrouillées par `package-lock.json` (si elles ne sont pas déjà installées). Ne pas versionner `test-results/`.
- Aucun secret, export de conversation ou document utilisateur ne doit être ajouté à Git.

## Question durable ouverte

- La matrice officielle des navigateurs/versions supportés reste à confirmer avant d'en faire une exigence.
