# Avancement du projet

- Actualisé : 2026-12-29
- Le fetch `origin` du 29 décembre a confirmé que `main` et `origin/main` étaient alignés sur `0b908e4` avant le commit de navigation Mermaid. Le code, le livrable et les documents mémoire concernés par cette fonction sont suivis par Git.
- Navigation Mermaid ajoutée : commandes par diagramme avec curseur 1–4000 %, zoom −/+, ajustement à la fenêtre, scrollbars et panoramique par glisser-déposer. L’échelle et le centre visibles sont conservés pendant les changements de taille. Le mode temporaire « Plein écran » reprend le zoom courant et offre une zone de défilement occupant la fenêtre, avec fermeture par Échap ou bouton. L’image navigable n’est plus bridée par le `max-height` global du volet; « Ajuster » calcule maintenant l’échelle nécessaire pour utiliser largeur et hauteur disponibles. Les interactions de zoom n’altèrent pas le Markdown; impression et copie Word rétablissent la taille adaptée.
- Test Chromium headless sur `D:/AGraver/D/logiciels/piqueux/docs/ARCHITECTURE.md` : « Ajuster » le premier schéma donne 299 % et 894 × 449 px dans une fenêtre de 1920 × 1080; à 350 %, 1045 %, 2000 % et 4000 %, la hauteur passe à 525, 1568, 3000 et 6001 px. Le plein écran reprend 4000 %, son bouton « Ajuster » donne 633 % pour remplir la zone (1893 × 950 px), et « Quitter » ferme le dialogue. Aucune erreur JavaScript. Build du 29 décembre réussi avec Node.js 26.15.1/npm 12.2.2. Suite générale, impression et export Word non lancés.
- Bookmarklet ajouté : `src/bookmarklet/copy-page-to-word.js`, documentation sous `src/bookmarklet/README.md` et sortie prête à enregistrer sous `dist/bookmarklet/copy-page-to-word.bookmarklet.txt`. `clipboardImageHtml()` est désormais partagé par Miroitier et le bookmarklet via `src/clipboard-images.js`.
- Le bookmarklet conserve les titres HTML H1–H6 et copie sélection/article/main/body, le HTML et le texte brut. Il convertit les URL blob et SVG intégrés en PNG, ainsi que les canevas accessibles. Pour les images externes, il tente CORS ; si elles restent non intégrées, il propose une capture manuelle de l'onglet puis une seconde copie du presse-papiers. Le build a réussi le 26 décembre ; le bookmarklet n'a pas été testé dans un navigateur ni avec Word.
- Prise en charge visée : Chrome, Brave et Edge de bureau ; Firefox prévu en best effort. Safari et autres navigateurs non vérifiés.
- Correctif d'après le collage Word fourni : empêcher la rasterisation des SVG d'augmenter la taille d'affichage des petites icônes. Le bookmarklet transmet une option au helper partagé pour préserver les dimensions CSS de la page ; Miroitier garde son comportement antérieur. Build réussi le 26 décembre ; le collage dans Word reste à confirmer.
- Diagnostic Gemini : le bookmarklet affiche désormais « Préparation pour Word… » immédiatement et signale les erreurs JavaScript visibles dans la page, au lieu de ne les écrire qu'en console. Si le message initial n'apparaît pas, le script n'a probablement pas pu démarrer (par exemple blocage du protocole `javascript:`). Build réussi le 26 décembre ; reproduction sur Gemini à confirmer.
- Correctif Trusted Types pour Gemini : le bookmarklet envoie maintenant son clone DOM au helper au lieu de lui donner le HTML texte ; son repli sélectionne aussi un clone DOM sans renseigner `innerHTML`. Build réussi le 26 décembre ; collage Gemini à confirmer.
- Images distantes : le helper tente leur récupération avec CORS, `credentials: same-origin` et `referrerPolicy: no-referrer`. Les serveurs sans CORS laissent les images en URL ; le message de fin indique le nombre de balises image intégrées. Build réussi le 26 décembre ; vérification sur Gemini à faire.
- Retour de diagnostic : le toast de fin expose désormais la méthode de copie, la quantité de caractères et le nombre d'images intégrées sur le nombre détecté, même si ce dernier vaut zéro. Build réussi le 26 décembre ; retest Gemini/Word à faire.
- Retour Gemini : le toast indique toujours `0/0 images intégrées` bien que les images soient visibles. Une inspection en lecture du DOM accessible a confirmé des images dans l’arbre d’accessibilité de Gemini, mais sans confirmer leur emplacement dans le DOM JavaScript. Inspection du paquet Smuggler 1.6.4 installé dans Brave : sa stratégie lit les URL sur les éléments vivants (`currentSrc`, `data-src`, `data-lazy-src`, `data-original`) et associe les images à la sélection avec `selection.containsNode()` avant de cloner. Aucun dépôt public ni licence n’est indiqué dans le paquet ; son code n’a pas été repris. Le bookmarklet applique ces idées dans sa propre implémentation : requêtes d’images récursives dans les racines DOM accessibles, vérification de sélection avec `containsNode`, URL de chargement différé et ordre visuel des images voisines. README actualisé et build réussi ; retest Gemini/Word à faire.
- L'utilisateur signale que Smuggler repère cinq images sur ce même fragment Gemini mais ne parvient pas à les copier ; Word montre des carrés vides. Le bookmarklet propose maintenant un bouton de capture manuelle via `getDisplayMedia`, défile les images et les capture en PNG lorsqu'elles tiennent entièrement dans la fenêtre. Un deuxième clic recopie HTML et texte avec les captures. Build réussi le 26 décembre ; capture Gemini et collage Word à valider.
- Nouveau diagnostic Gemini : la revue du chemin d’export a révélé que la recherche géométrique de secours pouvait vider la liste d’images déjà obtenue par `Selection.containsNode()` si le clonage de plage n’avait pas créé de balises `<img>`. Le code préserve désormais ces sources directes et clone celles manquantes ; il gère également toutes les plages de la sélection. Le toast indique séparément le nombre de balises image associées à la sélection, celles proches, celles exportées et celles intégrées, pour distinguer la découverte de l’échec CORS. Build réussi ; retest Gemini/Word requis.
- Retest Gemini : le toast affiche `5 img dans la sélection · 0 proches · 0 exportées · 0/0 intégrées`. Le bookmarklet construit maintenant explicitement une balise HTML pour chaque source sélectionnée, puis propose la capture d’onglet dès qu’une source existe et qu’elle n’est pas exportée/intégrée, même si le nombre de balises exportées vaut zéro. Build réussi ; le nouveau collage Word reste à vérifier.
- Capture d’onglet : l’utilisateur a constaté que l’onglet Gemini appelant était absent du sélecteur Brave. `preferCurrentTab` était passé au mauvais niveau et Chromium exclut l’onglet courant par défaut. Le bookmarklet passe maintenant `preferCurrentTab: true` et `selfBrowserSurface: "include"` comme options de premier niveau. Le navigateur doit encore faire confirmer le choix de l’onglet. Build réussi ; retest Brave requis.
- Retour après partage : le bookmarklet annonçait six images capturées, mais Word ne recevait qu’une image, floue et contenant du texte. Le nombre de captures ne vérifiait pas le HTML réellement copié. La liste des images exportées est maintenant synchronisée à partir du fragment DOM après nettoyage, avant capture, et juste avant la copie finale ; le message intermédiaire indique aussi combien d’images PNG sont effectivement prêtes. Build réussi ; retest Word requis.
- Le contrôle de cette resynchronisation a révélé qu’elle pouvait ensuite rétablir les URL originales et effacer les PNG capturés. La synchronisation garde maintenant un `data:image/` déjà présent, afin que le second clic copie effectivement les captures. Build réussi ; retest Word requis.

