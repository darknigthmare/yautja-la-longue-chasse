# Abordage V16 — navigation physique entre les ponts

## État de la livraison

Lot du 8 décembre 2026, sur la branche `feature/ship-boarding-sabotage-escape-v2-20261207`, après la base `1b221962caa98157764ec91f8ea2d58dbb36d756`. Ce rapport porte sur la navigation des passagers et ses preuves Node. Le rapport V16 global rassemble séparément le rendu, les ressources graphiques, les essais navigateur et la qualification continue.

**12 nouveaux tests et 75 tests voisins passent**, sans échec, test ignoré ou annulé. ESLint strict réussit sur les cinq fichiers du lot. Les journaux, commandes, empreintes et le raccord exact au Canvas sont conservés dans le [dossier de preuves de navigation](../production/ship-boarding-v2-20261207/qa-v16/navigation/README.md).

Le suivi peut désormais enchaîner des échelles et des chaînes réellement présentes. Deux passerelles disjointes à la même altitude restent deux supports distincts : l'acolyte ou le captif peut descendre de la première, traverser le pont inférieur et remonter vers le chasseur. Une cloison solide peut imposer le même détour, même lorsque le départ et l'arrivée sont tous deux au sol.

## Sources et responsabilités

| Source | Rôle |
| --- | --- |
| [shipBoardingDeckNavigationV16.ts](../app/game/systems/shipBoardingDeckNavigationV16.ts) | Topologie des supports, choix de la prochaine transition et exécution bornée d'une intention native avec le solveur de plateformes. |
| [shipBoardingFollowerNavigationV12.ts](../app/game/systems/shipBoardingFollowerNavigationV12.ts) | Consommation des transitions dans le retour historique, avec ses vitesses et traces de collision. |
| [huntInsertion.ts](../app/game/systems/huntInsertion.ts) | Raccordement des acolytes natifs à l'abordage ; ordres, combat, blessures et soins restent dans leur propriétaire existant. |
| [shipBoardingCaptivesV10.ts](../app/game/systems/shipBoardingCaptivesV10.ts) | Raccordement du captif natif et conservation exacte de sa forme sérialisée. |
| [ship-boarding-deck-navigation-v16.test.mjs](../tests/ship-boarding-deck-navigation-v16.test.mjs) | Parcours avec les corps et solveurs de production, checkpoint du Canvas, reprise et embarquement natif. |

L'appel de `stepHuntCompanions` dans [HuntCanvas.tsx](../app/game/HuntCanvas.tsx) transmet également `boardingRunIdV16`, uniquement lorsque le niveau personnalisé est une coque d'abordage. Le propriétaire du rendu V16 a effectué ce raccord d'une ligne. Son texte exact est conservé dans [huntcanvas-companion-integration.txt](../production/ship-boarding-v2-20261207/qa-v16/navigation/huntcanvas-companion-integration.txt).

## Supports et chemins réellement praticables

`planBoardingDeckNavigationV16` reçoit le corps, la destination et le monde déjà généré. Il n'ajoute aucune plateforme ni aucun moyen de transport. Les supports proviennent du sol et des surfaces supérieures des plateformes de ce monde. Leur accès horizontal tient compte de la largeur du corps et d'un recouvrement positif avec la surface. Les volumes solides retirent les portions où le corps, avec sa hauteur réelle, serait encastré.

Cette distinction de taille est vérifiée avec un passage de 100 unités de hauteur : le captif de 94 unités le traverse, tandis que l'acolyte de 112 unités descend puis remonte par les échelles disponibles. Le test vérifie les positions et l'absence de pénétration des solides pendant tout le trajet.

Chaque arrêt d'échelle correspond à l'intersection entre une échelle ou une chaîne existante et un support accessible. Deux arrêts d'un même support sont reliés par une marche sur ce support. Deux arrêts d'une même échelle sont reliés seulement si le volume balayé par le corps est libre de solides. Une extrémité d'échelle suspendue sans plateforme ne crée pas un arrêt ni une liaison vers une plateforme éloignée.

Le graphe est petit sur les coques authored. Les distances et prochains arrêts sont calculés à sa construction ; les appels suivants comparent les coûts d'entrée et de sortie à partir de la position réelle. La pondération utilise la distance horizontale et `1,25 ×` la distance verticale. Elle sert au choix déterministe du chemin ; elle ne prétend pas mesurer sa durée réelle. Les égalités conservent un ordre stable, avec comparaison explicite des identifiants.

