# Copier une page Web vers Word avec un bookmarklet

Ce bookmarklet copie le HTML d'une page Web et prépare ses images pour le collage dans Word. La copie standard d'une page par le navigateur ne restitue pas toujours correctement dans Word les images temporaires `blob:`, les SVG intégrés ou les dessins dans un canevas. Le bookmarklet intègre les images `blob:` au HTML, convertit les formats non PNG/JPEG en PNG, rasterise les SVG et copie les canevas accessibles. Il garde aussi les balises de titre `h1` à `h6`, afin que Word puisse les convertir en styles de titre, et conserve les structures HTML courantes comme les paragraphes, emphases, liens, listes et tableaux. Les styles calculés visibles les plus courants sont ajoutés en ligne pour améliorer le rendu dans Word.

## Où trouver le code

- Code source du bookmarklet : `src/bookmarklet/copy-page-to-word.js`
- Préparation des images, partagée avec Miroitier : `src/clipboard-images.js`
- Fichier prêt à enregistrer comme favori : `dist/bookmarklet/copy-page-to-word.bookmarklet.txt`

Reconstruire les fichiers générés après une modification :

```bash
npm run build
```

Le fichier `.txt` contient une seule ligne commençant par `javascript:`. Copie toute cette ligne dans l'adresse d'un favori.

## Installer et utiliser

1. Afficher la barre des favoris ou marque-pages.
2. Créer un favori quelconque, puis modifier son adresse en y collant le contenu du fichier `dist/bookmarklet/copy-page-to-word.bookmarklet.txt` qui consiste en une seule ligne.
3. Nommer le favori, par exemple **📷Copier la page pour Word📋**.
4. Sur une page Web, cliquer sur ce favori.
5. Si un texte est sélectionné, le bookmarklet copie toutes les plages de cette sélection et les images vivantes qui y sont associées. Si le navigateur omet une image lors du clonage de la sélection, il ajoute une copie de l'élément image ; si aucune image n'est associée, il cherche jusqu'à 12 images affichées près de la sélection. Sinon, il choisit le premier élément `article`, puis `main`, puis le corps de page (`body`).
6. Dans Word, coller avec `Ctrl+V`. Si Word choisit le texte brut, utiliser **Collage spécial → HTML**.

Il s'exécute seulement après le clic et seulement dans l'onglet courant. Le message **Préparation pour Word…** apparaît au lancement, puis indique le résultat, la méthode de copie, le nombre de caractères, les images détectées dans la sélection, les images proches ajoutées, le nombre d'images exportées et celles intégrées. Ces compteurs distinguent un échec de découverte d'image d'un refus CORS pendant l'intégration. Si aucun message n'apparaît, le navigateur ou la politique de sécurité de la page a probablement bloqué l'URL `javascript:` avant l'exécution. Le bookmarklet manipule le fragment DOM directement pour fonctionner aussi sur les pages qui imposent Trusted Types. Aucun script ne reste installé dans le navigateur ou dans la page.

## Images

