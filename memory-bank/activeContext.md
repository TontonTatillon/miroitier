# Contexte actif et point de reprise

- Actualisé : 2026-12-20
- Branche : `main`
- Commit de base : `e1f30d9` (`Fiabiliser la passation multi-agent`), `main` alignée avec `origin/main` avant les changements locaux.
- Dernière demande produit : renforcer les tests unitaires et fonctionnels de l'éditeur et corriger le bouton de texte barré.
- État local : le bouton œil cyclique reste présent. Les wrappers Markdown inline déplacent les espaces en dehors des marqueurs et basculent le format au second clic. Build et suites complètes vérifiés : 67 tests unitaires et 38 tests navigateur. Voir [progress.md](progress.md).

## Livré dans le dernier lot

Le commit `ef73c5a` a ajouté/corrigé :

- association explicite d'un dossier local pour afficher les images aux chemins relatifs, sans remplacer ces chemins par des URL blob dans le Markdown ;
- édition du lien d'une image, ouverture du lien et actions pour retirer le lien ou supprimer l'image ;
- confirmation avant fermeture d'un document modifié ;
- icônes et commandes des sélecteurs de documents, dossier d'images, démo et copie HTML vers Word ;
- documentation de reprise, architecture, briefs et conventions pour les prochains agents.

Le commit `1e73c55` a actualisé cette passation après la synchronisation GitHub. Les notes de changements restent sous « Non publié » jusqu'à une livraison/version, même si les commits sont déjà poussés.

## Prochaine action

Poursuivre l'extension de la couverture fonctionnelle des outils moins exercés (notamment insertion de lien/image depuis la source et commandes de fichiers). Le lot actuel couvre les formats inline, les blocs, le cycle d'affichage, les tableaux, les images, Mermaid, le thème, les documents et les actions de copie.

## Contexte de reprise et limites

- Point d'entrée : [AGENTS.md](../AGENTS.md), puis ce fichier et [progress.md](progress.md).
- Pour comprendre le produit : [projectbrief.md](projectbrief.md), [productContext.md](productContext.md), [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) et [techContext.md](techContext.md).
- Scripts et dépendances de référence : `package.json` et `package-lock.json`.
- `archives/` est volontairement ignoré et non poussé. Un agent sur une autre machine ne disposera pas de l'archive `Modele_Projet_IA_Niveau2.zip` ni des documents utilisateurs ; le contexte nécessaire au projet est résumé dans les fichiers versionnés ci-dessus.
- `test-results/` est ignoré par Git : sa copie locale de dépendances ne sera pas récupérée depuis GitHub. Sur un autre PC, exécuter `npm ci` à la racine du dépôt pour installer les dépendances verrouillées par `package-lock.json` (si elles ne sont pas déjà installées). Ne pas versionner `test-results/`.
- Aucun secret, export de conversation ou document utilisateur ne doit être ajouté à Git.

## Question durable ouverte

- La matrice officielle des navigateurs/versions supportés reste à confirmer avant d'en faire une exigence.
