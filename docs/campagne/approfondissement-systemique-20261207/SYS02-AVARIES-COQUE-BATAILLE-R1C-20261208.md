# SYS-02 R1C — Conséquences de combat spatial, intégrité de coque, poussée limitée et appel de détresse

**8 décembre 2026 — première verticale intégrée au code de la PR #278, en brouillon.**
**Statut : PARTIEL / CI TypeScript et tests à confirmer / navigateur, art, véritable réparation et secours non qualifiés.**

Ce lot complète [SYS-02 R1](SYS02-VOYAGE-SPATIAL-CONTINUITE-R1-20261208.md) et [SYS-02 R1B](SYS02-REPLI-ROUTE-PILOTE-R1B-20261208.md). Ne remplace pas le parcours de route V159, le droit de coque V89/V161, l'embarquement V85, l'approche V87 ni l'abordage en PR #270.

## 1. Source réellement observée et contrat de continuité

Le combat de vaisseaux `clanShipSpaceBattleV1.ts` produit déjà `SpaceBattleResultV1.hullLeft` après résolution : entier 0–100 issu de `state.player.hull / C.player.hull`. Auparavant, le pont `spaceRouteIncidentBattleV1.ts` ne transmettait que l'issue de combat, les marques de déshonneur et la voie (combat ou abordage). Les dégâts disparaissaient en revenant à la carte.

Le lot R1C ajoute **uniquement dans les combats de route V159 réellement pilotés** une observation facultative de `hullLeft` :
- `SpaceRouteIncidentBattleHandoffV1` est le producteur : après un combat ou un abordage chaîné, il appelle `spaceRouteIncidentBattleReportV1(..., {observeHull:true})`.
- `resolveSpaceRouteIncidentBattleV1` continue d'inscrire la décision sourcée V6 via `actSpaceRoutesV159(kind:'choose')` et rattache **dans le même état destiné à une seule écriture** la coque observée.
- `GameClient.persistSocialProgress({spaceRoutesV159:result.state})` reste propriétaire de l'écriture durable ; un refus de sauvegarde laisse l'incident en attente, sans prétendre au résultat ni effacer le rapport réalisé en mémoire.
- Les autres modes de combat spatial restent **inchangés par défaut** : aucun nouveau `hullLeft` ajouté si le producteur n'a pas demandé l'observation. C'est nécessaire pour conserver leurs tests et politiques de sessions.
- Un voyage ancien sans preuve de l'instance acquise V161 conserve son comportement historique ; il n'obtient pas une fausse identité de coque à partir du modèle d'image.

## 2. Modèle exact de propriété et sauvegarde