- Les URL `blob:` de la page sont converties en données intégrées dans le HTML. Les PNG et JPEG conservent leurs octets d'origine ; les autres formats d'image sont convertis en PNG.
- Les SVG intégrés et les éléments SVG sont rasterisés en PNG avec plusieurs pixels par pixel CSS, dans la limite de taille du canevas du navigateur, tout en conservant leur taille d'affichage dans la page (notamment pour les petites icônes).
- Les canevas accessibles sont copiés comme PNG.
- Pour les images `http:` ou `https:`, le bookmarklet tente de récupérer l'image directement depuis la page avec CORS, sans envoyer de cookie à un autre site et sans transmettre l'URL de la page en référent. Si le serveur autorise cette lecture, l'image est intégrée au HTML ; sinon son URL reste dans le HTML et Word peut tenter de la récupérer au collage.
- Quand la sélection contient des images, le bookmarklet cherche les éléments `img` vivants associés avec `Selection.containsNode()`, puis les rattache au HTML exporté même si `Range.cloneContents()` les a omis. Quand la sélection de texte ne contient pas elle-même d'image, il cherche jusqu'à 12 images `img` visibles à proximité, d'abord dans le conteneur parent puis dans la racine DOM de la sélection et dans la page. Il inspecte aussi les Shadow DOM ouverts. Pour une image différée, il lit l'URL choisie par le navigateur (`currentSrc`) et les attributs courants de chargement différé (`data-src`, `data-lazy-src`, `data-original`) sur l'élément vivant, pas seulement sur le clone. Cela aide sur les pages où texte et images sont dans des éléments DOM distincts ; les images restent soumises aux mêmes limites CORS.
- Si une image source a été détectée mais qu'elle n'a pas été intégrée, le bookmarklet propose **Capturer les images de l’onglet** quand le navigateur fournit `getDisplayMedia`, même si une erreur précédente a laissé zéro balise image dans le HTML. Il demande au navigateur d’inclure l’onglet courant et de le mettre en avant dans le sélecteur (`selfBrowserSurface: "include"`, `preferCurrentTab: true`) ; il faut toujours sélectionner cet onglet manuellement. Le bookmarklet fait défiler les images, capture chacune en PNG quand elle tient entièrement dans la fenêtre, puis demande un second clic pour mettre la version avec captures dans le presse-papiers. Il faut ensuite recoller dans Word. La résolution correspond à celle de la capture d'onglet et peut être inférieure à l'image source. Les images trop grandes pour tenir dans la fenêtre ou que le navigateur ne peut pas capturer restent non intégrées. Voir les options [`selfBrowserSurface`](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia#selfbrowsersurface) et [`preferCurrentTab`](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia#prefercurrenttab), ainsi que la documentation Chromium sur les [options de partage d'écran](https://developer.chrome.com/docs/web-platform/screen-sharing-controls).
- Pour les images adaptatives, l'URL actuellement choisie par le navigateur (`currentSrc`) est utilisée. La taille HTML copiée suit la taille affichée à l'écran ; les pixels d'origine de l'image intégrée sont conservés.
- Les images en arrière-plan CSS, le contenu de cadres inaccessibles et les canevas protégés contre la lecture ne peuvent pas toujours être copiés comme images autonomes.

## Parcours vérifié avec Gemini dans Brave et Word

Sur la conversation Gemini utilisée pour la validation, les images distantes ne sont pas lisibles par le bookmarklet avec CORS (`0/23` intégrées). Le collage HTML ordinaire dans Word n'a pas transporté ces images. Le bookmarklet propose maintenant **Télécharger N image(s) Gemini** pour appeler, une image à la fois et dans l'ordre de la sélection, le menu de téléchargement natif de Gemini. Brave ouvre sa boîte d'enregistrement pour chaque fichier ; le bookmarklet ne lit pas lui-même les octets bloqués par CORS.

1. Sélectionne le texte et les images voulus, puis lance le bookmarklet.
2. Clique **Télécharger N image(s) Gemini**. Enregistre le JPEG dans la boîte Brave ; après le retour à Gemini, clique sur le bouton de l'image suivante jusqu'à la fin du lot. Enregistre tous les fichiers dans le même dossier.
3. Clique **Ajouter des images téléchargées** et sélectionne exactement les JPEG/PNG téléchargés, dans le même ordre que les images sélectionnées de haut en bas.
4. Clique **Enregistrer un RTF pour Word**, puis ouvre le fichier `.rtf` créé dans Word.

Test Gemini en direct dans Brave : une sélection d'un bloc de texte et d'une image a donné `1 img dans la sélection`, `0/1 intégrées`. Le nouveau bouton a ouvert la vue agrandie Gemini, actionné **Télécharger** depuis son menu, puis présenté la boîte d'enregistrement de Brave. Le JPEG enregistré fait 1 059 475 octets et mesure 1344 × 756 pixels. Le parcours d'intercalage RTF a également été vérifié séparément avec cinq JPEG distincts de 864 × 1152 pixels : Word affiche les cinq images nettes sur trois pages, chacune entre son paragraphe et sa légende. Le RTF doit être ouvert dans Word pour importer le lot ; un essai de copier-coller du document RTF vers un nouveau document n'a transféré qu'une image. Si Word affiche le bandeau Mode protégé, activer la modification du RTF local pour poursuivre le test ou le modifier.

Les titres restent des éléments `h1` à `h6`. Word peut ainsi leur appliquer ses styles de titre, au lieu de recevoir seulement du texte visuellement agrandi.

## Navigateurs

Le bookmarklet utilise l'URL JavaScript `javascript:`. Cette forme n'est pas propre à Chrome et est utilisée par les navigateurs de bureau courants. Le comportement du presse-papiers riche reste dépendant du navigateur et de ses permissions. La page MDN décrit les URL `javascript:` et précise que la politique de sécurité d'un site peut en bloquer l'exécution : [URL `javascript:`](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Schemes/javascript).

- **Chrome, Brave et Edge sur ordinateur** : navigateurs visés en priorité. Ils utilisent Chromium et proposent l'API presse-papiers utilisée ici dans les contextes autorisés.
- **Firefox sur ordinateur** : le format bookmarklet est utilisable et le script tente la même API presse-papiers riche, puis un repli par commande de copie. La capture d'onglet via `getDisplayMedia` dépend de l'implémentation du navigateur et n'a pas été testée dans Firefox. Le collage dans Word n'a pas été vérifié dans Firefox ; le résultat peut varier selon sa version et les règles de presse-papiers du site.
- **Safari et autres navigateurs** : non vérifiés par le projet. L'API `ClipboardItem` est largement disponible, mais MDN précise que certaines parties et les permissions varient selon le navigateur : [ClipboardItem](https://developer.mozilla.org/en-US/docs/Web/API/ClipboardItem) et [API Clipboard](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API).

La copie riche peut échouer sur une page non sécurisée, si le navigateur refuse l'accès au presse-papiers, ou si la page bloque les URL `javascript:`. Le bookmarklet affiche alors un message dans la page.

## Sécurité et politiques d'entreprise

Le blocage de l'installation des extensions et celui des bookmarklets sont deux réglages distincts. La politique Chrome [`ExtensionInstallBlocklist`](https://chromeenterprise.google/policies/extension-install-blocklist/) vise les extensions ; elle ne bloque pas, à elle seule, les bookmarklets. Chromium décrit les bookmarklets comme des favoris dont le JavaScript s'exécute dans la page courante après un clic : [FAQ de sécurité Chromium](https://github.com/chromium/chromium/blob/main/docs/security/faq.md).

Une entreprise peut toutefois bloquer explicitement les URL `javascript:` avec la politique Chrome [`URLBlocklist`](https://chromeenterprise.google/policies/url-blocklist/). La documentation des politiques Chromium précise que le motif `javascript://*` peut bloquer leur exécution depuis la barre d'adresse et les bookmarklets : [définitions des politiques Chromium](https://chromium.googlesource.com/chromium/src/+/cf2cef941d01c576380286ae1025d29593ef1853/components/policy/resources/policy_templates.json). Des règles de JavaScript, de presse-papiers ou de capture d'écran peuvent également empêcher le fonctionnement du bookmarklet ou de sa copie riche.

Sur un Chrome géré, `chrome://policy` permet de voir les politiques effectivement appliquées. Si l'entreprise bloque les bookmarklets, demander à l'équipe informatique quelle méthode est autorisée. Le bookmarklet s'exécute dans la page courante et lit son contenu pour le mettre dans le presse-papiers ; son code ne transmet pas le texte de la page à un serveur. Il peut demander au serveur d'image une copie de chaque image distante affichée (requête CORS, sans cookies tiers ni référent) ; si le serveur refuse, l'URL d'image reste dans le HTML copié et Word peut tenter de la récupérer au collage. La capture d'écran est distincte : elle n'est lancée qu'après le clic sur le bouton et l'autorisation de partage d'écran du navigateur. Les captures sont traitées localement dans un canevas puis copiées dans le presse-papiers ; elles ne sont pas envoyées par le bookmarklet à un serveur. Voir la documentation MDN sur [`getDisplayMedia()`](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia) et l'[API de capture d'écran](https://developer.mozilla.org/en-US/docs/Web/API/Screen_Capture_API).

## Code réutilisé

La fonction `clipboardImageHtml()` est partagée avec le bouton **Copier le rendu pour Word** de Miroitier. Le build l'inclut dans le bookmarklet autonome ; le fichier `.txt` ne dépend donc pas de Miroitier une fois copié dans un favori.
