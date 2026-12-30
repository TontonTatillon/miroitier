# Architecture de Miroitier

## Vue d'ensemble

Miroitier est une application web locale sans serveur. Le développement se fait dans `src/` ; `build.mjs` assemble les sources, les styles, Mermaid et la démo dans le livrable autonome versionné `dist/miroitier.html`.

## Composants

| Composant | Responsabilité |
|---|---|
| [src/index.html](../src/index.html) | Gabarit de l'interface, boîtes de dialogue et points d'insertion du build |
| [src/styles.css](../src/styles.css) | Mise en page, thèmes, barre d'outils et styles d'impression |
| [src/markdown.js](../src/markdown.js) | Conversion Markdown/HTML, nettoyage du HTML affiché, sérialisation et export Word |
| [src/highlight.js](../src/highlight.js) | Colorisation de la source Markdown |
| [src/diagrams.js](../src/diagrams.js) | File de rendu Mermaid, insertion asynchrone du SVG, commandes de zoom/déplacement et affichage temporaire en plein écran |
| [src/app.js](../src/app.js) | Édition bidirectionnelle, documents, historique, synchronisation, stockage navigateur et commandes |
| [src/clipboard-images.js](../src/clipboard-images.js) | Conversion des URL blob et SVG pour les presse-papiers HTML de Word |
| [src/bookmarklet/copy-page-to-word.js](../src/bookmarklet/copy-page-to-word.js) | Copie ponctuelle d'une page Web ou d'une sélection depuis un favori bookmarklet |
| [src/editors.js](../src/editors.js) | Dialogues d'édition d'image/lien et de diagramme |
| [build.mjs](../build.mjs) | Assemblage du HTML autonome et du bookmarklet prêt à installer |
| [test/unit/](../test/unit/) et [test/browser/](../test/browser/) | Tests de conversion et scénarios navigateur avec Chromium, Chrome et Edge |

## Flux principaux

1. La source du textarea est convertie par `md2html` et affichée dans le volet rendu modifiable.
2. Une édition du rendu est sérialisée par `html2md`, puis actualise la source et l'historique.
3. Le rendu peut utiliser des URL blob temporaires pour les images d'un dossier choisi. Un marqueur conserve le chemin relatif original pour que ces URL temporaires ne soient pas écrites dans le Markdown.
4. Les documents et leurs états de sauvegarde sont persistés dans `localStorage`. Le téléchargement d'un fichier Markdown est une action distincte ; fermer un document modifié demande une confirmation.
5. Le build incorpore Mermaid et les sources. Les figures Mermaid du volet rendu principal ont une barre de zoom indépendante (boutons, curseur de 1 à 4000 %, ajustement en largeur `↔` ou en hauteur `↕` dans le cadre, en hauteur `↟↡` ou en largeur `↞` au-dessus de `↠` à l'échelle de la fenêtre) et une zone navigable par défilement ou glisser-déposer. Au chargement, les diagrammes larges ou carrés s'ajustent en largeur au cadre; les diagrammes hauts s'ajustent en hauteur à la fenêtre. Les ajustements d'écran peuvent agrandir le diagramme au-delà de son cadre; les ascenseurs restent disponibles. Le bouton « Plein écran » ouvre une boîte de dialogue temporaire reprenant le zoom courant, avec une zone défilable qui occupe la fenêtre. Échap, le clic hors du diagramme ou « Quitter » la ferme. L'aperçu du dialogue d'édition garde son rendu simple. Les commandes ne sont pas sérialisées dans le Markdown; l'impression et la copie Word prennent le diagramme entier à sa taille adaptée.
6. MathJax est chargé du CDN uniquement lorsqu'un document contient des formules.
7. Le même helper `clipboardImageHtml()` est inclus dans Miroitier et dans la sortie autonome de `src/bookmarklet/`. Le bookmarklet est écrit sous `dist/bookmarklet/` ; il s'exécute à la demande dans l'onglet courant et ne requiert aucune extension.

## Synchronisation du défilement

`src/app.js` associe dans l'ordre les marqueurs source aux images Markdown, blocs Mermaid et formules MathJax en bloc. Chaque marqueur fournit un début et une fin pour que la hauteur d'une image ou d'un diagramme corresponde à la ligne source qui l'a créé. Les images SVG contenues dans `.mermaid-block` sont exclues des images Markdown. Les positions des éléments rendus sont calculées dans le repère de `#pre`, sans ajouter le scroll de leur parent une seconde fois.

Mermaid et MathJax peuvent modifier la géométrie après le rendu initial. Leurs changements déclenchent `miroitier-layout`, qui recalcule les repères et remappe le volet qui a reçu la dernière action utilisateur. Les scrolls programmatiques du volet miroir ne remplacent pas cette direction.

État vérifié le 22 décembre 2026 : C-02 passe dans les deux sens. Les tests Chromium contrôlent le bloc réellement visible au centre, D1/D2/D3, MathJax rendu de façon asynchrone, images hautes, plusieurs images, plusieurs Mermaid et une édition au-dessus des repères. Les 47 tests navigateur passent sur Chrome et Edge ; les ressources d’images et MathJax sont simulées localement. Le collage du document de démonstration a aussi été vérifié dans Word de bureau. Voir les limites restantes dans `memory-bank/progress.md` et la matrice dans [PLAN_TESTS_FONCTIONNELS.md](PLAN_TESTS_FONCTIONNELS.md).

## Données et stockage

- Les documents ouverts sont conservés dans le stockage local du navigateur ; ils ne sont pas transmis à un serveur.
- Les fichiers image choisis sont gardés par le navigateur pendant la session au moyen d'URL blob. Il faut réassocier leur dossier après un rechargement.
- L'export Markdown est un téléchargement. Le fichier HTML autonome est généré dans `dist/`.
- Les tests de navigateur bloquent les requêtes HTTP(S) afin de garder leurs scénarios hermétiques.
- Le plan des tests de bout en bout et les lots de reprise sont décrits dans [docs/PLAN_TESTS_FONCTIONNELS.md](PLAN_TESTS_FONCTIONNELS.md).

## Sécurité et frontières de confiance

Le contenu Markdown/HTML de l'utilisateur est converti et nettoyé avant affichage ; les scripts et attributs d'événements ne sont pas exécutés. Les images locales ne sont rendues qu'après sélection explicite d'un dossier. Les liens externes sont ouverts à la demande. MathJax constitue l'exception réseau documentée.

## Décisions et évolutions

Aucun ADR historique n'a été identifié lors de l'adaptation. Ne pas reconstituer a posteriori des justifications manquantes ; ajouter un ADR lorsqu'une nouvelle décision durable le justifie.

Les icônes, le comportement de fermeture et l'association d'images décrits ici correspondent au code local vérifié le 22 décembre 2026. Pour l'état des validations restantes, consulter [memory-bank/progress.md](../memory-bank/progress.md) ; vérifier l'état Git courant avant de se fier à cette date.
