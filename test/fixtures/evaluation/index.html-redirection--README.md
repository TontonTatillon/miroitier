# Redirection de la racine vers NiceCode

## Utilité de ce fichier index.html

Ce fichier `index.html` est destiné à la racine web publique du FTP LWS. Il doit être placé au même niveau que le répertoire `n/`.

À l’ouverture de la racine du site, il redirige immédiatement le navigateur vers `/n/index.html`, la page d’accueil du site NiceCode. Une balise de redirection HTML et un script JavaScript assurent cette navigation ; un lien cliquable reste disponible si la redirection automatique est bloquée.

## Usage

Copier ce fichier à la racine web distante sous le nom `index.html`. Ne pas le placer dans `n/`, où il remplacerait la page d’accueil complète du site NiceCode (générée par Publii). Cette redirection est effectuée côté client par le navigateur et n’est pas une redirection HTTP configurée côté serveur.

## Fonctionnement des mécanismes de redirection

Le fichier contient deux mécanismes qui visent la même destination, `/n/index.html` :

- La balise `<meta http-equiv="refresh" content="0; url=/n/index.html">` demande au navigateur de charger cette adresse après un délai de zéro seconde. Elle fournit une redirection HTML qui fonctionne même si JavaScript est désactivé.
- Le script `window.location.replace('/n/index.html')` demande directement au navigateur de naviguer vers la page NiceCode. `replace()` remplace l’entrée actuelle dans l’historique de navigation : le bouton « Retour » ne ramène donc normalement pas vers la page de redirection.

Le navigateur rencontre d’abord la balise `meta` dans le document, puis exécute le petit script JavaScript, qui est synchrone et placé juste après. Dans le fonctionnement attendu, le script lance la navigation immédiatement et prend donc effet avant le rafraîchissement différé par `meta`. La balise `meta` est le mécanisme de repli si JavaScript est désactivé ou ne s’exécute pas. Comme les deux mécanismes sont présents et visent la même URL, un navigateur peut aussi traiter les deux demandes très rapprochées ; cela ne change pas la destination.

```mermaid
flowchart TD
    A[Le navigateur lit index.html] --> B[Il programme la redirection meta après 0 seconde]
    B --> C{JavaScript est-il actif ?}
    C -->|Oui| D["window.location.replace lance la navigation immédiatement"]
    C -->|Non| E[La redirection meta prend le relais]
    D --> F["/n/index.html"]
    E --> F
```

```mermaid
sequenceDiagram
    participant N as Navigateur
    participant M as Balise meta
    participant J as Script JavaScript
    participant S as Site NiceCode
    N->>M: Lit la consigne de redirection à 0 seconde
    N->>J: Exécute le script synchrone
    J->>N: location.replace('/n/index.html')
    N->>S: Demande /n/index.html
    Note over M,N: Si le script ne s’exécute pas, meta déclenche la navigation de repli
```

Le lien visible dans le corps du document constitue un dernier recours manuel : si aucune redirection automatique ne se produit, le visiteur peut cliquer sur « NiceCode ».
