# Preuves locales de l'abordage V13

La qualification détaillée est dans [le rapport V13](../../../docs/ship-boarding-v13-validation-20261208.md). Ces preuves correspondent au code natif V13 et au correctif du menu de pause ; les preuves V12 restent dans leur dossier historique.

## Résultats

| Vérification | Résultat |
| --- | --- |
| Tests déterministes, 17 fichiers | 238 réussis, 0 échec, 0 ignoré ; 17,52 s. |
| TypeScript complet | Code de sortie 0 ; `typecheck.log` est volontairement vide. |
| ESLint, 26 fichiers | Code 0, aucune erreur ni avertissement ESLint. Les deux journaux complémentaires couvrent les derniers changements de cartes et du script QA. |
| Chromium 158.0.8127.0 | 4/4 scénarios ; aucune erreur JS/console, requête échouée ou ressource manquante. |
| Ressources et captures | 167 ressources exactes servies depuis Git, huit captures ; rendu Canvas, zéro image DOM. |

`commands.json` contient les commandes de tests, TypeScript et lint. `validation.json` contient leurs résultats, les empreintes des fichiers modifiés et celles des preuves. `result.json` est le rapport navigateur brut de la passe finale 9 ; son `checkoutCommit` est la base V12, car le bundle utilise le working tree V13 dont les empreintes sont enregistrées. Les chemins temporaires absolus du rapport identifient le lieu original de capture ; les copies publiées sont dans ce dossier.

## Captures

| Fichier | Point contrôlé |
| --- | --- |
| [native-return-paused.png](native-return-paused.png) | Pause du vrai retour, wristcomp conservé, cartes planétaires absentes. |
| [native-reactor-disarmed.png](native-reactor-disarmed.png) | Désarmement physique terminé ; le retour reste nécessaire. |
| [native-hatch-sealed.png](native-hatch-sealed.png) | Sas fermé, passager compté à bord, poussée encore nécessaire. |
| [native-carry-crew.png](native-carry-crew.png) | Un seul corps porté, acolyte en premier. |
| [native-carry-captive.png](native-carry-captive.png) | Un seul corps porté, captif en premier. |
| [native-checkpoint-refused.png](native-checkpoint-refused.png) | Refus visible dans le dialogue de pause et nouvelle tentative accessible. |
| [native-checkpoint-resumed-paused.png](native-checkpoint-resumed-paused.png) | Rechargement réel de l'archive V2, toujours en pause explicite. |
| [native-terminal-result-refused.png](native-terminal-result-refused.png) | Résultat terminal conservé et sortie bloquée tant que son écriture est refusée. |

Le script pilote de vrais boutons et touches dans les vrais composants. Il prépare des positions/objectifs et contrôle certains délais de combat pour isoler les mécanismes. Les captures ne constituent pas une preuve de traversée autonome complète, de transaction GameClient réelle en navigateur, de performance, de manette/tactile ou de validation artistique 1:1.

Une passe intermédiaire Chromium a subi `Target crashed`. Les scénarios indépendants ont ensuite été isolés dans des contextes neufs ; la passe finale réussit. Les seuils de temps mural ont été adaptés au rendu logiciel, sans changer les maintiens physiques de 2,2 et 5,5 secondes.

La CI GitHub sur le commit publié, la compilation de production et le déploiement sont des vérifications séparées. Cette PR reste en brouillon.

Une ligne vide à la fin de `shipBoardingResumeShapeV13.ts` a été retirée après les validations. `format-equivalence.json` conserve les empreintes avant/après et prouve que les bundles JavaScript et CSS de la fixture restent strictement identiques. Les 11 autres empreintes navigateur correspondent directement aux sources publiées.