La sortie du calcul est une intention : marcher vers une abscisse sur un support, ou rejoindre une échelle précise et atteindre le plan d'un autre pont. Le trajet n'est pas enregistré dans l'acteur. Une destination déplacée pendant l'escalade est réévaluée depuis son corps courant ; le test vérifie notamment une inversion de direction au milieu d'une montée.

Le cache contient uniquement de la géométrie, indexée par les plateformes et les dimensions de l'acteur. La signature couvre dimensions du monde, sol, limites verticales, coordonnées et collisions des plateformes, ainsi que l'identité et la géométrie des échelles. Modifier une échelle ou une paroi invalide la topologie. Les dangers et les hostiles restent traités par les systèmes natifs ; une liaison géométrique ne promet pas un trajet sans dégâts.

## Déplacement et collisions

L'intention est exécutée avec [resolvePlatformMotion](../app/game/systems/platformCollision.ts), le solveur balayé existant. Les obstacles solides restent présents pendant les montées, descentes et déplacements horizontaux. Les plateformes à sens unique ne sont traversées que pendant une escalade commandée. En atteignant le plan du pont visé, la prise est relâchée et les collisions ordinaires sont rétablies pour que le corps retrouve son support.

Le temps de la transition est borné par la distance restante et la vitesse d'escalade. Le reste de l'image peut servir à quitter l'échelle. Cette séparation évite de dépasser un pont intermédiaire pendant une descente. La position reste le résultat du solveur : l'acolyte et le captif ne sont pas replacés sur une plateforme ou au sas à la fin du calcul.

| Chemin d'exécution | Marche | Montée / descente |
| --- | --- | --- |
| Acolyte natif | 205 ; 125 lorsqu'il est fortement blessé | 165 / 145 |
| Captif natif | 115 | 210 / 175, issus de `BOARDING_RETURN_CLIMB_SPEED_V7` |
| Acolyte du retour historique | 185 ; 100 lorsqu'il est fortement blessé | Vitesses V7 conservées |
| Captif du retour historique | 95 ; 65 lorsqu'il est fortement blessé | Vitesses V7 conservées |

Les ordres `follow` et `hold`, la sélection défensive des ennemis, les frappes, l'aide médicale, les dégâts et le passage à l'état blessé restent dans leurs propriétaires. Une blessure mortelle pendant l'escalade relâche la prise : le corps tombe ensuite sur un support réel. Si le graphe ne trouve aucun chemin, les comportements locaux existants restent disponibles, avec leurs collisions et leurs limites physiques. Cela permet notamment de conserver leurs sauts locaux sans transformer le graphe V16 en planificateur de sauts.

## Identité de l'abordage et sauvegarde

Les premiers essais de systèmes passaient avec un `HuntInsertionState.runId` construit sous la forme `boarding-v6:…`. Le test du vrai Canvas a exposé une différence importante : `makeGameState` utilise l'identité des rites pour `insertion.runId`, par exemple `volcano-bad-blood:2`. L'identité de l'engagement spatial appartient à `GameState.insertionRunId`.

Le raccord transmet donc cette dernière valeur dans `CompanionStepInput.boardingRunIdV16`, sous la garde d'un niveau `ship-boarding-`. Le système d'acolytes applique V16 à cette identité d'abordage. Les expéditions planétaires gardent leur suivi local, leurs vitesses et leurs règles de combat ; leurs régressions existantes sont incluses dans les 75 tests voisins.

**Aucun champ de cheminement ni changement de version n'est ajouté aux archives.** L'acolyte possède déjà son indicateur d'escalade. Le captif natif n'en possède pas : sa prise est retrouvée à partir de sa vitesse verticale effectivement commandée et de sa portée par rapport à une échelle réelle. Après le mouvement, seuls ses champs existants de position, vitesse et support sont recopiés. Un tableau d'échelles reconstruit avec les mêmes identifiants reste utilisable après reprise.

La preuve de checkpoint utilise `makeGameState`, `persistencePayloadFor`, `captureShipBoardingNativeResumeV14`, `deserializeActiveHuntCheckpoint` et `restoreCheckpoint` de production. Elle sauvegarde les deux corps pendant leur escalade, conserve l'enveloppe version 3, puis compare les états original et restauré pendant **420 images**. De nouvelles captures sont acceptées tous les 80 pas de cette poursuite. Le captif ne reçoit jamais une propriété `climbing` supplémentaire.

