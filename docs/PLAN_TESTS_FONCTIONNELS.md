# Plan de tests fonctionnels de Miroitier

## But et règle de passage

Ce plan sert à tester Miroitier comme un utilisateur qui découvre l’application. Chaque parcours part d’un document connu, effectue une action réelle dans l’interface, puis vérifie la source Markdown, le rendu, la position des curseurs et l’état du document. Une fonction n’est déclarée couverte que si les tests automatisés passent et si le parcours manuel correspondant a été observé au moins une fois dans un navigateur pris en charge.

Après chaque action d’édition, vérifier les invariants suivants :

1. Aucun texte non visé n’a disparu, été dupliqué ou déplacé.
2. Source et rendu conservent les mêmes contenus et structures prises en charge.
3. Le caret ou la sélection reste à l’endroit attendu ; les volets gardent leur position synchronisée.
4. Annuler puis rétablir restaure exactement l’état précédent et suivant.
5. Une sauvegarde/réouverture ne transforme pas les URL temporaires en chemins Markdown.

## Documents de référence

| ID | Fichier | Usage principal |
|---|---|---|
| D1 | [reference.md](../test/fixtures/reference.md) | Syntaxes Markdown, blocs imbriqués, tableaux, liens, images, HTML et aller-retour général. |
| D2 | [index.html-redirection--README.md](../test/fixtures/evaluation/index.html-redirection--README.md) | Flowcharts Mermaid difficiles, séquence, libellés avec caractères réservés et synchronisation avec images. |
| D3 | [demo-miroitier-recette-chocolat.md](../test/fixtures/evaluation/demo-miroitier-recette-chocolat.md) | Long document réaliste, typographie française, listes, images, formules MathJax, Mermaid, tableaux et défilement. |

Le document D3 sert de démo produit ; D1 et D2 sont des jeux de qualification. Ne pas modifier les fixtures pour masquer un défaut : ajouter ou modifier un test qui le reproduit, corriger le code, puis conserver le cas comme régression.

## Niveaux de test

- **Unitaire** : conversion, sérialisation, commandes de texte, dimensions/export et calculs purs.
- **Navigateur** : Chromium pilote source, rendu, dialogues, presse-papiers, sélection, scroll, stockage et commandes comme un utilisateur.
- **Manuel** : collage réel dans Word, ouverture de fichiers locaux, choix de dossier, impression et vérification visuelle avec le navigateur supporté.
- **Priorité** : P0 bloque l’écriture ou risque une perte ; P1 fonctionnalité principale ; P2 finition/variantes.

## Parcours de prise en main

### P0 — Ouverture et édition sans perte

1. Ouvrir la page autonome, attendre le rendu initial et vérifier absence d’erreur.
2. Charger D1, D2 puis D3 ; contrôler les compteurs, les titres et les blocs attendus.
3. Dans la source, placer le caret au milieu d’un mot, insérer/supprimer un caractère, espace et retour à la ligne. Vérifier qu’aucun texte ou format adjacent ne disparaît.
4. Dans le rendu, modifier une lettre au milieu d’un paragraphe, ajouter une espace, supprimer un caractère, puis éditer dans gras, italique, barré, code, lien et liste. Vérifier que les balises autour du caret restent intactes.
5. Répéter ces actions au début/à la fin d’un paragraphe, à une frontière entre formats, dans un tableau, un lien, un bloc de code, une citation et près d’une image/formule/Mermaid.
6. Après chaque action : vérifier source/rendu, caret, sélection, défilement et statut. Annuler/rétablir.

### P1 — Commandes de formatage et structure

Pour chaque bouton, tester sélection vide, sélection partielle, sélection incluant une espace finale, sélection multi-ligne, second clic de retrait, undo/redo et édition subséquente :

| Zone | Commandes à couvrir |
|---|---|
| Historique | Annuler, rétablir |
| Inline | Gras, italique, barré, code |
| Titres | H1, H2, H3, H4 |
| Listes | Non ordonnée, ordonnée, tâche ; Enter, sortie de liste, indentation et désindentation |
| Blocs | Citation, bloc de code, séparateur |
| Insertion | Lien, image, image HTML, tableau |
| Volets | Afficher/masquer cycliquement, permuter les volets |