La persistance est ajoutée au **registre de route déjà possédé par SaveGame.spaceRoutesV159**, avec un seul nouveau champ facultatif :
- `hullConditionsR1C: SpaceRouteHullR1C[]` (maximum 16 instances) ; **pas** de deuxième sauvegarde ni d'attribution automatique de propriété.
- Chaque entrée comporte `version:1`, `ownerCreatedAt`, `hullInstanceId` (identité réelle donnée par l'acquisition V89/V161), `shipId` (modèle catalogué), `integrityPercent` (constaté), `lastBattleTripId` et `lastBattleIncidentId` (source de la mesure), `diagnosed` et `stabilized`.
- Les anciens carnets ne contenant pas `hullConditionsR1C` restent valables et **ne sont pas modifiés tant qu'aucun résultat source n'est reçu**.
- `inspectSpaceRouteHullR1C` vérifie types, pourcentage, source de route/incidence, propriétaire, identités uniques, révisions et contradictions de stabilisation. La normalisation V159 rejette l'extension entière si invalide : pas de guérison due à une archive illisible.
- `recordSpaceRouteBattleHullR1C` ne peut jamais augmenter `integrityPercent`. Un second combat sans dégât ne répare pas une ancienne blessure ; une nouvelle blessure remet le diagnostic/stabilisation à refaire. Une mesure répétée du même combat est refusée.
- Le contact V159 et les déplacements suivants ne peuvent appliquer cette intégrité à une autre instance de même modèle. Les coques alternatives actuellement sans reçu V161 ne sont pas inventées.

**Point important :** les pourcentages et les seuils de comportement sont des paramètres d'équilibrage originaux du jeu, **pas** des caractéristiques techniques officielles des vaisseaux de Predator. La santé de la coque n'est **pas** la preuve qu'un propulseur ou une pièce particulière a été détruit.

## 3. Impact jouable sur la navigation (premier état dégradé)

| Intégrité observée | État interprété par les sécurités du navire | Effets codés |
| --- | --- | --- |
| 36–100 % | opérationnel | reprise normale du trajet, pas de diagnostic forcé ; une coque déjà abîmée conserve sa valeur |
| 16–35 % | poussée sous restriction | interdiction de continuer sans diagnostic et stabilisation provisoire ; retour limité au cran de poussée 1 au lieu de 2 |
| 1–15 % | coque critique | mêmes protections renforcées ; possibilité d'émettre une balise de détresse ; retour piloté encore possible si reconfiguration accomplie |
| 0 % | coque détruite/immobilisée | aucun segment ni nouveau départ, pas de repli motorisé ; émission de balise sans secours fictif |

**Gestes concrets de l'utilisateur :**
1. **Diagnostiquer** l'intégrité relevée au dernier combat. Une seule confirmation par avarie ; action interdite pour une coque illisible ou détruite.
2. **Redistribuer provisoirement la puissance** sur une coque mesurée à 1–35 %, après diagnostic ; rétablit un trajet prudent dans l'état **endommagé**, sans point de santé ajouté.
3. **Réorienter et rentrer par les segments V159** via le véritable retour R1B ; la commande de poussée à 2 crans est refusée en état restreint. Le rapport de retour indique la destination non atteinte.
4. **Émettre une détresse** sur la même route si l'intégrité descend à 15 % ou moins ; conserve l'instance de coque, l'index de segment et le signal dans `trip.distressR1C` **et** dans le journal permanent `spaceRoutesV159.distressLogR1C` ; l'appel ne remet pas les voyageurs au Clan Ship, n'appelle pas par magie une navette et ne termine pas le voyage. On peut continuer avec précautions si l'intégrité est supérieure à 0. Une détresse garde son origine même si le navire avance ou revient au point de départ. Le signal historique demeure `sent-unacknowledged` sans secours constaté.
5. **Après retour ou arrivée :** la même entrée de coque subsiste au dock et au prochain combat, au lieu de repartir à 100 % parce qu'une autre scène a été chargée. La nouvelle bataille instancie `createSpaceBattleStateV1(seed,{initialHullPercent})` à partir de cette valeur.

Les boutons sont affichés dans `SpaceRoutesPanelV159` : télémétrie de coque, diagnostic, redistribution et appel de détresse. C'est une interface de conduite et de sauvegarde réelle **pour ces états**, pas encore une animation de moteurs ni une console de réparation physique.

## 4. Distinctions à préserver absolument

- **Geste de stabilisation ≠ réparation** : aucune pièce consommée, aucun stock réécrit, aucune amélioration de `integrityPercent`. Une [première réparation avec kit R1D-M](SYS02-ATELIER-KITS-REPARATION-R1D-20261208.md) existe séparément au hangar/pendant un voyage avec un vrai débit de marques et un reçu de pièce utilisée ; les réparations spécialisées par module restent R1C-2.
- **Bilan de coque ≠ dégâts propres au module** : la simulation de propulsion asymétrique, d'avarie de refroidissement, d'énergie et de salles pressurisées nécessite des événements spécifiques du moteur et leurs composants.
- **Balise émise ≠ secours arrivé** : le monde ne connaît pas encore l'escadrille, la navette, la disponibilité, les places à bord et le calendrier. Une coque à 0 % demeure immobilisée ; R1E doit intégrer une véritable issue de récupération/évacuation pour éviter une impasse de campagne.
- **Prise de vaisseau au combat ≠ propriété** : pas d'ajout de coque à la flotte sans le SYS-19 (droit de prise, équipage, remorquage, réparations, dépôt).
- **Pourcentage d'intégrité ≠ coordonnées physiques** : le retour V159 utilise encore des segments et crans de jeu, pas des distances métriques ni une orbitalisation réelle.
- **Une route traversée ≠ garantie de survie** : le temps mondial, les ressources et les témoins ne sont pas encore simulés complètement ; aucun anniversaire de personnage n'est déclenché par le temps du navigateur.

## 5. Raccords réels des fichiers du code

| Fichier | Responsabilité nouvelle |
| --- | --- |
| `systems/spaceRouteHullR1C.ts` | validation, propriété, statut de coque, monotonicité des dommages et protocole de stabilisation |
| `systems/spaceRoutesV159.ts` | extension additive du carnet V159, refus des étapes dangereuses, demande de détresse et liaison à l'instance de coque |
| `systems/clanShipSpaceBattleV1.ts` | point de départ du duel selon la coque déjà endommagée, sans modifier les sessions normales |
| `ClanShipSpaceBattleV1.tsx` | amorçage de cette valeur optionnelle dans le Canvas réel |
| `SpaceRouteIncidentBattleHandoffV1.tsx` | envoi de l'observation du combat effectivement joué |
| `systems/spaceRouteIncidentBattleV1.ts` | même transaction que le choix d'incident, source du bilan exact |
| `GameClient.tsx` | lecture de la véritable instance de coque et écriture par la sauvegarde de campagne existante |
| `SpaceRoutesPanelV159.tsx` | diagnostic, restrictions de poussée, balise et HUD de coque |

## 6. Parcours de recettes et statut

**Suite ajoutée** : `tests/space-route-hull-sys02.test.mjs`, 10 scénarios de conception de test. Elle inclut : identité de coque V161, réemploi des dégâts dans le Canvas, diagnostic, stabilisation sans guérison, repli à poussée limitée, incidents sans double effet, import/export et rejet d'invalides, balise de détresse, coque détruite, SSR du HUD. La CI `.github/workflows/sys02-route-return.yml` reprend aussi les tests historiques de route et combat, exécute TypeScript et lint ciblé.

Ne pas confondre :
- fichiers/test scénarios écrits : **oui, sur la branche** ;
- tous les tests réellement exécutés et réussis : **en attente de constat CI** ;
- preuve navigateur (clavier/manette/tactile) et 60 FPS : **non** ;
- arts/cinématiques/SFX 1:1 : **non** ;
- système global de voyage SYS-02 entièrement terminé : **non**.

## 7. Suite prioritaire (R1C-2 → R1E)

1. Ajouter des collisions/modules avariés identifiés physiquement par le moteur : propulsion latérale/principale, bouclier, senseur, sas, atmosphère, cargo ; produire les animations par coque et leurs diagnostics.
2. Relier une pièce de réparation **réellement acquise** et son coût à une station/atelier accessible. Transaction unique `pièce débitée + module réparé + temps de monde`, jamais validation d'un bouton sans preuve de stock.
3. Raccorder le champ de détresse à un contact secouriste existant avec capacité de navette, itinéraire, permission et conséquence réputationnelle ; le seul appel n'est pas le sauvetage.
4. Placer l'épave dans une position permanente en secteur et permettre la récupération sans cadeau de navire ou coffre distant. Associer l'identité des passagers restés à bord et les missions ultérieures.
5. Reconciler PR #270 (abordage) et #269 (compagnons, propriétés, destin des héros) avant toute interface d'évacuation qui pourrait dupliquer des personnes.
6. Valider sur appareils et navigateurs réels, art source par source et mesures de charge ; conserver la PR en brouillon jusqu'à ces preuves.
