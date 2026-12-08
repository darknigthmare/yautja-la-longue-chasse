# Preuves locales V12 — 8 décembre 2026

- [Rapport complet et commandes](../../../docs/ship-boarding-v12-validation-20261208.md).
- [Vérifications et empreintes source](validation.json) : 177/177 tests, TypeScript complet, lint ciblé et contrôle des différences.
- [Journal brut des tests](node-tests.log).
- [Rapport navigateur](result.json) : quatre scénarios réussis, aucune erreur de page/console/requête, 69/69 images chargées.

| Capture du vrai composant | Ce qui est observé |
| --- | --- |
| [Libération et pause](release-paused.png) | Captif libéré, retour mis en pause. |
| [Sas scellé avant la poussée](hatch-sealed-before-thrust.png) | Départ normal ; la fermeture seule ne termine pas le trajet. |
| [Portage unique](single-body-carry-interlock.png) | Acolyte porté, captif restant blessé, message de capacité visible. |
| [Sauvegarde refusée](checkpoint-refusal-visible.png) | Le refus du callback de checkpoint est affiché. |

Le rapport navigateur brut conserve les chemins absolus du dossier d'exécution. Les copies portables sont les fichiers de même nom ci-dessus. `checkoutCommit` est le commit de départ ; `sourceSha256` identifie les fichiers modifiés effectivement testés, avant création du commit contenant ces preuves.

Ces contrôles portent sur un composant réel et une fixture contrôlée près du sas, avec la géométrie générée inchangée. Ils ne constituent pas une campagne complète dans GameClient, une validation manette/tactile, une revue artistique 1:1, un build de production ou un déploiement.