Critères : un clic applique une seule fois ; un second clic retire le format ; aucune marque en double ; texte voisin préservé ; la structure est valide dans les deux sens.

### P1 — Images, liens, graphiques et formules

- Images distantes chargées/non chargées ; alt, lien d’image, ouverture, modification/suppression du lien, suppression d’image.
- Images locales relatives avant/après association du dossier, rechargement, copie Word et sérialisation : le Markdown garde le chemin d’origine, les blobs restent temporaires.
- Mermaid : flowchart, séquence, Agentflow, syntaxe invalide, édition au crayon, annulation et copie Word. Le diagramme exporté doit garder le ratio, une taille utile et une définition suffisante.
- MathJax : inline et bloc, formule longue, fractions, indices/exposants, symboles et caractères accentués. Une formule apparaît exactement une fois ; elle ne se dédouble pas en SVG/MathML ; le collage Word conserve l’ordre et une taille proche de l’aperçu.
- Défilement : source vers rendu et retour avant/après image haute, Mermaid, formule en bloc et contenu mixte, en haut, au milieu et en bas.

### P1 — Fichiers et cycle de vie

- Nouveau document, ouvrir fichier Markdown, bascule entre plusieurs documents, renommer/fermer, fermer document modifié puis annuler ou confirmer.
- Téléchargement Markdown, copie source, copie HTML/Word avec et sans sélection, presse-papiers texte + HTML, images blob et Mermaid/MathJax rasterisés.
- Stockage local : recharger, retrouver les documents ; distinguer sauvegarde navigateur et export fichier.
- Impression et thème : contenu complet, images, tableaux, formules, Mermaid et pagination.

## Matrice des commandes de la barre d’outils

Pour chaque commande, au minimum : état initial, clic sans sélection, clic avec sélection, résultat source, résultat aperçu, caret, undo, redo, répétition et document long D3. Les commandes de fichiers ajoutent chemins annulés, erreurs et confirmation de fermeture. Les commandes d’image ajoutent image distante et locale. Les commandes d’affichage ajoutent les trois états de volets et permutation.

## Ordre de livraison des tests

1. **Lot A — P0 frappe/caret** : reproductions automatiques des insertions au milieu des mots et dans chaque conteneur ; aucun changement non ciblé ; caret stable ; undo/redo.
2. **Lot B — Aller-retour structurel** : chaque commande de format et blocs, sur D1 puis D3.
3. **Lot C — Défilement et contenu à hauteur variable** : D2/D3 avec images, diagrammes et MathJax ; aller-retour et valeurs de position.
4. **Lot D — Images, Mermaid, MathJax et presse-papiers** : payload MIME, dimensions effectives, ordre, collage réel Word.
5. **Lot E — Documents, stockage, export, impression, thèmes et dialogues**.
6. **Lot F — Matrice navigateur** : exécuter les mêmes parcours sur les navigateurs/versions retenus ; noter explicitement les écarts.

Ne pas commencer le lot suivant si un P0 du lot courant échoue. Chaque anomalie doit inclure fixture, étapes, résultat attendu/réel et capture ou assertion ; le test de reproduction reste dans la suite après correction.

## Couverture actuelle

La suite se trouve dans `test/unit/` et `test/browser/editor.test.js`. Les parcours de frappe au caret couvrent désormais la source, le gras, l’italique, le barré, le code inline, les liens, listes, citations, blocs de code, cellules de tableau et le texte juste avant une image, une formule MathJax ou un Mermaid. Les cas ajoutés vérifient le texte voisin et annuler/rétablir. Le cycle principal des documents, le presse-papiers, l’impression Chromium, les thèmes, images et diagrammes ont aussi des scénarios navigateur.

Au 22 décembre 2026, 67 tests unitaires et 47 tests navigateur passent sur Chrome ; les 47 tests navigateur passent également sur Edge. Le collage du document de démonstration a été observé dans Word de bureau. Les cas limites de suppression/retour à la ligne au caret, la matrice exhaustive des commandes, certaines erreurs de fichiers, l’impression dans l’application cible, le choix manuel du dossier d’images et la matrice officielle des navigateurs restent ouverts.

