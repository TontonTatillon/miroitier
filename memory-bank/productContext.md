# Contexte produit et utilisateurs

## Utilisateurs concernés

Personnes qui rédigent ou révisent du Markdown et souhaitent voir et modifier son rendu. Les profils et le niveau technique visés précisément restent à confirmer.

## Problèmes à résoudre

- L'édition de Markdown brut peut rendre difficile l'aperçu de la structure finale.
- Un éditeur visuel classique peut rendre la source Markdown moins visible ou moins contrôlable.
- Les images locales relatives et documents multiples doivent rester utilisables dans un éditeur ouvert comme fichier local.

## Parcours principaux

1. Ouvrir `dist/miroitier.html`, créer un document ou charger un fichier Markdown.
2. Éditer la source ou le rendu et vérifier que l'autre volet suit.
3. Si le document utilise des chemins d'images relatifs, associer le dossier qui les contient.
4. Télécharger le Markdown, copier vers Word ou imprimer.
5. En cas de fermeture avec des modifications non exportées, choisir de poursuivre la fermeture ou de garder le document ouvert.

## Cas d'usage

- Rédiger avec une source colorisée et un aperçu synchronisé.
- Réviser des tableaux, listes, liens, images, diagrammes Mermaid et formules.
- Ouvrir plusieurs documents locaux et les conserver dans le stockage du navigateur.
- Présenter un rendu à l'écran ou le copier dans Word.

## Comportements attendus et critères d'acceptation

- Une modification prise en charge dans l'un des volets est répercutée dans l'autre.
- Le défilement doit garder le même passage du document visible dans les deux volets, y compris avec images hautes, Mermaid et formules qui changent la hauteur du rendu. Le simple alignement des ratios de scrollbar ne suffit pas comme critère.
- Les documents sont conservés dans le navigateur, tandis qu'un export vers un fichier est une action distincte.
- L'aperçu des images locales reste temporaire et la source conserve le chemin original.
- Une image liée permet d'ouvrir, modifier ou retirer le lien, ou de supprimer l'image.
- La fermeture d'un document dont le contenu diffère du dernier export demande confirmation.
- Un bouton œil dans la barre d'outils, juste à gauche du bouton de permutation des volets, fait défiler les affichages : source et aperçu, source seule, puis aperçu seul.
- Les blocs Mermaid sont rendus par la version stable 12.4.1 embarquée ; le code source Mermaid reste conservé lors de l'édition et de la sérialisation.
- Chaque diagramme Mermaid du volet rendu principal dispose de son propre zoom (−, curseur de 1 à 4000 %, +), de quatre ajustements (`↔` largeur dans le cadre, `↕` hauteur dans le cadre, `↟↡` hauteur de la fenêtre, `↞` au-dessus de `↠` largeur de la fenêtre) et d'une zone défilable que l'on peut déplacer à la souris. Au chargement, les schémas larges ou carrés cadrent leur largeur dans le cadre; les schémas plus hauts cadrent leur hauteur sur la fenêtre. Les ajustements d'écran peuvent agrandir l'image au-delà du cadre; les ascenseurs restent disponibles. Un affichage temporaire en plein écran reprend le zoom courant et permet de parcourir le diagramme; Échap ou « Quitter » le referme. Ces commandes restent hors du Markdown et des exports.

## Contraintes d'expérience utilisateur et d'accessibilité

- Les commandes de barre d'outils utilisent des infobulles et des libellés accessibles.
- Les confirmations doivent distinguer clairement garder le document ouvert et le fermer.
- Le dossier d'images est choisi explicitement par l'utilisateur.
- La sélection de texte d'un volet n'est pas actuellement spécifiée comme se répercutant sur l'autre volet ; traiter séparément d'une régression de défilement.

## Questions à confirmer

- Les navigateurs supportés et les exigences d'accessibilité formelles sont à confirmer.
- Tous les parcours utilisateurs n'ont pas encore une couverture technique complète ; suivre les lots et critères d'arrêt dans `docs/PLAN_TESTS_FONCTIONNELS.md`.