- Actualisé : 2026-12-22
- Au début de la synchronisation Git du 22 décembre, `main` et `origin/main` étaient à `3fb834a` ; le fetch n'a trouvé aucun commit distant plus récent.
- Jalon : lot images locales, liens d'images, documents multiples et commandes d'interface poussé sur GitHub.

## Réalisé et poussé

- Images locales relatives affichées après association du dossier ; le chemin d'origine reste dans la source Markdown.
- Les images liées peuvent être ouvertes ou éditées ; le lien peut être retiré et l'image supprimée.
- Confirmation avant fermeture d'un document modifié.
- Icônes/commandes revues pour les documents ouverts, la démo, le dossier d'images et la copie HTML vers Word.
- Documentation de projet et continuité multi-agent ajoutées.
- Commits de livraison de travail : `ef73c5a` ; passation actualisée dans `1e73c55`. Les deux sont sur `origin/main`.
- Le commit `93bc42d` (« Fiabiliser la synchronisation et élargir les tests ») regroupe les changements locaux validés et a été poussé sur `origin/main` sans force.
- `archives/` est ignoré par Git (`.gitignore: /archives/`) et n'est pas suivi.

## État validé au 22 décembre 2026

- Le plan de tests fonctionnels couvre D1 `reference.md`, D2 `index.html-redirection--README.md` et D3 `demo-miroitier-recette-chocolat.md`.
- La frappe destructive de la capture initiale appartenait à MD Editor / VEditor / Pandoc. Les parcours Miroitier vérifient maintenant la frappe au milieu d’un mot dans la source et le gras, puis dans l’italique, le barré, le code inline, les liens, listes, citations, blocs de code et cellules de tableau ; ils vérifient le texte voisin, l’annulation et le rétablissement. Un scénario distinct édite avant une image, une formule MathJax et un diagramme Mermaid chargés.
- C-02 est corrigé : les coordonnées du rendu sont calculées dans le repère de `#pre` sans ajouter une seconde fois `right.scrollTop`. Chaque image Markdown, bloc Mermaid et formule MathJax a un repère de début et de fin. Les SVG enfants des blocs Mermaid ne sont pas pris comme images Markdown.
- La direction utilisateur n’est mise à jour qu’après un scroll accepté ; les scrolls miroirs n’inversent pas `lastSync`. Les rendus Mermaid et MathJax déclenchent une nouvelle synchronisation via `miroitier-layout`.
- C-02, D2 Mermaid, D3 mixte, MathJax asynchrone, dimensions haut/bas, images multiples et édition au-dessus des ancres passent dans Chromium. Les images et le script MathJax sont simulés localement dans ces tests, sans requête réseau.
- Le cycle documents couvre création, bascule, fermeture annulée/confirmée, stockage après rechargement, téléchargement Markdown et ouverture d’un fichier.
- `npm test` reconstruit `dist/miroitier.html` (5 898 402 octets) puis réussit avec **67 tests unitaires et 47 tests navigateur** dans Chrome. Les mêmes 47 tests navigateur passent aussi dans Microsoft Edge ; les quatre scénarios fuzz sont inclus.
- Collage Word de bureau observé : le document de démonstration complet est collé en 13 pages (2 099 mots). Le titre, les photos, les formules MathJax et les images de diagrammes Mermaid sont visibles dans Word. Le document de test n’a pas été enregistré.
- La branche `main` locale et `origin/main` ont été synchronisées par un push normal après le fetch final ; aucune suppression n’a été committée.

