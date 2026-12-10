# Preuves locales — abordage V14

Date : 8 décembre 2026. Lot construit sur `a0041ef937386e183554707aed313d25ab581196`, avec les changements de V14 identifiés par leurs empreintes. La PR [#270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270) reste en brouillon.

## Résultats

| Contrôle | Résultat |
| --- | --- |
| Régressions Node, 19 fichiers | **260/260** tests réussis, aucun échec ou test ignoré. |
| TypeScript complet | Code **0**, journal vide. |
| ESLint | **14 fichiers distincts**, aucune erreur ni avertissement ; nouvelle passe ciblée du script navigateur après son isolation par processus. |
| Navigateur | **5/5 groupes** dans quatre scénarios, huit captures ; Chromium `158.0.8127.0`, `1440 × 1100`. |
| Console et ressources | **0** erreur JavaScript/console/requête et **0** ressource manquante ; **162** ressources servies depuis leurs blobs Git exacts. |
| Sources du parcours navigateur | **20/20** empreintes SHA-256 conformes aux fichiers livrés. |

Les commandes exactes sont dans [commands.json](commands.json). [validation.json](validation.json) conserve les résultats des contrôles et les empreintes des sources. Le [rapport navigateur brut](result.json) est copié sans transformation ; ses chemins absolus désignent le répertoire d'exécution, et les captures correspondantes sont également présentes dans ce dossier.

- [Journal des 260 tests](node-tests.log)
- [TypeScript](typecheck.log)
- [ESLint de l'ensemble modifié](eslint.log) et [dernière vérification du script navigateur](eslint-qa-final.log)
- [Rapport technique et limites](../../../docs/ship-boarding-v14-validation-20261208.md)

## Captures

| Fichier | Point contrôlé |
| --- | --- |
| [01-initial-write-refused.png](01-initial-write-refused.png) | Refus avant simulation, nouvelle tentative au-dessus du Handoff, départ bloqué. |
| [02-outbound-live-combat-saved.png](02-outbound-live-combat-saved.png) | Combat natif réellement déplacé et blessé, point de reprise confirmé. |
| [03-outbound-suspend-refused.png](03-outbound-suspend-refused.png) | Refus de suspension, pause réelle et nouvelle tentative accessible. |
| [04-outbound-reloaded.png](04-outbound-reloaded.png) | Campagne rechargée en phase combat avec les mêmes blessures et acteurs. |
| [05-native-return-after-outbound-reload.png](05-native-return-after-outbound-reload.png) | Passage confirmé de la décision au retour dans la même instance restaurée. |
| [06-stale-campaign-refused.png](06-stale-campaign-refused.png) | Une campagne modifiée extérieurement ne peut pas être écrasée par une session périmée. |
| [07-native-death-result-refused.png](07-native-death-result-refused.png) | Résultat de perte immédiat, refus affiché, sortie désactivée. |
| [08-fatal-result-survives-reload.png](08-fatal-result-survives-reload.png) | Après acceptation et rechargement, contact réglé et reprise vivante absente. |

## Périmètre exact

La fixture monte `SpaceTravelBoardingHandoffV1`, `ShipBoardingV1`, `HuntCanvas` et le HUD natif. Elle emploie les véritables `prepareShipBoardingNativeCheckpointV14`, `writeSaveWithStatus`, `loadSaveWithStatus` et `resolveSpaceTravelContactV1`. Les reducers d'acquisition et de route établissent le contact en attente ; les refus de stockage sont de véritables erreurs de `Storage.setItem` ou de véritables conflits détectés par le writer.

Les poses, projectiles de contrôle, objectifs et candidats de triade restent préparés par la fixture. La pose d'objectif attend suffisamment d'horloge réelle pour respecter la limite de progression, sans modifier cette limite. Le test de mort prépare un état où Second Wind est déjà consommé ; les tests Node déclenchent et vérifient séparément le véritable Second Wind et sa charge.

Le règlement navigateur porte sur la route, les marques et l'effacement atomique du checkpoint. La fixture ne monte pas toute la campagne GameClient, son journal complet, le recrutement, l'éligibilité des compagnons ou le règlement du roster. L'écriture externe simulée ne remplace pas un parcours simultané de deux campagnes dans deux onglets. La manette, le tactile, la navigation globale, les ascenseurs, l'art final et les performances restent à qualifier.

Le lint final a été exécuté seul après une interruption mémoire d'un essai parallèle. Le navigateur final est recréé entre scénarios indépendants après un arrêt de renderer d'un essai précédent ; les vrais rechargements conservent leur session. Ces limites de l'environnement n'ont pas conduit à retirer de ressources, affaiblir les contrôles ou forcer les clics.

Ces preuves locales n'annoncent ni CI verte, ni build de production, ni déploiement, ni fusion sur `main`.
