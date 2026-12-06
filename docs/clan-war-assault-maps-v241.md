# Assaut V241 — portes de renfort et portage des charges

## Résultat et références

La V241 poursuit le commit V240 `41812772155fceaf19361b7bde4d9d44cf45b472` et ajoute deux contrats du [catalogue original V120](../app/game/systems/clanWarVariantAtlasV120.ts) :

| Contrat | Intention V120 | Application V241 |
| --- | --- | --- |
| **CW120-A-OR-002 — Couper le renfort adverse** | Intercepter une réserve après sa sortie visible ; bloquer une seconde porte pendant une fenêtre ; conserver un passage | Observation réelle, deux commandes de fermeture, seconde entrée physique, réserves finies conservées et retour par la berge |
| **CW120-A-OR-018 — Conserver le portage** | Faire progresser deux porteurs derrière l’escorte ; ponton limité à un groupe lourd ; ramener la charge | Deux lots identifiés, deux formations U19 requises, prise/dépôt au contact, capacité exclusive du ponton, palier contrôlé sous garde et extraction réelle |

Le catalogue V120 reste un catalogue de conception `design-only`, pas une certification de ses 300 assauts. Les coordonnées, durées et la partition de la charge en deux lots sont des réglages d’exercice. L’assaut représente des **formations** avec leurs membres V6 ; deux formations U19 ne signifient pas deux personnes individuelles. Leurs effectifs, PV, PC, coûts et identités viennent des règles existantes.

Le moteur contient maintenant **huit géométries et neuf contrats** : OR001, OR002, OR004, OR005, OR006, OR010, OR018, OR019 et OR020. OR019 réutilise le terrain conservé d’une opération précédente.

## OR002 : les renforts ont un accès réel

Le rivage possède une approche basse, un guet haut et deux commandes accessibles depuis le côté allié. Le premier groupe adverse provient du plan de renforts déjà borné par la source. Il apparaît au bord adverse normal, se déplace et devient une observation seulement lorsqu’un allié vivant dispose de la visibilité requise. Une arrivée hors de vue n’est pas une observation.

L’observation débloque la commande de la porte basse. La porte haute s’ouvre à l’**échange de terrain 28** ; sa commande ne peut être actionnée avant cette ouverture. La fermeture basse demande trois échanges au contact, la seconde quatre. Les règles habituelles d’intervention s’appliquent : coût de 4 AP, immobilité, absence de camouflage, interruption par impact ou contestation, conservation du travail déjà effectué.

Les deux portes doivent être fermées **strictement avant l’échange 76**. Une fermeture effectuée exactement à l’échéance échoue. Si elles ont été condamnées à temps, le retour peut se poursuivre après l’échéance. Le reçu conserve l’allié observateur, l’adversaire vu, l’horloge de l’observation et celle de la double fermeture.

Une porte fermée bloque effectivement sa liaison et sa ligne de vue. Les réserves encore non émises passent par la seconde entrée si elle est ouverte ; si les deux entrées sont fermées, elles restent hors du terrain et ne sont ni comptées comme mortes ni émises à travers un obstacle. Les adversaires déjà entrés continuent à agir avec leurs PV et positions. Le parcours de berge permet le retour sans rouvrir les accès ennemis.

L’échéance non respectée produit un rapport unique d’échec. Les groupes survivants, les portes et l’horloge persistent pour OR019. La sortie de secours ne rejoue pas le contrat périmé ; elle conserve les interventions historiques et leur chronologie.

## OR018 : des lots finis et des opérateurs occupés

Deux lots existent dès le chargement du terrain, chacun avec son identifiant et sa position. Le détachement doit comporter deux U19 réels disposant chacun d’au moins deux membres aptes. Une escorte reste nécessaire pour contrôler le palier ; elle n’est jamais ajoutée gratuitement au terrain.