## Travail restant

- Lot A : insertion au caret vérifiée dans les principaux formats/blocs et juste avant image/formule/Mermaid ; restent les suppressions, retours à la ligne et essais systématiques aux débuts/fins de conteneur.
- C-01 : les blocs et extrêmes sémantiques passent ; les points exacts 25/50/75 % restent à automatiser.
- Lots B/E : la majorité des commandes et le cycle principal des documents ont des tests ; restent la matrice exhaustive de sélection/répétition/undo-redo, les erreurs/annulations de fichiers et le retrait du dernier document.
- Lots D/E : le presse-papiers HTML/texte est testé dans Chromium et le collage Word réel a été observé ; l’impression dans l’application cible et le choix manuel du dossier d’images restent à vérifier.
- Lot F : les 47 tests navigateur passent avec Chrome et Edge. La matrice officielle des navigateurs/versions reste à confirmer ; Firefox n’a pas été testé.
- `git diff --check` et les 13 tests de cohérence juridique/liens passent après la mise à jour documentaire. La revue a aussi retiré une ligne dupliquée de `src/diagrams.js` dans le tableau d’architecture.

## Limites de transfert

- `archives/` et `test-results/` sont exclus/ignorés ; leur contenu local n'est pas livré à un autre agent via Git.
- Sur un autre PC, exécuter `npm ci` à la racine du dépôt pour installer les dépendances listées dans `package-lock.json` (si elles ne sont pas déjà installées). La copie locale `test-results/node_modules-avant-npm-ci-2026-12-17` n'est pas transférée ; ne pas versionner `test-results/` ni modifier les fichiers de dépendances sans nécessité.
- Ne pas considérer les anciens résultats ou un résumé d'archive comme preuve d'un état de code plus récent que les commits.
