# Miroitier — éditeur Markdown bidirectionnel autonome

**[Télécharger miroitier.html (v1.1.0)](https://github.com/TontonTatillon/miroitier/releases/download/v1.1.0/miroitier.html)**

Éditeur Markdown dans une page HTML unique, sans serveur ni installation : le texte Markdown est à gauche, le rendu mis en forme à droite, et **le rendu est modifiable** — ce que vous changez à droite est réécrit en Markdown à gauche. Source colorisée comme dans Notepad++, tableaux éditables, annuler/refaire, copie vers Word et impression PDF en A4.

> **Langue / Language** : Français (cette page)
>
> **Documents juridiques** : [Licence GPL-3.0](LICENSE.md) · [Avis de licence et copyright](legal/NOTICE.md) ([version française, informative](legal/LICENSE.fr.md)) · [CGU (fr, fait foi)](legal/CGU.md) · [Terms of Use (en, traduction)](legal/TERMS.md) · [Composants tiers](legal/THIRD-PARTY-NOTICES.md)

## Fonctionnalités

- **Deux volets synchronisés et modifiables** : Markdown brut à gauche, rendu à droite ; une modification d'un côté est répercutée de l'autre
- **Séparateur glissable** et **bouton de permutation** des volets (source à droite / rendu à gauche, choix mémorisé)
- **Synchronisation du défilement** entre les volets, avec repères sur les images
- **Documents multiples** conservés dans le navigateur ; confirmation avant de fermer un document modifié depuis son dernier export
- **Source colorisée** reprenant le langage « Markdown (preinstalled) » de Notepad++ (clair et sombre)
- **Barre d'outils à icônes** (infobulles, aucun texte dans les boutons) ; boutons grisés quand ils n'ont pas de sens à l'endroit du curseur
- **Annuler / refaire** (`Ctrl+Z` / `Ctrl+Y`) commun aux deux volets, y compris pour les tableaux
- **Édition de tableaux** dans le rendu : barre d'édition, `Tab` / `Maj+Tab`, flèches ↑ / ↓
- **Barre d'état** : caractères (espaces et sauts de ligne compris), lettres, mots, lignes, position du curseur (Ln, Col, Pos), sélection et messages
- **Copie vers Word** (HTML sobre : styles *Titre 1…6*, listes, tableaux) et **impression PDF** A4 avec coupures de page soignées
- **Bookmarklet pour les pages Web** : copier une page ou une sélection vers Word depuis un favori, sans installer d'extension ([instructions et code](src/bookmarklet/README.md))
- **Menu « À propos »** : version, licence, CGU, composants tiers
- **Thème** système, clair ou sombre. Le bouton de thème mémorise le choix dans le navigateur.
- **Diagrammes Mermaid** dans les blocs de code balisés `mermaid`. Le moteur est intégré au HTML et le crayon ouvre le code du diagramme et son aperçu côte à côte.
- **Images HTML** avec dimensions, style CSS et aperçu avant validation. Les balises `<img>` sont conservées lors des modifications du rendu ; le double-clic permet aussi d'agir sur le lien d'une image.
- **Images locales relatives** : associer le dossier qui contient les fichiers pour les afficher dans l'aperçu. Les URL blob ne remplacent pas les chemins du Markdown.

## Continuité du projet

- [Instructions pour les agents IA](AGENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Mémoire de reprise et avancement](memory-bank/activeContext.md) · [progression](memory-bank/progress.md)
- [Journal des changements non publiés](CHANGELOG.md)

## Utiliser Miroitier

Ouvrez `dist/miroitier.html` dans un navigateur (double-clic) : rien à installer.

| Action | Comment |
|---|---|
| Mise en forme | barre d'outils : gras, italique, barré, code, titres H1–H4, listes, tâches, citation, bloc de code, lien, image, tableau, ligne |
| Annuler / refaire | `Ctrl+Z` / `Ctrl+Y` (ou `Ctrl+Maj+Z`), valables pour les deux volets |
| Lien | `Ctrl+K` (modifier ou retirer : curseur dans le lien, puis `Ctrl+K`) |
| Tableaux (volet de droite) | barre d'édition au clic dans un tableau ; `Tab` / `Maj+Tab` changent de cellule, `Tab` dans la dernière cellule ajoute une ligne ; `↑` / `↓` passent à la cellule du dessus / du dessous |
| Listes (volet de droite) | `Tab` / `Maj+Tab` pour indenter ; `Entrée` dans une tâche crée une nouvelle tâche, `Entrée` sur une tâche vide quitte la liste |
| Fichiers | ouvrir et gérer plusieurs documents, associer un dossier d'images relatives, télécharger un `.md`, copier le Markdown |
| Copier vers Word | bouton Word (tout le document) ou `Ctrl+C` sur une sélection du rendu |
| PDF / impression | `Ctrl+P` (A4, marges 18/16 mm ; seul le rendu est imprimé ; titres jamais isolés en bas de page, blocs de code, citations, lignes de tableau et images non coupés) |

### Syntaxe prise en charge

Titres ATX et soulignés, paragraphes, sauts de ligne forcés, emphases (gras, italique, barré), code en ligne et blocs (` ``` ` et `~~~`, avec langue, ou indentés), citations imbriquées, listes à puces / numérotées / de tâches (imbriquées), tableaux avec alignement, liens (en ligne, de référence, automatiques), images, lignes horizontales, échappements, **notes de bas de page** (`[^id]`), **listes de définitions** (`Terme` / `: définition`), **formules** (`$…$`, `$$…$$`), **HTML brut** (balises en ligne courantes ; blocs `<details>`, `<div>`, `<table>`… affichés mais modifiables uniquement dans le texte source ; scripts et attributs `on…` supprimés).

### Limites connues

- Les liens de référence deviennent des liens classiques dès qu'on modifie le rendu.
- Pas de paragraphes multiples ni de blocs de code **dans** un item de liste.
- Les titres, listes, citations et blocs ne sont pas applicables dans une cellule de tableau (le Markdown ne peut pas le représenter) : les boutons sont alors grisés.
- Le collage dans Word dépend de l'option de collage de Word (voir plus bas).

## Structure du projet

```
AGENTS.md               # Instructions persistantes pour les agents IA
CHANGELOG.md            # Changements non publiés et versions
memory-bank/            # Contexte produit, technique et point de reprise
README.md               # Guide de démarrage humain
src/
  index.html            # Gabarit de la page unique
  styles.css            # Styles, thèmes clair/sombre, impression A4
  markdown.js           # Bibliothèque : Markdown→HTML, HTML→Markdown, export Word, plan structurel (tests)
  highlight.js          # Colorisation de la source (langage Markdown de Notepad++)
  app.js                # Interface : barre d'outils, historique, tableaux, barre d'état, copie Word
  clipboard-images.js   # Préparation des images du presse-papiers, partagée avec le bookmarklet
  bookmarklet/
    copy-page-to-word.js # Source du bookmarklet autonome
    README.md            # Installation, images et compatibilité navigateurs
  diagrams.js           # Rendu local des diagrammes avec Mermaid
  editors.js            # Dialogues d'édition d'image HTML et de diagramme
  favicon.svg           # Icône du fichier HTML autonome
build.mjs               # Assemble src/ en un seul fichier dans dist/
dist/
  miroitier.html        # Livrable autonome (généré par le build)
  bookmarklet/
    copy-page-to-word.bookmarklet.txt # URL javascript: prête à enregistrer dans un favori
test/
  fixtures/             # reference.md : document de référence (≈ 3 pages A4)
  unit/                 # Tests unitaires (node:test + jsdom)
  browser/              # Tests de bout en bout (Playwright + Chromium) et scénarios aléatoires
legal/                  # Avis de copyright, traduction, CGU/TERMS, composants tiers
  NOTICE.md
  LICENSE.fr.md
  CGU.md
  TERMS.md
  THIRD-PARTY-NOTICES.md
docs/                   # Architecture et guide de publication sur GitHub
  ARCHITECTURE.md       # Composants et flux actuels
  PUBLIER-SUR-GITHUB.md
LICENSE.md              # Texte intégral de la GNU GPL version 3 (anglais)
```

## Installation et développement

Prérequis : Node.js ≥ 20.

```bash
# Installer les dépendances de compilation et de test
npm install

# Assembler src/ -> dist/miroitier.html
npm run build

# Tests unitaires (jsdom), très rapides
npm run test:unit

# Tests dans un vrai Chromium
npm run test:browser

# Scénarios aléatoires : FUZZ_SEEDS=20 FUZZ_STEPS=60 FUZZ_FROM=1
npm run test:fuzz

# Tous les tests
npm test
```

Navigateur des tests : `npx playwright-core install chromium` (une fois). À défaut, la dépendance optionnelle `@sparticuz/chromium` est utilisée ; on peut aussi pointer `CHROME_PATH` vers un Chrome/Chromium existant.

**Modifier le code = modifier `src/`, puis `npm run build`** : `dist/miroitier.html` est un fichier généré, versionné pour pouvoir être téléchargé directement ; l'intégration continue vérifie qu'il correspond aux sources.

### Ce que vérifient les tests

Le principe central : après **chaque** action, le rendu visuel et le Markdown doivent « dire la même chose » (fonction `outline`, comparaison structurelle). Les tests couvrent le document de référence, les listes imbriquées et cases à cocher (y compris les structures invalides que Chrome produit après `Tab`), les tableaux (clavier et barre), les liens, annuler/refaire, la copie vers Word (presse-papiers lu pour de vrai), l'impression A4 (PDF généré, nombre de pages), la colorisation (alignement exact sur le texte saisi), la barre d'état, le menu « À propos », la cohérence des documents juridiques et un test aléatoire reproductible (une graine = un scénario rejouable).

## Coller dans Word

Le HTML copié ne contient que des balises sémantiques ; Word les convertit en styles *Titre 1…6*. `Ctrl + V` fonctionne ; sinon utiliser **Coller / Collage spécial / Format HTML**, qui donne le résultat attendu (le choix « Conserver la mise en forme source » du menu de collage donne un résultat différent).

## Téléchargement et sécurité

Téléchargez l'outil **exclusivement** depuis le dépôt officiel : `https://github.com/TontonTatillon/miroitier` (voir CGU, article 6).

Miroitier fonctionne en local et ne transmet aucun document (voir les CGU).

## Licence et conditions d'utilisation

- **Licence** : GNU GPL version 3 ou ultérieure, © 2026 Adrien LANGLOIS — texte intégral dans [LICENSE.md](LICENSE.md), avis de copyright dans [legal/NOTICE.md](legal/NOTICE.md). La traduction française de l'avis, informative, se trouve dans [legal/LICENSE.fr.md](legal/LICENSE.fr.md).
- **Conditions d'utilisation** : [CGU](legal/CGU.md) (français, fait foi) ; traduction anglaise dans [legal/TERMS.md](legal/TERMS.md).
- **Composants tiers** (MathJax, Mermaid, Lucide, Notepad++) : liste et textes de licence dans [legal/THIRD-PARTY-NOTICES.md](legal/THIRD-PARTY-NOTICES.md).
- **Contact** : `https://github.com/TontonTatillon/miroitier/issues`.

## Archives

Le dossier local `archives/`, ignoré par Git, rassemble le contexte du projet (`miroitier--contexte.md`), l'historique de sa conception (`claude-session-export.html`) et le kit juridique d'origine (`legal-kit-v1.1.zip`).