**Rejoindre la charge** calcule un trajet vers sa position actuelle, y compris si elle a été déposée à mi-chemin d’une rampe. Cet ordre ne la prend pas automatiquement. **Prendre la charge** exige un contact à moins de deux unités, une ligne de vue et 4 AP. Une formation ne peut porter qu’un lot ; un lot n’a qu’un porteur. Le dépôt est explicite, sans remboursement et sans perte de l’identité ou du contrôle déjà acquis.

Le portage ralentit le déplacement à **60 %**, suspend les tirs, refuse le feu concentré et le camouflage, et augmente le gabarit de **2 PC**. U19 utilise donc son gabarit source de 3 PC plus 2 PC de chargement. Les porteurs ne passent pas dans le détour de 2 PC. Ils peuvent rejoindre le ponton de 6 PC, qui n’admet **qu’une formation lourde ou chargée à la fois**. La réservation agit sur le mouvement continu ; les collisions entre formations restent actives. Une rampe distincte quitte le premier caisson pour éviter le face-à-face entre son porteur sortant et le groupe qui rejoint le second lot.

Chaque charge doit rejoindre le palier et y rester **deux échanges immobile et sans impact**, avec un allié libre au poste d’escorte et sans contestation ennemie au palier. Le calcul utilise les survivants **après** les échanges de combat : un garde tombé ne fournit pas un dernier échange de travail. Une interruption conserve le progrès matériel, sans avancer le contrôle à distance.

Le retour utilise les mêmes rampes et la même capacité du ponton. Un lot devient « revenu » uniquement lors de l’extraction effective de son porteur vivant au goulet, payée par la commande existante de 10 AP. Le résultat original est une victoire quand les deux lots contrôlés sont revenus et que les formations commandées ont terminé leur retour. Un retour avec un lot non contrôlé demeure un repli. Aucun lot ne devient automatiquement un stock ou une récompense de campagne.

Si une formation tombe en portant sa charge, ce lot devient perdu à la position de la chute et le mandat OR018 échoue. Les autres personnes et objets restent présents. Une charge déposée avant la perte de son ancien porteur reste récupérable sur place.

## Sauvegardes et récupération OR019

Les champs `cargoV241` et `interdictV241` prolongent l’enveloppe de terrain V238. Les anciens terrains n’en reçoivent aucun. Les lecteurs vérifient les identifiants, phases, porteurs réels, positions synchronisées, gabarits chargés, capacité du ponton, progrès, dates et reçus de retour. Les autres règles de formation, soins, fatigue et extraction restent celles du moteur commun.

Les progrès de contrôle et les lots terminés sont monotones pendant une récupération. Un lot déjà perdu ou revenu ne peut pas être remis en attente en rechargeant un site. L’ancienne observation des renforts et l’heure de fermeture des portes ne sont pas effacées. Le fichier ne constitue pas un journal de commandes signé : les contrôles de cohérence ne prouvent pas chaque geste passé d’une archive modifiée.

Un repli peut désormais laisser un **site avec charges seulement**, même si toutes les personnes sont rentrées. Le site conserve les positions exactes ; OR019 accepte alors une sortie comprenant un U19 existant. Les charges récupérées reviennent réellement avec leurs porteurs. Cette réussite du secours n’invente pas le contrôle du palier manqué dans OR018 et ne réécrit pas le précédent rapport de repli.

Les rapports consignent chaque lot : revenu, perdu, ou conservé sur un segment nommé avec son éventuel porteur. Les rapports de porte conservent l’observation et la double fermeture. Ces reçus restent dans l’exercice V115 et ne raccordent pas une nouvelle transaction au propriétaire global de campagne.

## Interface et animation

Le dock présente les deux lots, leurs phases et progrès, les commandes de trajet vers la charge, de prise et de dépôt. Les postes de fermeture affichent les mêmes refus que les reducers. Les messages du terrain décrivent la fenêtre des portes et les contraintes de contrôle du chargement.

