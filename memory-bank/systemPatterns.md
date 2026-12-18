# Principes et conventions de conception

> Les détails des composants et des flux sont dans [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md).

## Invariants

- `src/` est la source de vérité pour le code ; reconstruire `dist/miroitier.html` après les modifications.
- Source Markdown et rendu modifiable doivent rester sémantiquement cohérents.
- Une URL blob d'aperçu ne doit jamais remplacer le chemin d'image original dans le Markdown.
- Autosauvegarde dans le navigateur et téléchargement dans un fichier sont deux états différents.
- Les contenus utilisateurs ne doivent pas être transmis à un serveur.

## Conventions par composant

- Les conversions et le nettoyage du HTML sont dans `src/markdown.js`.
- L'interface et l'état des documents sont gérés dans `src/app.js`.
- Les dialogues et l'édition des images/liens sont dans `src/editors.js`.
- Utiliser les scripts réellement déclarés dans `package.json`.
- Garder les changements ciblés ; plusieurs modules utilisent volontairement un style JavaScript compact.

## Erreurs ou approches à éviter

- Modifier `dist/miroitier.html` à la main au lieu de reconstruire le livrable.
- Sérialiser une URL blob temporaire à la place du chemin local d'origine.
- Confondre « Enregistré dans ce navigateur » et export vers un fichier.
- Introduire une dépendance serveur ou envoyer le contenu utilisateur sans décision explicite.
- Ajouter un ADR pour une histoire qui n'est pas documentée ; enregistrer seulement les décisions prises à l'avenir.

## Références

- [Architecture](../docs/ARCHITECTURE.md)
- [Brief du projet](projectbrief.md)
- [Commandes et environnement](techContext.md)