## Scénarios techniques obligatoires du lot C — synchronisation

Les tests navigateur utilisent le Chrome installé si l’exécutable Playwright par défaut n’est pas présent : PowerShell `$env:CHROME_PATH='C:\Program Files\Google\Chrome\Application\chrome.exe'`.

| ID | Fixture / contenu | Action | Vérification utilisateur | État observé à la dernière reprise |
|---|---|---|---|---|
| C-01 | D1, contenu sans grands blocs | Haut/bas et centre du bloc MathJax dans les deux sens ; l’ancien test couvre aussi un ratio médian | Passage visible associé et retour stable | **Partiel** : les points exacts 25/50/75 % restent à automatiser sémantiquement |
| C-02 | Mermaid suivi d’une image Markdown haute puis de paragraphes | Défiler source→rendu jusqu’au bloc/image, puis rendu→source après chargement | Le centre visible reste sur la ligne de l’image, sans retour au Mermaid | **Vert** : test Chromium vérifie la vraie image au centre dans les deux sens |
| C-03 | D2, flowchart et séquence Mermaid | Attendre chaque SVG, parcourir les deux blocs et les extrêmes dans les deux sens | Aucun saut causé par la hauteur des diagrammes | **Vert** : les deux Mermaid sont associés aux fences source |
| C-04 | D3, photos, Mermaid, formule MathJax et tableau | Attendre les ressources puis parcourir chaque bloc à hauteur variable | Le bloc de même source reste visible dans chaque volet | **Vert** : images et Mermaid chargés ; MathJax rendu de façon asynchrone par un stub local |
| C-05 | Plusieurs images Markdown, Mermaid intercalé, formule en bloc | Défiler autour de chaque transition dans les deux sens | Chaque repère source correspond au bon bloc ; aucune image interne Mermaid supplémentaire | **Vert** : D3 vérifie plusieurs images, trois Mermaid et MathJax |
| C-06 | D3 après édition du Markdown avant les repères | Recharger les blocs, viser la deuxième image et répéter après préfixe plus long | Ancres recalculées et correspondance toujours correcte | **Vert** : test Chromium après deux changements au début du document |

### Diagnostic obligatoire si C-02 échoue

Capturer dans le test Chromium, au même instant : ordre DOM des blocs, types de repères source, offsets source, `scrollTop/clientHeight/scrollHeight` des deux volets, position de chaque bloc dans son contenu, ordre/horodatage des événements scroll, et direction du dernier geste. Éviter les traces globales de diagnostic dans le produit après la correction. Tester les calculs purs avec des listes monotones, doublons et dimensions nulles. Ne jamais rendre le test vert en le réduisant à un ratio qui ignore les images ou en supprimant l’assertion utilisateur.

## État de reprise du chantier

- Actualisé le 22 décembre 2026. Chrome est disponible à `C:\Program Files\Google\Chrome\Application\chrome.exe` ; esbuild et Chromium nécessitent l’exécution autorisée hors du bac à sable sur ce poste.
- `npm test` a réussi sur Chrome : 67 tests unitaires et 47 tests navigateur (dont 4 fuzz). Les 47 tests navigateur réussissent aussi sur Edge. Le build produit `dist/miroitier.html` de 5 898 402 octets.
- Les tests Chromium interposent des images SVG locales et un stub JavaScript MathJax ; ils ne sollicitent pas Unsplash ni cdnjs.
- C-01 reste partiel pour les positions sémantiques exactes à 25/50/75 %. Le lot A couvre maintenant une frappe au milieu d’un mot dans la source et dans le gras, avec annuler/rétablir ; il reste à étendre ce parcours aux conteneurs listés plus haut.
- Dans Word de bureau, le bouton de copie a été suivi d’un collage réel du document de démonstration : Word affiche 13 pages et 2 099 mots ; titres, photos, formules MathJax et images Mermaid sont visibles. Le document de test n’a pas été enregistré.
- Les 47 tests navigateur passent sur Chrome et Edge. La matrice officielle reste à confirmer et Firefox n’a pas été testé. Les modifications restent locales, sans commit ni push.
- La sélection de texte entre volets n’est pas une exigence confirmée et reste hors des critères de défilement.
