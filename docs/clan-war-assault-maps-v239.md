# Assaut V239 — rempart actif, galerie instable et secours conservé

## Portée et sources

Cette passe part de `a4c2465094c94d9a7f627a4132e1e8fd25a2a6cb` et étend le moteur de cartes et de secours V238. Elle ajoute deux géométries jouables, leurs commandes, leurs états de terrain et leurs reprises. Les géométries OR004 et OR010 conservent leurs coordonnées, leurs coûts et leurs postes ; les anciennes parties linéaires gardent leur fonctionnement.

La source des situations est [clanWarVariantAtlasV120.ts](../app/game/systems/clanWarVariantAtlasV120.ts), table `MISSION.assault` : ligne 147 pour « Briser le rempart », ligne 162 pour « Ouvrir la voie de sortie ». Les lignes du catalogue fournissent des intentions, des objectifs et une description de terrain. Elles ne fournissent pas les coordonnées, résistances, durées, cadences ni coûts supplémentaires ci-dessous : ces valeurs sont l’équilibrage explicite de l’exercice.

| Contrat V120 | Exigence source | Raccord V239 | Couverture restante |
| --- | --- | --- | --- |
| `CW120-A-OR-001` | Anneau à trois accès avec passerelle brisée ; batterie qui riposte derrière un couvert destructible ; couloir de retour | Trois accès distincts, rempart destructible qui ouvre le passage et la ligne de vue, passerelle réparable, batterie active, extraction réelle après neutralisation | Secteur de vie civile, reconnaissance préalable imposée, coupure électrique et rafales électrostatiques non simulés |
| `CW120-A-OR-006` | Pontons au-dessus d’un gouffre ; blocage militaire d’une galerie ; galerie secondaire qui s’effondre ; chemin de retour | Pontons légers, détour souterrain plus large, horloge d’effondrement annoncée, ouverture de la route durable, étayage/déblaiement utilisable avant ou après fermeture | Orage magnétique et modularité mobile des pontons non simulés ; fermeture temporaire réparable au lieu d’une défaite immédiate et irréversible |
| `CW120-A-OR-019` sur chacun de ces deux terrains | Récupération des personnes réellement restées dehors | Reprise du terrain enregistré, chantier ou destruction payés si nécessaire, rendez-vous réel, retour des mêmes formations et de leurs patients | Ce contrat ne reçoit pas une cinquième géométrie indépendante |

Le catalogue assaut compte toujours 300 variantes de conception. Le runtime possède désormais **quatre géométries et cinq contrats raccordés**, dont le contrat de secours qui reprend une géométrie existante. Il ne faut pas annoncer 300 cartes terminées ni cinq niveaux distincts.

Les guides locaux [GAMEDEV_AGENT_GUIDE.md](GAMEDEV_AGENT_GUIDE.md), le manifeste épinglé et la directive client de la version Next installée ont été lus. Les guides externes `level-design` et `custom-engines`, révision `19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`, ont finalement été accessibles par le connecteur GitHub après l’échec du lecteur web. Les métriques de déplacement, la possibilité d’atteindre les interventions et le retour effectif ont été vérifiés dans le moteur existant.

## Les deux terrains

### OR001 — Anneau du rempart et batterie active

La voie centrale est fermée par `breastwork`, un ouvrage de 18 PV. Les tirs dirigés coûtent 12 AP et utilisent les dégâts du profil réellement déployé. Leur portée, leur cadence et les défenseurs interposés sont vérifiés avant débit. Détruire l’ouvrage supprime à la fois le blocage de l’arête `breach-lane` et son écran opaque. Ce changement est utilisé par le déplacement et par les lignes de vue.

Le détour inférieur admet au maximum 3 PC par formation. La rampe supérieure et la passerelle admettent 6 PC ; la passerelle est initialement brisée. Son rétablissement demande 4 AP de coordination puis quatre échanges de travail au contact. Cette réparation est facultative pour l’objectif principal et peut servir au retour ou à une sortie de secours.

La batterie `defense-battery` possède 18 PV. Elle tire tous les trois échanges de terrain si une formation est réellement visible à portée. L’installation emploie la portée du profil U14 et une puissance d’exercice explicitement fixée à **4 dégâts avant protections**. Elle n’est pas une deuxième escouade U14 accordée gratuitement. Les couverts consommables, le camouflage, la garde et les transferts de protection participent à la résolution. Un tir produit un reçu réel ; une élimination passe par la même création de patient identifié que les autres combats.

La batterie reste soumise à la ligne de vue : elle ne tire pas à travers le rempart encore opaque. Les branches hautes et l’ouverture de la brèche changent donc réellement ses angles. Neutraliser le rempart et la batterie valide les objectifs militaires ; les formations doivent ensuite revenir à la sortie et payer leur extraction. La limite du mandat est de 180 échanges.

### OR006 — Pontons et galerie de sortie