## Corrections trouvées pendant la qualification

| Observation | Correction ou précision de preuve |
| --- | --- |
| Les essais de systèmes n'exerçaient pas la véritable identité d'insertion utilisée par le Canvas. | Transmission de `GameState.insertionRunId` par le contexte d'appel, puis réussite de la capture et de la reprise du vrai Canvas. |
| Une région praticable coupée à un pixel de la paroi excluait le corps arrêté exactement au contact. Il restait bloqué après réouverture d'une échelle. | Les limites contre les solides reprennent la tangence exacte admise par le solveur. Un parcours physique vérifie fermeture, refus, réouverture et arrivée. |
| Le cache pouvait garder les objets d'échelle antérieurs lorsque seul leur tableau était reconstruit à valeurs identiques. Une comparaison par référence refusait alors le corps en escalade. | Raccord des arrêts à l'échelle courante par son identifiant unique. Le test remplace uniquement le tableau d'échelles et poursuit le trajet jusqu'au pont supérieur. |
| Une assertion de la fixture assimilait la tenue d'une échelle sans plateforme à une fausse arrivée. | La preuve distingue la prise sur une échelle réelle d'un atterrissage. Le passager peut tenir cette échelle, mais il n'atteint pas la plateforme éloignée et ne gagne pas de support fictif. |
| Le premier scénario complet au sas omettait la commande de poussée après fermeture. | La fixture envoie la commande native `forward`, puis vérifie `docked` et les reçus du véritable adaptateur de retrait. Aucun comportement de départ n'a été modifié. |

L'agent de revue a relu les quatre fichiers de production et le correctif du cache sans trouver d'autre problème bloquant. Il n'a pas exécuté de groupe lourd en parallèle.

## Matrice des douze nouveaux tests

| Test | Observation physique principale |
| --- | --- |
| Deux passerelles générées, deux sens | Sur la barge de graine 19, passage entre les plateformes de soute et de passerelle à `y=404`, par la chaîne, le pont `y=624` et une autre échelle. Acolyte, captif natif et retour historique ; pas de `1/60 s` et `0,1 s`. |
| Trois ponts successifs | Arrêt effectif sur le support intermédiaire à `y=414`, puis montée à `y=204`, et trajet inverse vers `y=624`. |
| Cloison solide | Montée sur la passerelle située au-dessus de la cloison, traversée, descente, puis retour dans l'autre sens. |
| Deux hauteurs de corps | Le captif passe dans le corridor de 100 unités ; l'acolyte emprunte les deux échelles du détour. |
| Échelle modifiée | Refus de la route après réduction de sa hauteur, corps arrêté par la cloison, puis reprise après restauration de la géométrie. |
| Extrémité sans support | Absence de liaison vers le pont éloigné et absence d'atterrissage fictif. |
| Checkpoint pendant l'escalade | Capture V3, décodage et restauration du vrai Canvas, puis 420 images identiques. |
| Retour natif complet au sas | Descente depuis la vraie passerelle, rappel, marche des passagers, fermeture du sas, capture V3, poussée et reçus de sauvetage. |
| Blessure en escalade | Identité et santé conservées ; prise relâchée et chute sur un support réel. |
| Destination déplacée | Inversion physique d'une montée lorsque le chasseur revient au pont inférieur. |
| Tableau d'échelles copié | Route conservée en milieu d'escalade avec les mêmes plateformes et de nouveaux objets d'échelle identiques. |
| Expédition planétaire | Marche locale à 205 puis ordre `hold` conservés sur un run ordinaire. |

Les contrôles des parcours vérifient les bornes de déplacement par pas, les limites du monde, l'absence d'intersection avec les solides et la conservation des propriétés de l'acteur. Les positions initiales et la destination du chasseur sont contrôlées dans les fixtures ; tous les déplacements des passagers sont calculés par les fonctions physiques de production.