Le Stage dessine **un objet indépendant par lot** à sa position réelle, ou à la position interpolée du porteur. Le sprite du personnage ne multiplie pas les caisses. Les portes fermées ont leur volume opaque et leur annotation propres.

U19 reçoit `carry-cargo` pendant un portage réel, animé pendant le déplacement et figé à l’arrêt. `cargo-haul` intervient uniquement sur un reçu de contrôle matériel effectivement progressé. U20 reçoit `artisan-work` sur les reçus de progression des travaux. Les animations de travail partent de l’âge du reçu ; une attente ou une interruption ne simule pas du travail accompli. Les nouveaux fichiers artistiques et leur provenance relèvent du lot art V241.

## Vérification

La [preuve structurée](qa/clan-war-assault-v241/verification.json) et le [journal de tests](qa/clan-war-assault-v241/tests.txt) distinguent les fixtures de limites et les parcours natifs.

La passe séquentielle couvre **123 tests sur 12 fichiers**, dont 13 nouveaux. Elle vérifie prise et dépôt, positions intermédiaires, portage exclusif, absence de tir chargé, garde après pertes, perte par tir adverse réel, corruption d’archives, fenêtres de porte, ancien contrat et récupération. Les tests de limites déclarent leurs placements, budgets ou PV de fixture. Une première tentative parallèle a interrompu un worker V240 sans détail d’assertion ; son [journal brut](qa/clan-war-assault-v241/tests-parallel-attempt.txt) est conservé séparément et n’est pas annoncé comme réussi.

Les [parcours natifs](qa/clan-war-assault-v241/native-routes.json) choisissent seulement la composition initiale de l’exercice dans les rôles V6 existants. Ensuite ils utilisent les commandes publiques, sans retoucher position, AP, PV, réserve, vague, ordre interne ni drapeau d’objectif. Les ennemis source restent actifs, les commandes acceptées et les reprises sont enregistrées, et les replays sont identiques.

| Parcours | Résultat observé |
| --- | --- |
| OR002 complet | Réserve observée à l’échange 19, portes fermées à 35, retour victorieux à **63 échanges / 74 commandes** |
| OR018 complet | Lots contrôlés à 74 et 92, deux lots revenus avec les mêmes personnes à **162 échanges / 180 commandes**, un seul groupe chargé à la fois sur le ponton |
| Dépôt puis repli OR018 | **19 échanges**, lot réellement déposé et charge non prise conservés, aucune formation restée dehors |
| Récupération OR019 du site avec charges seules | **40 échanges**, mêmes deux lots rapportés ; ancien rapport de repli et absence de contrôle du palier conservés |

```bash
node --test --test-concurrency=1 tests/clan-war-assault-logistics-v241.test.mjs
node scripts/qa-clan-war-assault-v241.mjs
```

Le contrôle TypeScript et la suite commune UI/rendu appartiennent à la validation générale V241. Les parcours ci-dessus ne sont pas des victoires jouées dans le navigateur, une mesure de FPS, ni un build Next de production.

## Limites de cette tranche

Les deux contrats appliquent leurs mécanismes prioritaires ; tous les détails environnementaux du catalogue ne sont pas clos. Le brouillard corrosif fictif d’OR018 et les interférences de masque d’OR002 ne reçoivent pas ici un nouveau système de dégâts ou de perception. L’habillage partagé ne représente pas encore un jeu complet de décors propres au calcaire du Cratère de Kelz et à la mangrove de Mirraz. Les 300 variantes ne sont pas toutes jouables, et une nouvelle géométrie ne vaut pas validation artistique humaine.

La méthode suit le [guide du projet](GAMEDEV_AGENT_GUIDE.md), les références épinglées [custom-engines](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/router/references/custom-engines.md) et [level-design](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/level-design/SKILL.md) : contrat du moteur existant, trajet complet avant habillage, métriques liées aux acteurs, preuves séparées de l’apparence.
