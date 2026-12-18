# Avancement du projet

- Actualisé : 2026-12-18
- Jalon actuel : stabilisation des améliorations locales après la version publiée 1.1.0
- État global : livrable de base disponible ; améliorations récentes présentes dans l'arbre local mais non committées

## Fonctionnalités validées

- Conversion Markdown/rendu et interactions principales : suite complète connue à 62 tests unitaires et 33 tests navigateur réussis avant les modifications les plus récentes.
- Association d'images locales et édition des liens sur les images : tests navigateur et contrôle avec les vraies images effectués avant les derniers changements d'icônes et de confirmation.
- Build du HTML autonome : réussi le 18 décembre 2026 après les dernières modifications de code.

## En cours

- T-001 Vérifier les dernières modifications locales — critère : `npm test` passe sur l'état courant ; confirmation vérifiée sur annulation, fermeture, document inchangé et contenu modifié avant le délai d'autosauvegarde.

## À faire (priorité décroissante)

- Après T-001, examiner les résultats avec le propriétaire et attendre son instruction avant commit ou push.
- Confirmer la matrice de navigateurs officiellement supportés avant de l'inscrire comme exigence.

## Anomalies et risques

- T-002 Les derniers changements de confirmation et d'icône n'ont pas encore été couverts par la suite complète ; ne pas les déclarer validés par les résultats précédents.
- Les changements locaux ne sont pas disponibles sur d'autres machines tant qu'ils ne sont pas transférés par un canal autorisé.

## Références

- Point de reprise détaillé : [activeContext.md](activeContext.md)
- Exigences : [projectbrief.md](projectbrief.md) et [productContext.md](productContext.md)