Les pontons hauts admettent 3 PC par formation. La galerie basse admet 6 PC et offre un trajet différent. Son horloge annonce le danger à l’échange de terrain 24 et ferme le passage à l’échange 42 tant que l’étayage n’est pas terminé. L’éboulement ferme l’arête et crée un écran de visibilité. Il ne déplace, ne supprime et ne restitue personne : une formation déjà engagée reste exactement sur son segment, avec son patient si elle en porte un.

Deux interventions ont des rôles distincts :

- `military-lock`, à l’extrémité orientale, demande 4 AP puis quatre échanges au contact. Il ouvre la voie militaire durable de 12 PC et constitue l’objectif principal.
- `shore-gallery`, à l’entrée basse occidentale, demande 4 AP puis cinq échanges au contact. Il empêche l’effondrement ou dégage la galerie déjà fermée. Il est facultatif pour la victoire mais peut être nécessaire au retour d’un groupe bloqué.

Le chantier est accessible depuis l’entrée alliée. Une sortie ultérieure peut donc dégager le passage avant d’aller rejoindre un groupe enfermé. L’étayage/déblaiement est une règle de terrain ajoutée à cette interprétation V120 ; il ne prétend pas raccorder les règles complètes d’artisans et de construction de la Bible.

Les interventions suspendent le tir de leur opérateur. Un mouvement, un impact ou une contestation les interrompt. Les étapes matérielles déjà réalisées restent conservées, les AP ne sont pas remboursés. La fermeture ne donne pas une victoire ou une défaite automatique : le mandat reste soumis au bastion, à ses objectifs, au retour et à sa limite de 180 échanges. Cette exception bornée permet le secours physique annoncé.

## Intégration, identité et sauvegarde

| Contrat technique | Point d’entrée et comportement |
| --- | --- |
| Géométrie | [clanWarAssaultMapsV238.ts](../app/game/systems/clanWarAssaultMapsV238.ts) conserve les graphes canoniques, leurs gabarits et les écrans conditionnés par l’état réel des postes |
| Navigation | [clanWarAssaultNavigationV238.ts](../app/game/systems/clanWarAssaultNavigationV238.ts) recalcule les trajets avec les arêtes actuellement ouvertes et les PC du rôle source |
| Commandes et postes | [clanWarAssaultMissionsV238.ts](../app/game/systems/clanWarAssaultMissionsV238.ts) réutilise les commandes de déplacement, d’intervention et de rendez-vous ; les tirs de batterie produisent des dégâts avant règlement des pertes et du soutien |
| Horloge | `elapsedV239`, présent uniquement sur OR001/OR006, avance une fois par `stepAssaultV115`. Lors d’un secours : temps enregistré du site + nombre d’échanges du nouveau mandat |
| Registre | [clanWarAssaultRegistryV238.ts](../app/game/systems/clanWarAssaultRegistryV238.ts) conserve l’horloge avec les postes, couverts, formations et liens patient-porteur. Les nouveaux postes autorisés en secours n’évoluent que vers davantage de travail ou moins de PV |
| Interface | Briefing, Stage et Dock exposent les cartes, l’urgence, les états d’ouvrage, les voies ouvertes et les actions au contact. Les boutons de déplacement vers les postes emploient le même validateur que leur commande effective |
| Replay | [replay-clan-war-assault-v115.mjs](../scripts/replay-clan-war-assault-v115.mjs) accepte les deux nouveaux IDs sans changer les recettes historiques |

La version structurelle de la carte reste 238. Les champs V239 sont obligatoires pour les deux nouvelles géométries et absents des anciennes. Le lecteur refuse une horloge active réinitialisée, un champ requis manquant, une réparation d’ouvrage inventée à la reprise ou un état incompatible avec le site de secours. Les anciens postes OR004/OR010 restent non modifiables pendant un mandat OR019, comme avant cette passe.

Le temps du site avance pendant une sortie active, y compris un secours. Il ne s’écoule pas en arrière-plan entre deux sorties. La pause de l’interface n’appelle pas le pas de simulation ; l’avance manuelle d’un échange pendant la pause reste un vrai échange. Les échéances sont des mesures de simulation, pas une durée murale.

Les formations hors du lot de récupération et les patients qui leur sont liés gardent leur snapshot. Les modifications matérielles apportées au terrain commun restent disponibles pour une sortie suivante. Les plafonds de quatre groupes et 12 PC comprennent les équipes de secours et les formations sélectionnées déjà sur place. Les HP, personnes aptes, blessures, consommations et charges archivées continuent à provenir de V237/V238. Une évacuation ne soigne pas la blessure de campagne. Aucun revenu, annexion ou retour non constaté n’est ajouté.

Deux défauts physiques trouvés pendant les parcours ont été corrigés dans le même moteur :