Le test de retour natif vérifie d'abord que le sas ne peut pas se fermer pendant que l'acolyte et le captif sont encore éloignés. Après leur arrivée, la capture de l'état « sas fermé, séparation en cours » est acceptée. La poussée mène à `docked` ; `resolveBoardingWithdrawalV3` confirme ensuite le retour au sas, **deux acolytes extraits** et **un captif sauvé**. Ce test n'applique pas une nouvelle transaction de campagne : cette responsabilité reste celle des propriétaires et preuves V15.

## Commandes et résultats conservés

Les [commandes exactes](../production/ship-boarding-v2-20261207/qa-v16/navigation/commands.json) ont été exécutées séquentiellement. La constitution de ce dossier copie les résultats déjà obtenus ; elle ne constitue pas une nouvelle exécution des suites.

| Contrôle | Résultat | Journal |
| --- | --- | --- |
| Fichier V16 | 12/12 ; 3 444,718459 ms | [node-tests-v16.log](../production/ship-boarding-v2-20261207/qa-v16/navigation/node-tests-v16.log) |
| Cinq fichiers voisins | 75/75 ; 6 000,559455 ms | [node-tests-neighbors.log](../production/ship-boarding-v2-20261207/qa-v16/navigation/node-tests-neighbors.log) |
| ESLint, cinq fichiers, `--max-warnings=0` | Code 0 ; sortie vide | [eslint.log](../production/ship-boarding-v2-20261207/qa-v16/navigation/eslint.log) |
| `git diff --check` sur les fichiers du lot | Code 0 | Attestation de commande dans `commands.json` |

Les voisins sont `hunt-insertion.test.mjs`, `ship-boarding-crew-physics-v8.test.mjs`, `ship-boarding-captives-v10.test.mjs`, `ship-boarding-captives-v11.test.mjs` et `ship-boarding-captive-combat-v12.test.mjs`. Ils couvrent notamment les collisions, dangers et soins des expéditions ordinaires, le retour historique, le blocage par les hostiles et les impacts sur les captifs.

L'[index de provenance](../production/ship-boarding-v2-20261207/qa-v16/navigation/validation.json) contient les SHA-256 des cinq fichiers du lot, des tests voisins, des dépendances physiques et de sauvegarde sélectionnées, ainsi que des journaux. Les empreintes ont été relevées après les passes réussies. Les cinq fichiers du lot n'ont pas changé entre leur dernière passe pertinente et ce relevé. Le hash complet de `HuntCanvas.tsx` est une observation à la constitution du dossier : son rendu fait l'objet d'un travail V16 parallèle. Le raccord de navigation testé est conservé et empreinté séparément, sans attribuer automatiquement ces essais à une révision ultérieure de l'ensemble du Canvas.

## Limites de cette preuve

La topologie concerne les supports statiques et les échelles ou chaînes des coques actuelles. Les ascenseurs dynamiques, plateformes mobiles, horaires d'embarquement sur une plateforme et anticipation de leur mouvement ne sont pas implémentés. Une géométrie modifiée invalide le cache, mais cela ne fournit pas un planificateur temporel de transports mobiles.

Le graphe ne calcule pas de saut global et ne choisit pas les trajets selon les cycles de dangers ou la position des ennemis. Les sauts locaux, évitements, frappes et dégâts existants continuent d'agir. Une route géométrique accessible peut donc rester dangereuse ou demander une intervention du chasseur.

Le raccord d'acolytes est limité aux engagements d'abordage. Ce lot ne migre pas la navigation des chasses planétaires et ne prétend pas tester toutes leurs cartes ou toutes les graines de coque. La preuve générée utilise explicitement la barge de graine 19 ; les cas de trois ponts, de cloison et de hauteur libre utilisent de petites géométries contrôlées avec les mêmes types de corps et solveurs.

Ces résultats sont des preuves comportementales Node et d'analyse statique ciblée. Le contrôle TypeScript complet local n'a pas été lancé pour ce lot de navigation, conformément à la contrainte mémoire de la session. Ils ne constituent ni un parcours navigateur, ni une revue artistique, ni un benchmark du moteur. Ces qualifications restent distinctes dans le rapport V16 global et ses résultats CI.

## Référence de méthode

Le [guide du projet](GAMEDEV_AGENT_GUIDE.md) et la référence épinglée [game-ai](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/game-ai/SKILL.md) ont servi à séparer décision, intention et déplacement, puis à vérifier les trajectoires avec les corps de production. Les références génériques ne remplacent pas les contrats physiques, les archives et les coques authored du dépôt.
