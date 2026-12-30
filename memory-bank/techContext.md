# Contexte technique et environnement

## Systèmes et outils requis

- Langage serveur : aucun. Interface : HTML, CSS et JavaScript sans framework.
- Node.js ≥ 22.12 pour le build et les tests (`package.json`).
- Build : esbuild ; tests : node:test, jsdom, Playwright Core et Chromium.

## Dépendances et configuration

- Manifeste : [package.json](../package.json)
- Verrouillage : [package-lock.json](../package-lock.json)
- Aucune variable d'environnement n'est requise pour le build.
- `CHROME_PATH` peut indiquer un exécutable Chromium/Chrome pour les tests navigateur.

## Installation

```sh
npm install
```

Cette commande n'a pas été relancée lors de la présente adaptation documentaire.

## Lancement et construction

L'utilisateur final ouvre `dist/miroitier.html` dans un navigateur. Pour reconstruire le livrable depuis les sources :

```sh
npm run build
```

Le build a réussi le 22 décembre 2026 dans `npm test` et a produit `dist/miroitier.html` (5 898 402 octets). Ses avertissements proviennent de métadonnées et imports de dépendances tierces dans la copie locale de modules ; le build a quand même produit le HTML.

## Tests et contrôles qualité

| Contrôle | Commande | État observé |
|---|---|---|
| Tests unitaires | `npm run test:unit` | 67 réussis, 0 échec lors de `npm test` le 22 décembre 2026 |
| Tests navigateur | `npm run test:browser` avec `CHROME_PATH` | 47 réussis, 0 échec dans Google Chrome et Microsoft Edge, dont 43 tests éditeur et 4 fuzz |
| Suite complète | `npm test` avec `CHROME_PATH` sur Chrome | Réussie le 22 décembre 2026 : 67 unitaires et 47 navigateur au total |
| Fuzz navigateur | Inclus dans `npm test` via `test/browser/*.test.js` | 4 scénarios réussis |
| Espaces du diff | `git diff --check` | Réussi après la mise à jour documentaire finale le 22 décembre 2026 |

## Services externes et accès

- MathJax 3.2.2 est chargé depuis cdnjs uniquement si le document contient des formules.
- Les images locales viennent du dossier sélectionné par l'utilisateur ; Mermaid est intégré au livrable.

## Différences entre machines ou plateformes

- Le navigateur doit permettre de choisir un dossier pour associer les images relatives. Chrome et Edge ont passé la suite ; la matrice officielle reste à confirmer et Firefox n’a pas été testé.
- Sur la machine de travail observée, une copie locale ignorée des dépendances de test est disponible sous `test-results/` ; elle n'est pas versionnée et n'est pas garantie sur une autre machine.
- Versions observées le 29 décembre 2026 sur la machine de reprise : Node.js 26.15.1 (`node.exe --version`) et npm 12.2.2 (`npm.cmd --version`). Le build et les tests n’ont pas été exécutés pendant cette reprise; ces versions sont observées, pas validées fonctionnellement ici. Dans PowerShell, `npm` a déclenché une erreur d’accès via le wrapper `npm.ps1`; l’appel direct à `npm.cmd` a fourni la version sans erreur.
