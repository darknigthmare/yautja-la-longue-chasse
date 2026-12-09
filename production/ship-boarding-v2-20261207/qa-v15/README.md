# Preuves V15 — règlement complet de l’abordage

Rapport : [portée et vérification](../../../docs/ship-boarding-v15-validation-20261208.md).

- [Commandes exécutées](commands.json) et [index des empreintes](validation.json).
- [294 tests réussis](node-tests.log) dans 22 fichiers, dont 22 nouveaux tests V15 et 12 tests de conservation réparés.
- [Lint local des huit modules/fixtures/tests](eslint-modules.log), code 0. Le contrôle comprenant GameClient et le TypeScript complet ont rencontré la limite mémoire locale ; [tentatives mesurées](static-analysis-attempts.json) et [diagnostic de heap TypeScript](typecheck-heap-limit.log). Leur qualification complète est exécutée par le workflow d’abordage sur le commit publié, sans désactivation de règle.
- [Rapport navigateur brut](result.json), copié sans transformation : 4/4 groupes, trois scénarios, dix captures, 28 empreintes de sources. Le champ `checkoutCommit` est la base V14 encore checkoutée pendant les modifications V15 ; les empreintes identifient les sources effectivement exécutées.

## Configuration et limites

Chromium 158.0.8127.0, 1440 × 1100, **rendu logiciel explicite** (`--disable-gpu`). Les arguments et horodatages exacts sont dans le rapport. Quatre essais antérieurs du renderer normal ont été interrompus ; la passe logicielle ne qualifie pas sa stabilité et ne constitue pas un benchmark.

Le navigateur monte la vraie Handoff, le host et le Canvas. Les poses d’objectif et de corps sont contrôlées ; les délais de progression restent ceux réellement écoulés. Les callbacks exacts de GameClient sont testés séparément par la suite du propriétaire. La concurrence utilise deux vrais onglets et deux propriétaires indépendants, avec un résultat natif commun et une poursuite de route réelle. Elle vérifie un ordre explicite de conflit, sans prétendre verrouiller toutes les écritures strictement simultanées.

## Captures

| Capture | Observation |
| --- | --- |
| [Avant libération, retour réussi](diagnostic-before-native-release-success.png) | Corps natifs disposés pour la vérification des interactions. |
| [Sas fermé et trois passagers embarqués](01-native-return-passengers-embarked.png) | Deux acolytes et le captif sont à bord avant la poussée. |
| [Résultat non confirmé](02-campaign-result-write-refused.png) | Refus d’écriture et possibilité de réessayer. |
| [Confirmation du reçu récupéré](03-return-confirmed-after-read-recovery.png) | La lecture du reçu exact n’écrit pas une seconde récompense. |
| [Campagne rechargée](04-successful-campaign-after-reload.png) | Une rencontre, 80 marques, Ka’rhek convalescent, Sa’keth disponible. |
| [Avant libération, scénario de concurrence](diagnostic-before-native-release-race.png) | Second engagement contrôlé pour la preuve à deux propriétaires. |
| [Second onglet après règlement et poursuite](05-second-page-confirms-complete-return.png) | Deux écritures réelles : résultat, puis détour de ressource. |
| [Premier onglet devenu périmé](06-stale-first-page-cannot-overwrite-return.png) | Les réessais ne remplacent pas les nouveaux octets. |
| [Perte native et écriture refusée](07-native-death-campaign-write-refused.png) | Le même résultat terminal reste à confirmer. |
| [Perte confirmée après rechargement](08-fatal-campaign-result-after-reload.png) | Deux acolytes disparus, une rencontre, aucune reprise active. |