- Un suiveur qui atteint sa distance d’arrêt ne remet plus son chef, déjà en train de s’éloigner, à sa position précédente. L’écrêtage ne réduit que les mouvements qui ferment effectivement l’intervalle.
- Deux branches alliées peuvent céder le passage à leur jonction. La file qui attend recule réellement sur sa propre arête, dans sa vitesse disponible, avec conservation des écarts. Le cas de deux files de deux groupes est couvert. Ce mécanisme ne traverse pas un adversaire et n’accorde aucune téléportation.

Le mouvement reste continu **sur un graphe de segments**, avec hauteur et ligne de vue physiques. Il ne devient pas un déplacement libre en deux dimensions. Un contact adverse, une formation immobile, une contention ou un gabarit trop large peuvent toujours rendre un trajet réellement impraticable ; ils ne sont pas ignorés pour fabriquer un retour.

## Présentation et actifs

Le Stage demande les états `assault-breastwork-intact` et `assault-breastwork-breached` via le résolveur commun. Leurs dimensions/pivots et leur référence d’échelle restent gérés par le manifeste artistique V239. Les relais, verrous, décombres et balises existants sont réutilisés ; les liaisons de pontons restent matérialisées dans la structure SVG du terrain. Les effets de tirs, impacts et éboulement sont déclenchés par des reçus de simulation.

Les animations de combat et de soutien existantes conservent leurs sémantiques : pas de portage sur une approche vide, pas de soin au repos, pas de nouvel effet de batterie sans cible et tir réel. L’audit des nouveaux PNG et leur fidélité artistique sont distincts des vérifications moteur présentées ici ; leur inventaire appartient à la note générale V239.

## Vérifications réalisées

Le fichier [clan-war-assault-maps-v239.test.mjs](../tests/clan-war-assault-maps-v239.test.mjs) contient **13 tests comportementaux**. Les fixtures d’états particuliers sont séparées des parcours complets. Ces derniers utilisent les commandes publiques, le déplacement natif, les dépenses normales et le lecteur réel après chaque mutation acceptée ; ils ne corrigent pas les positions ou les HP pendant le parcours.

| Parcours natif | Résultat observé |
| --- | --- |
| OR001, depuis la préparation | Victoire et retour en 61 échanges ; 77 commandes acceptées ; replay déterministe |
| OR006, depuis la préparation | Victoire et retour en 73 échanges ; 83 commandes acceptées ; replay déterministe |
| Secours OR001 après clôture forcée | Même tireur repris avec ses 7 PV historiques, brèche endommagée achevée sans réinitialisation, retour en 24 échanges ; replay déterministe |
| Secours OR006 avec patient porté et galerie effondrée | Horloge 42 conservée ; déblaiement terminé au temps de terrain 61 ; rendez-vous, portage et extraction en 57 échanges de secours ; même patient, blessure non guérie ; replay déterministe |

La régression ciblée de dix fichiers passe **99 tests, zéro échec**, en 16,284 secondes lors de l’exécution consignée. Elle couvre aussi les anciens contacts, arrivées, compétences, soins, cartes, opérations et replays. Commande exécutée :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/clan-war-assault-hud.test.mjs \
  tests/clan-war-assault-arrivals-and-contact.test.mjs \
  tests/clan-war-assault-special-v117.test.mjs \
  tests/clan-war-assault-command-v235.test.mjs \
  tests/clan-war-assault-terrain-v236.test.mjs \
  tests/clan-war-assault-care-v237.test.mjs \
  tests/clan-war-assault-maps-v238.test.mjs \
  tests/clan-war-assault-maps-v239.test.mjs \
  tests/clan-war-operations-v115.test.mjs \
  tests/clan-war-assault-replay-v115.test.mjs
```

`git diff --check` ne signale pas d’erreur. Le typage commun, le lint, la construction et l’éventuel parcours navigateur sont coordonnés séparément dans la note générale de publication. Les présents tests ne constituent pas une validation visuelle, une mesure de performance ni la preuve que tous les profils et tous les choix tactiques gagnent ces missions.

## Écarts à conserver dans le suivi

Les situations V120 restent partiellement couvertes selon le premier tableau. Les coordonnées sont des interprétations de ces descriptions sur un territoire V6 sélectionné ; la planète, le biome, la météo, la scène et l’échelle de toutes les fiches du catalogue ne sont pas reproduits à l’identique. Les mandats utilisent toujours un plan fini de renforts pour chaque sortie, pas une garnison de campagne persistante. L’exercice ne simule pas un secteur de vie peuplé pour certifier que chaque civil a été épargné.

Le registre local vérifie des identités, des limites, des relations et des états monotones. Il ne constitue pas un journal cryptographique prouvant rétroactivement tous les AP d’une archive réécrite à la main. Les limitations historiques détaillées dans [la note V238](clan-war-assault-maps-v238.md), notamment la reprise linéaire ancienne et la couverture partielle des autres contrats de Bible, ne deviennent pas résolues par l’ajout de ces deux cartes.
