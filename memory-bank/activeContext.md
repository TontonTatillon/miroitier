# Contexte actif et point de reprise

- Actualisé : 2026-12-29
- Après le succès du run #22, le workflow `.github/workflows/tests.yml` a été actualisé pour utiliser `actions/checkout@v7`, `actions/setup-node@v7` et `actions/upload-artifact@v7`, versions dont les métadonnées déclarent le runtime Node.js 24. Ces modifications sont locales et non commitées; le prochain push déclenchera la vérification GitHub. Node.js 22 reste la version du projet pour les commandes npm.
- CI GitHub : le run #21 (commit `8a6bc54`) échoue au contrôle `git diff --exit-code dist/miroitier.html`, après `npm ci`; les tests unitaires et navigateur sont sautés. Sur Windows, `src/demo.md` est en CRLF, et le build sérialisait ces fins de ligne dans `DEMO`; Ubuntu/Linux le lit en LF. `build.mjs` normalise maintenant les fins de ligne des sources et des avis tiers. Le build local produit 5 911 740 octets, comme dans le log CI; le `dist/` versionné doit être actualisé par le commit de ce correctif, puis le workflow distant doit confirmer le résultat.
- Le fetch `origin` du 29 décembre a confirmé que `main` et `origin/main` étaient alignés sur `0b908e4` avant le commit de navigation Mermaid.
- Navigation Mermaid ajoutée dans les sources : chaque diagramme du volet rendu principal a son propre zoom de 1 à 4000 %, quatre boutons icônes (`↔`, `↕`, `↟↡`, `↞` au-dessus de `↠`), les barres de défilement et le glisser-déposer. Les icônes cadrent respectivement la largeur/le cadre, la hauteur/le cadre, la hauteur de la fenêtre et la largeur de la fenêtre. Au rendu initial, les SVG plus larges que hauts (ou carrés) se cadrent en largeur au cadre; les SVG plus hauts que larges se cadrent en hauteur sur la fenêtre. Les ajustements d’écran dimensionnent l’image selon `window.innerWidth` ou la hauteur disponible de `main`, même quand elle dépasse le volet. Le bouton « Plein écran » reprend le zoom courant; Échap ou « Quitter » ferme le dialogue. Le plafond `max-height:480px` ne s’applique plus aux images navigables.
- Test Chromium headless sur un document Markdown d'architecture comportant quatre diagrammes : les quatre diagrammes prennent le cadrage initial correspondant à leur `viewBox` (trois larges en largeur du cadre, un haut en hauteur de fenêtre). Dans le volet partagé (fenêtre 1920 × 1080), les quatre boutons donnent environ 894 px, 558 px, 1006 px et 1920 px; le bouton `↞` au-dessus de `↠` est espacé de 0 px et conserve son nom accessible. Il apparaît aussi empilé en plein écran. À 350 %, 1045 %, 2000 % et 4000 %, la hauteur monte de 525 à 6001 px. Aucune erreur JavaScript. Build du 29 décembre réussi; la suite générale n'avait pas encore été lancée à ce stade.
- Validation manuelle Gemini → Brave → Word : le chargement direct des images distantes reste bloqué par CORS (`0/23` intégrées) et le collage HTML ordinaire n'a pas fourni ces images à Word. Le bookmarklet propose maintenant un sélecteur multiple de JPEG/PNG locaux et crée un RTF qui intègre leurs octets originaux. Cinq JPEG distincts de 864 × 1152 px ont été importés dans un RTF de 5,46 Mo ; une image et sa légende apparaissent nettes dans Word. Ouvrir le RTF importe le lot ; un Ctrl+C/Ctrl+V de ce RTF vers un document vierge n'a transféré qu'une image. Le document vierge a été rétabli avec Ctrl+Z et Word est resté ouvert.
- Après le test, le bookmarklet Brave **📷Copier la page pour Word📋** a été remplacé par le fichier généré. Son lancement sur Gemini affiche le diagnostic et les actions RTF / import multiple attendues (`12` images détectées, `6/12` intégrées par CORS dans cet état de page). Le build final et les contrôles de syntaxe des sources et du bookmarklet généré passent.
- Le bookmarklet autonome reste sous `src/bookmarklet/`, partage la préparation d'images avec Miroitier dans `src/clipboard-images.js`, et est généré vers `dist/bookmarklet/copy-page-to-word.bookmarklet.txt`. Il garde H1–H6, choisit une sélection puis `article`/`main`/`body`, incorpore blobs/SVG/canevas accessibles et laisse les images distantes en URL. Pour Gemini, il peut déclencher le menu de téléchargement natif pour chaque image associée; Brave demande l’emplacement d’enregistrement à chaque fois, puis les fichiers téléchargés sont sélectionnés pour le RTF. Compatibilité prioritaire : Chrome, Brave, Edge de bureau ; Firefox prévu en best effort.
- Correctif d'intercalage RTF : pendant une sélection, les images sources sont temporairement marquées pour que leur position traverse le clonage de Range ; l'export RTF remplace ensuite chaque balise image par le fichier local correspondant, en ordre vertical. Le sélecteur exige autant de JPEG/PNG que d'images du fragment et propose à nouveau ses actions après une annulation ou une erreur. Essai sur une page de contrôle à cinq paires paragraphe/image/légende : les cinq marqueurs de position sont ordonnés correctement, le RTF fait 5,45 Mo et Word affiche cinq images sur trois pages ; la première et la dernière sont visibles à leur emplacement. Le document `Document2` reste vierge et ouvert.
- Retest Gemini en direct dans Brave le 29 décembre : sur le fragment sélectionné visible, le toast indique `203 caractères`, `1 img dans la sélection`, `1 proches`, `1 exportées`, `0/1 intégrées` (blocage CORS). Le bouton du favori ouvre l’image dans Gemini et déclenche son menu **Télécharger**; Brave sauvegarde un JPEG de 1 059 475 octets en 1344 × 756 pixels et l’historique confirme `OK`. Ce fragment ne contient qu’une image, donc le parcours séquentiel de plusieurs téléchargements natifs n’a pas encore été vérifié en direct. La suite `npm test` passe ensuite avec 67 tests unitaires et 47 tests navigateur. Word reste ouvert et `Document2` vierge.
- État local : C-02 est corrigé et vérifié dans les deux sens. `scrollAnchors()` associe le début et la fin des images Markdown, des blocs Mermaid et des formules MathJax ; les images enfants de Mermaid sont exclues. Les coordonnées du rendu sont relatives à `#pre` et ne rajoutent pas `right.scrollTop`. Les mises en page Mermaid/MathJax relancent la synchronisation sans inverser la dernière direction utilisateur. Voir [progress.md](progress.md) pour les résultats complets.
- Dernière suite automatisée : `npm test` réussit avec 67 tests unitaires et 47 tests navigateur dans Chromium, y compris les cas Mermaid et impression. La suite a d'abord exposé un attendu périmé qui réclamait un GIF dans le presse-papiers alors que les GIF locaux sont convertis en PNG; l'attendu a été aligné sur le comportement documenté puis les 47 tests navigateur ont tous passé. Le RTF d'essai intercalé est ouvert dans Word; `Document2` reste vierge et ouvert.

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
3. Confirmer la matrice officielle des navigateurs/versions et tester Firefox.

## Contexte de reprise et limites

- Point d'entrée : [AGENTS.md](../AGENTS.md), puis ce fichier et [progress.md](progress.md).
- Pour comprendre le produit : [projectbrief.md](projectbrief.md), [productContext.md](productContext.md), [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) et [techContext.md](techContext.md).
- Scripts et dépendances de référence : `package.json` et `package-lock.json`.
- `archives/` est volontairement ignoré et non poussé. Un agent sur une autre machine ne disposera pas de l'archive `Modele_Projet_IA_Niveau2.zip` ni des documents utilisateurs ; le contexte nécessaire au projet est résumé dans les fichiers versionnés ci-dessus.
- `test-results/` est ignoré par Git : sa copie locale de dépendances ne sera pas récupérée depuis GitHub. Sur un autre PC, exécuter `npm ci` à la racine du dépôt pour installer les dépendances verrouillées par `package-lock.json` (si elles ne sont pas déjà installées). Ne pas versionner `test-results/`.
- Aucun secret, export de conversation ou document utilisateur ne doit être ajouté à Git.

## Question durable ouverte

- La matrice officielle des navigateurs/versions supportés reste à confirmer avant d'en faire une exigence.
