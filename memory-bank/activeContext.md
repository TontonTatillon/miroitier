# Contexte actif et point de reprise

- Actualisé : 2026-12-18
- Branche : `main`
- Commit courant attendu : `1e73c55` (`Mettre à jour la passation après synchronisation`), poussé sur `origin/main`
- État observé à la dernière reprise : arbre propre, `main` alignée avec `origin/main` ; vérifier à nouveau `git status` avant toute modification.
- Dernière demande produit en cours : aucune demande de code ouverte. La prochaine tâche de validation est T-001 dans [progress.md](progress.md).

## Livré dans le dernier lot

Le commit `ef73c5a` a ajouté/corrigé :

- association explicite d'un dossier local pour afficher les images aux chemins relatifs, sans remplacer ces chemins par des URL blob dans le Markdown ;
- édition du lien d'une image, ouverture du lien et actions pour retirer le lien ou supprimer l'image ;
- confirmation avant fermeture d'un document modifié ;
- icônes et commandes des sélecteurs de documents, dossier d'images, démo et copie HTML vers Word ;
- documentation de reprise, architecture, briefs et conventions pour les prochains agents.

Le commit `1e73c55` a actualisé cette passation après la synchronisation GitHub. Les notes de changements restent sous « Non publié » jusqu'à une livraison/version, même si les commits sont déjà poussés.

## Prochaine action

Suivre T-001 dans [progress.md](progress.md) : vérifier le comportement de fermeture et lancer `npm test` sur le code actuel. La dernière suite connue (62 unitaires et 33 navigateur) est antérieure aux changements récents d'icône et de confirmation ; ne pas la présenter comme validation de `1e73c55`.

## Contexte de reprise et limites

- Point d'entrée : [AGENTS.md](../AGENTS.md), puis ce fichier et [progress.md](progress.md).
- Pour comprendre le produit : [projectbrief.md](projectbrief.md), [productContext.md](productContext.md), [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) et [techContext.md](techContext.md).
- Scripts et dépendances de référence : `package.json` et `package-lock.json`.
- `archives/` est volontairement ignoré et non poussé. Un agent sur une autre machine ne disposera pas de l'archive `Modele_Projet_IA_Niveau2.zip` ni des documents utilisateurs ; le contexte nécessaire au projet est résumé dans les fichiers versionnés ci-dessus.
- `test-results/` est ignoré par Git : sa copie locale de dépendances ne sera pas récupérée depuis GitHub. Sur un autre PC, exécuter `npm ci` à la racine du dépôt pour installer les dépendances verrouillées par `package-lock.json` (si elles ne sont pas déjà installées). Ne pas versionner `test-results/`.
- Aucun secret, export de conversation ou document utilisateur ne doit être ajouté à Git.

## Question durable ouverte

- La matrice officielle des navigateurs/versions supportés reste à confirmer avant d'en faire une exigence.
