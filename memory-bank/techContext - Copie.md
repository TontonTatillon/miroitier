# Contexte technique et environnement
  Modification test
## Systèmes et outils requis

- Langage serveur : aucun. Interface : HTML, CSS et JavaScript sans framework.
- Node.js ≥ 20 pour le build et les tests.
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

Le build a réussi le 18 décembre 2026. Ses avertissements proviennent de métadonnées et imports de dépendances tierces dans la copie locale de modules ; le build a quand même produit le HTML.

## Tests et contrôles qualité

| Contrôle | Commande | État observé |
|---|---|---|
| Tests unitaires | `npm run test:unit` | 62 tests réussis lors de la dernière suite complète connue, avant les derniers changements d'icône et de confirmation |
| Tests navigateur | `npm run test:browser` | 33 tests réussis lors de la dernière suite complète connue, avant les derniers changements d'icône et de confirmation |
| Suite complète | `npm test` | Dernier résultat connu : 62 tests unitaires et 33 tests navigateur réussis ; à relancer sur l'état courant |
| Fuzz navigateur | `npm run test:fuzz` | Script disponible ; résultat courant non vérifié |
| Espaces du diff | `git diff --check` | Réussi avant/après les changements de code les plus récents ; à refaire après modification |

## Services externes et accès

- MathJax 3.2.2 est chargé depuis cdnjs uniquement si le document contient des formules.
- Les images locales viennent du dossier sélectionné par l'utilisateur ; Mermaid est intégré au livrable.

## Différences entre machines ou plateformes

- Le navigateur doit permettre de choisir un dossier pour associer les images relatives.
- Sur la machine de travail observée, une copie locale ignorée des dépendances de test est disponible sous `test-results/` ; elle n'est pas versionnée et n'est pas garantie sur une autre machine.
- Versions Node/npm courantes observées le 17 décembre 2026 : Node 26.15.0 et npm 11.21.3. À revérifier sur toute autre machine.
