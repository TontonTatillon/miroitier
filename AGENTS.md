# Instructions pour les agents IA

## Contexte du projet

- Lire [memory-bank/activeContext.md](memory-bank/activeContext.md) et [memory-bank/progress.md](memory-bank/progress.md) au début d'une reprise significative, puis vérifier l'état réel de Git.
- Lire [memory-bank/projectbrief.md](memory-bank/projectbrief.md) et [memory-bank/productContext.md](memory-bank/productContext.md) pour une première prise en main ou une évolution du périmètre.
- Consulter [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [memory-bank/systemPatterns.md](memory-bank/systemPatterns.md) et [memory-bank/techContext.md](memory-bank/techContext.md) selon la tâche.
- Le README est le guide de démarrage humain ; `package.json` et `package-lock.json` font autorité pour les scripts et dépendances.

## Développement

- Modifier les sources dans `src/`. `dist/miroitier.html` est généré par `node build.mjs` et doit être reconstruit après une modification des sources.
- Préserver la structure existante, les changements locaux et le style JavaScript du projet. Ne pas reformater largement les sources compactes.
- Avant de clôturer une tâche significative, examiner le diff et vérifier les liens documentaires concernés. Indiquer clairement les vérifications non effectuées.
- Mettre à jour `memory-bank/activeContext.md` et `memory-bank/progress.md` quand l'état ou la prochaine action change ; modifier les documents stables seulement si leur contenu évolue.

## Données et sécurité

- Miroitier est un éditeur local sans serveur. Ne pas ajouter de télémétrie, d'envoi de documents ou de dépendance réseau sans décision explicite.
- Ne jamais versionner de secrets, de journaux bruts, d'exports de conversations ou de documents utilisateur. Vérifier `.gitignore` et les fichiers déjà suivis.
- Les images locales choisies pour l'aperçu sont des URL temporaires en mémoire ; préserver les chemins de source Markdown lors de la sérialisation.

## Git

- Préserver les modifications préexistantes et ne pas réinitialiser, nettoyer ou écraser le travail local.
- Ne pas effectuer de commit, push, publication, changement de distant ou réécriture d'historique sans autorisation explicite.
