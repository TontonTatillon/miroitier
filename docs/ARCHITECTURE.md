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
| [src/diagrams.js](../src/diagrams.js) | Rendu des blocs Mermaid intégrés |
| [src/app.js](../src/app.js) | Édition bidirectionnelle, documents, historique, synchronisation, stockage navigateur et commandes |
| [src/editors.js](../src/editors.js) | Dialogues d'édition d'image/lien et de diagramme |
| [build.mjs](../build.mjs) | Assemblage du HTML autonome |
| [test/unit/](../test/unit/) et [test/browser/](../test/browser/) | Tests de conversion et scénarios dans Chromium |

## Flux principaux

1. La source du textarea est convertie par `md2html` et affichée dans le volet rendu modifiable.
2. Une édition du rendu est sérialisée par `html2md`, puis actualise la source et l'historique.
3. Le rendu peut utiliser des URL blob temporaires pour les images d'un dossier choisi. Un marqueur conserve le chemin relatif original pour que ces URL temporaires ne soient pas écrites dans le Markdown.
4. Les documents et leurs états de sauvegarde sont persistés dans `localStorage`. Le téléchargement d'un fichier Markdown est une action distincte ; fermer un document modifié demande une confirmation.
5. Le build incorpore Mermaid et les sources. MathJax est chargé du CDN uniquement lorsqu'un document contient des formules.

## Données et stockage

- Les documents ouverts sont conservés dans le stockage local du navigateur ; ils ne sont pas transmis à un serveur.
- Les fichiers image choisis sont gardés par le navigateur pendant la session au moyen d'URL blob. Il faut réassocier leur dossier après un rechargement.
- L'export Markdown est un téléchargement. Le fichier HTML autonome est généré dans `dist/`.
- Les tests de navigateur bloquent les requêtes HTTP(S) afin de garder leurs scénarios hermétiques.

## Sécurité et frontières de confiance

Le contenu Markdown/HTML de l'utilisateur est converti et nettoyé avant affichage ; les scripts et attributs d'événements ne sont pas exécutés. Les images locales ne sont rendues qu'après sélection explicite d'un dossier. Les liens externes sont ouverts à la demande. MathJax constitue l'exception réseau documentée.

## Décisions et évolutions

Aucun ADR historique n'a été identifié lors de l'adaptation. Ne pas reconstituer a posteriori des justifications manquantes ; ajouter un ADR lorsqu'une nouvelle décision durable le justifie.

Les icônes, le comportement de fermeture et l'association d'images décrits ici correspondent au code versionné dans `main` au 18 décembre 2026. Pour l'état des validations restantes, consulter [memory-bank/progress.md](../memory-bank/progress.md) ; vérifier l'état Git courant avant de se fier à cette date.
