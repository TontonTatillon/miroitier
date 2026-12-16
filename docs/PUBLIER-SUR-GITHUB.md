# Publier Miroitier dans le dépôt GitHub existant

Dépôt cible : <https://github.com/TontonTatillon/miroitier> (déjà créé). Décompressez `miroitier-depot.zip` : vous obtenez un dossier `miroitier/`.

> Ne faites **pas** « Upload files » (glisser-déposer) sur le site github.com : les dossiers cachés comme `.github` (intégration continue) risquent d'être ignorés.
> Ne communiquez jamais votre mot de passe ou un jeton d'accès GitHub à quelqu'un d'autre, y compris à un assistant : l'envoi se fait depuis votre ordinateur, authentifié par vous.

## Méthode 1 — GitHub Desktop (la plus simple)

1. Installez [GitHub Desktop](https://desktop.github.com) et connectez-vous à votre compte.
2. `File` → `Clone repository…` → onglet *GitHub.com* → `TontonTatillon/miroitier` → choisissez un dossier local → `Clone`.
3. Copiez **tout le contenu** du dossier `miroitier/` décompressé (y compris `.github` et `.gitignore`) dans le dossier cloné.
4. GitHub Desktop liste les fichiers ajoutés : message « Version initiale » → **Commit to main** → **Push origin**.

## Méthode 2 — ligne de commande, dépôt cloné d'abord (même principe, sans interface)

```powershell
git clone https://github.com/TontonTatillon/miroitier.git
# copiez le contenu du dossier décompressé dans le dossier miroitier cloné, puis :
cd miroitier
git add .
git commit -m "Version initiale"
git push origin main
```

## Méthode 3 — ligne de commande, depuis le dossier décompressé

```powershell
cd miroitier
git init -b main
git add .
git commit -m "Version initiale"
git remote add origin https://github.com/TontonTatillon/miroitier.git
git push -u origin main
```

Si GitHub répond « rejected » parce que le dépôt contient déjà un commit (README ou licence créés avec le dépôt) : utilisez plutôt la méthode 1 ou 2,
ou `git pull origin main --allow-unrelated-histories` puis résolvez les éventuels conflits (gardez vos fichiers) avant le `git push`.

(Si git demande une connexion : la fenêtre de « Git Credential Manager » s'ouvre dans le navigateur.)

## Après la publication

- Onglet **Actions** : le workflow `tests` s'exécute à chaque envoi (tests unitaires + tests navigateur) et conserve `dist/miroitier.html` comme résultat téléchargeable. Si l'étape « dist/ à jour » échoue : `npm run build`, puis nouveau commit.
- **Fichiers légaux** : `LICENSE.md` (racine) et le dossier `legal/` (avis de licence et sa traduction, CGU, Terms, composants tiers) sont déjà dans l'archive ; le `README.md` les relie tous. Le dossier local `archives/` est ignoré par Git.
- **Partager l'éditeur sans le code** : donnez simplement le fichier `dist/miroitier.html`.
- Pour travailler : modifier `src/`, `npm run build`, `npm test`, puis commit et push.
