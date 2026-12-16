# Guide de référence de l'éditeur Markdown

Ce document de référence sert de **jeu d'essai** à l'éditeur Markdown bidirectionnel. Il rassemble, dans un volume proche de trois pages A4, toutes les constructions que l'éditeur doit savoir lire, afficher, modifier puis réécrire sans rien perdre.

Chaque section est volontairement dense : plusieurs paragraphes, des listes imbriquées, des tableaux et des notes. Si une modification faite dans la partie visuelle ne se retrouve pas à l'identique dans le texte source, un test échoue.

## 1. Présentation générale

L'éditeur affiche deux volets. À gauche, le texte brut ; à droite, le rendu mis en forme, que l'on peut modifier directement. Les deux volets restent synchronisés : une frappe d'un côté met à jour l'autre côté, avec une sauvegarde automatique dans le navigateur.

### Objectifs

Le premier objectif est la **fidélité** : ce que l'on voit doit correspondre exactement à ce qui est écrit. Le second est le *confort* d'édition, avec une barre d'outils, des raccourcis clavier, l'annulation et le rétablissement. Le troisième est l'export : copier vers Word, ou imprimer en PDF sans coupures malheureuses.

#### Public visé

Rédacteurs, enseignants, développeurs et toute personne qui préfère un texte simple à un traitement de texte lourd, tout en gardant la possibilité de produire un document soigné.

##### Niveau de détail cinq

Ce titre de niveau cinq vérifie que tous les niveaux sont reconnus.

###### Niveau de détail six

Dernier niveau de titre prévu par la syntaxe.

## 2. Mise en forme du texte

Un paragraphe peut contenir du **gras**, de l'*italique*, du ***gras italique***, du ~~texte barré~~, du `code en ligne`, un [lien avec titre](https://example.org "Page d'exemple"), une adresse automatique <https://example.org/auto> et une adresse brute https://example.org/brute dans le fil du texte.

Première ligne d'un saut forcé\
deuxième ligne du même paragraphe. Les caractères spéciaux s'échappent : \*pas d'italique\*, \# pas un titre, 1\. pas une liste.

On trouve aussi du HTML en ligne : appuyez sur <kbd>Ctrl</kbd>+<kbd>S</kbd>, écrivez H<sub>2</sub>O ou x<sup>2</sup>, mettez en <mark>surbrillance</mark> ou en <u>souligné</u>. Les formules courtes s'écrivent ainsi : $E=mc^2$ puis $\sum_{i=1}^{n} i$.

## 3. Listes

### Liste à puces imbriquée

- Premier niveau, élément un
    - Deuxième niveau, élément un
        - Troisième niveau avec **gras**
        - Troisième niveau, second élément
    - Deuxième niveau, élément deux
- Premier niveau, élément deux

### Liste numérotée

1. Préparer le document
2. Relire
    1. Orthographe
    2. Mise en page
3. Publier

### Liste de tâches imbriquée

- [x] Rédiger le plan
    - [x] Définir les objectifs
    - [ ] Choisir les exemples
        - [x] Un exemple simple
        - [ ] Un exemple complexe
- [ ] Relire le document
    - [ ] Relecture technique
- [x] Archiver

### Listes mixtes

- Puce de premier niveau
    1. Numéro imbriqué un
    2. Numéro imbriqué deux
        - [ ] Tâche dans un numéro
- Autre puce

- Puce isolée un
- Puce isolée deux

1. Numéro isolé un
2. Numéro isolé deux

## 4. Citations et code

> Une citation sur un paragraphe, assez longue pour passer à la ligne dans l'aperçu.
>
> > Citation imbriquée avec de l'*italique*.
>
> - élément de liste dans la citation
> - second élément

```js
function bonjour(nom) {
  return `Bonjour ${nom}`;
}
```

Paragraphe avant un bloc indenté.

    ligne indentée de code
    seconde ligne indentée

~~~python
print("bloc délimité par des tildes")
~~~

## 5. Tableaux

| Fonction | Statut | Priorité |
| :-- | :-: | --: |
| Titres | **fait** | 1 |
| Listes de tâches | en cours | 2 |
| Export `PDF` | fait | 3 |
| Formules | [lien](https://example.org) | 4 |

Un second tableau, sans alignement particulier :

| A | B |
| --- | --- |
| a1 | b1 |
| a2 | b2 |

## 6. Notes, définitions et formules

Une phrase avec une note[^1] et une autre note plus longue[^longue]. Les notes se numérotent dans l'ordre des appels.

Terme un
: Première définition du terme un.
: Seconde définition du même terme.

Terme deux
: Définition du terme deux.

$$
\int_0^1 x^2\,dx = \frac{1}{3}
$$

## 7. HTML brut

<details>
<summary>Détails repliables</summary>

Contenu **brut** à l'intérieur du bloc.

</details>

<!-- commentaire conservé tel quel -->

<div align="center">Bloc centré écrit en HTML</div>

## 8. Texte courant

Rédiger un long document demande de la méthode. On commence par un plan, on déroule les idées dans l'ordre, puis on relit en cherchant les redites, les phrases trop longues et les transitions manquantes. Un éditeur qui conserve la structure du texte, titres compris, permet de réorganiser le document sans jamais perdre le fil de ce que l'on a écrit.

La lecture à l'écran diffère de la lecture sur papier. À l'écran, les titres servent de repères et les paragraphes courts facilitent le parcours. Sur papier, la pagination compte : un titre ne doit pas rester seul en bas de page, un tableau ne doit pas être coupé au milieu d'une ligne, et un bloc de code court gagne à rester d'un seul tenant.

Le copier-coller vers un traitement de texte est un cas d'usage fréquent. L'utilisateur sélectionne une partie du rendu, la colle dans Word et espère retrouver les styles de titre, les listes et les tableaux. Pour que cela fonctionne, le HTML placé dans le presse-papiers doit rester sobre : des balises sémantiques, aucun style en ligne qui masquerait les styles du document de destination.

La synchronisation entre le texte source et le rendu est la fonction la plus délicate. Une liste imbriquée avec des cases à cocher, un tableau dont on ajoute une colonne, un lien que l'on modifie dans une boîte de dialogue : chaque opération doit laisser les deux volets d'accord. C'est pourquoi les tests comparent, après chaque action, la structure du rendu avec celle que produirait le texte source.

Enfin, l'annulation doit être fiable. Après une frappe, un changement de titre ou l'insertion d'une ligne de tableau, la combinaison Ctrl+Z restaure l'état précédent dans les deux volets, et Ctrl+Y le rétablit. Un historique commun aux deux volets évite les surprises lorsque l'on alterne entre l'édition du texte brut et celle du rendu.

---

[^1]: Première note de bas de page.
[^longue]: Seconde note, volontairement plus longue, qui s'étend sur une phrase complète afin de vérifier le rendu des notes dans la liste finale.
