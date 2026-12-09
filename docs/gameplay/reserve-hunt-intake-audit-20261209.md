# Réserves — audit des captures entre modes

## État de référence et décision

Audit du 9 décembre 2026, après le lot de secours du groupe et de commandes
Réserve. La lecture a été réalisée sur `59cad0934`, dont l’arbre est identique
à la base publiée `74482ac07b59309b05470c64a6704ae48e640e2b` de la PR 295.
Les sources décrites ci-dessous ont été lues ; cet audit n’est pas une recette
de capture supplémentaire ni une preuve de transfert livré.

Les modes partagent la sauvegarde `SaveGame`, mais **aucun registre commun
d’individus capturés n’assure actuellement leur transfert vers la stase
Réserve**. Le lot suivant étend l’habitat aux secteurs isométriques et latéraux.
Le raccord des captifs reste un chantier distinct : ses futurs reçus devront
conserver les événements réels, la disponibilité et l’identité des individus.

Les captifs secourus lors d’un abordage ne deviennent pas des proies. Une prise
de trophée, une mission réussie ou un type d’animal figurant dans un compteur
n’attestent pas à eux seuls la possession actuelle d’un prisonnier vivant.

## Registres réellement utilisés

| Domaine | Données persistées | Signification et limite |
| --- | --- | --- |
| Réserve gérée | `reserveHuntV1.captives` | Individus avec identité, provenance, disponibilité, recaptures et dernière sortie. Registre cible actuel. |
| Fin de jeu V213/V221 | `endgameV213.hold`, `reserve`, `huntCaptures` | Types de captifs embarqués ou relâchés, et nombre de pistes de capture utilisées. Aucun reçu individuel de capture. |
| Monde natal V229/V236 | `homeworldWildsV229.captives`, puis `endgameV213.wildReserve` | Espèces et sortie d’origine, après capture au filet et règlement rejoué. Les animaux sont affectés à la réserve de la Roche-Voilée. |
| Abordage V10–V15 | Témoins et résultats de captifs, puis compteurs au journal | Personnes libérées, escortées ou portées et embarquées, manquantes ou mortes. Aucun inventaire de proies. |
| Missions RTS V238 | Opérateur capturé puis escorté dans le scénario | Extraction locale avec renseignements ; aucune propriété persistante d’un captif de chasse. |
| Ancienne Réserve V66 | `secured` sur un adversaire `down` | Prise sécurisée après mise à zéro des PV : trophée, pas capture vivante. |

### Réserve : identité et transactions strictes

[`reserveHuntV1.ts`](../../app/game/systems/reserveHuntV1.ts) définit les états
`stasis`, `deployed`, `dead` et `escaped`. La provenance `market` impose l’offre,
le prix et l’identité `stasis:<convoi>:<définition>`. La provenance `capture`
impose une sortie Réserve, une espèce extraterrestre et l’identité
`native:<runId>:<définition>`.

Le registre accepte seize occupants disponibles ou déployés. Au retour, une
recapture restitue le même individu. `reserveHuntSuccessor` rejoue la dernière
commande et compare son résultat avant acceptation par le writer de
[`save.ts`](../../app/game/save.ts). Les rapports, identités et libellés
comprennent les deux provenances actuelles ; une troisième origine exige
leur extension cohérente.

### Fin de jeu : vraie capture, identité encore collective

[`endgameV213.ts`](../../app/game/systems/endgameV213.ts) ouvre une capture par
`capture-start` ou `hunt-capture`. Le parcours est joué par
[`earthFieldHunts.ts`](../../app/game/systems/earthFieldHunts.ts), avec
`captureMethod: "net"`. Le geste létal `finish` est refusé pour cette capture.
Seule l’issue `honored` ajoute le type à `hold`. Le geste `release` en retire
une occurrence et la déplace vers `reserve`.

`HUNT_CAPTIVES_V221` relie notamment `ice-cryostalker` à `cryostalker`.
`huntCapturesLeftV221` borne les pistes disponibles par les réussites réelles
de mission : terminer une chasse ouvre une tentative, sans créer directement
une créature vivante.

Deux prises du même type produisent cependant deux chaînes identiques dans
`hold`. Ni individu, ni numéro de capture, ni événement source ne les distingue.
Le callback `onEndgameCommandV213` de
[`GameClient.tsx`](../../app/game/GameClient.tsx) écrit le résultat du reducer.
Le writer protège notamment la conservation du déshonneur avec
`keepsEndgameConductV213`, dans
[`endgameCampaignV213.ts`](../../app/game/systems/endgameCampaignV213.ts), mais
ne rejoue pas exhaustivement chaque transition Endgame comme il le fait pour
Réserve. Le normaliseur des listes vérifie leurs types, sans attester chaque
acte de capture. Une entrée historique de `hold` ne suffit donc pas à établir
une admission individuelle dans le nouveau registre.

### Monde natal : identité perdue avant le règlement

[`homeworldOpenWorldV225.ts`](../../app/game/systems/homeworldOpenWorldV225.ts)
exige, pour les règles modernes, une cible capturable, blessée, en retraite,
proche du chasseur à pied et un filet disponible. Les Bad Bloods et les bêtes
nommées sont exclus de ce parcours de faune.

Au moment de la capture, `s.captured.push(key.split("#")[0])` retire le suffixe
qui distingue l’acteur dans son groupe.
[`homeworldWildsV229.ts`](../../app/game/systems/homeworldWildsV229.ts) conserve
ensuite `{ species, label, runId }`.
[`openTravelSettlementV229.ts`](../../app/game/systems/openTravelSettlementV229.ts)
et [`homeworldTraversalCheckpointV236.ts`](../../app/game/systems/homeworldTraversalCheckpointV236.ts)
versent les valeurs dans `endgameV213.wildReserve` lorsque la Roche-Voilée est
cédée. Sinon, les bêtes sont relâchées sur place.

Un import automatique présenterait trois problèmes : deux membres du même
groupe sont indiscernables ; l’animal est déjà considéré comme relâché dans une
réserve et peut y être perdu ; le bestiaire du monde natal ne correspond pas
aux individus du catalogue Réserve. Un Traqueur des piliers ne doit pas être
renommé Spectre d’ambre pour contourner cette différence.

Le futur raccord doit garder l’identifiant complet de l’acteur, la sortie et
l’événement de capture, puis choisir explicitement une destination au retour.
Le tableau historique `wildReserve` ne doit pas être copié en stase.

### Abordage, missions et prises anciennes

[`shipBoardingCaptivesV10.ts`](../../app/game/systems/shipBoardingCaptivesV10.ts)
définit actuellement un captif original dans la barge écorcheuse, de catégorie
`offworld-noncombatant`. Le parcours le libère puis l’escorte ou le porte au
sas. [`shipBoardingCampaignSettlementV15.ts`](../../app/game/systems/shipBoardingCampaignSettlementV15.ts)
vérifie les témoins et l’embarquement réel ;
[`shipBoardingJournalV2.ts`](../../app/game/systems/shipBoardingJournalV2.ts)
garde ensuite les nombres de personnes sauvées, manquantes et mortes. L’issue
d’abordage `captured` désigne la coque prise, pas son équipage converti en
captifs de chasse.

Dans [`clanWarRtsExtendedMissionsV238.ts`](../../app/game/systems/clanWarRtsExtendedMissionsV238.ts),
l’opérateur capturé doit réellement rejoindre l’extraction pour fournir les
renseignements de la mission. Le parcours ARGOS de
[`earthArgosEscape.ts`](../../app/game/systems/earthArgosEscape.ts) et
[`earthRealtimeV1.ts`](../../app/game/systems/earthRealtimeV1.ts) comptabilise
quant à lui des captifs libérés. Ces résultats n’établissent pas une acquisition
pour la chasse.

Enfin, [`gameReserveV66.ts`](../../app/game/systems/gameReserveV66.ts) impose
`secured` sur un adversaire `down`, à zéro PV. Le
[contrat de préparation Réserve](reserve-hunt-command-v1.md) interdit déjà
de transformer ces trophées en prisonniers vivants.

## Proposition de raccord ultérieur, limitée à une source

La première tranche possible serait une **future capture jouée de Cryostalker
sur Nivalis-K**, suivie de son admission, de son déploiement et de la recapture
du même individu. La source et la chasse planétaire existent déjà. Un atlas
Cryostalker est disponible ; le profil importé doit néanmoins rester une
définition distincte, hors marché, avec son nom et son origine. Il ne devient
pas l’individu nommé Griffe d’ardoise (`cryo-slate`). Son profil de combat doit
être explicite, car les tactiques actuelles reconnaissent ce dernier par ID.

Le contrat à construire comprend :

- Une option versionnée au début de la nouvelle capture et une identité unique
  liée au propriétaire et à un compteur ou reçu monotone.
- Un reçu conservant la source, l’espèce, l’origine et l’éventuelle mission
  ayant ouvert la piste ; les gestes déterminant l’issue sont rejoués.
- Une seule transaction pour clôturer la capture source et admettre le même
  individu en stase, sans seconde occurrence disponible dans `hold` ou `reserve`.
- Une attente explicite si la stase est pleine, sans perte de la prise ni
  crédit partiel.
- Une preuve de consommation conservée après rechargement, refus d’écriture,
  réessai, rejeu et élagage des anciens rapports.
- Aucune conversion implicite des prises historiques ou déjà relâchées.

Les points d’intégration sont un module d’admission dédié, les reducers et
contrats Endgame/Réserve, le catalogue des définitions hors marché, le profil
tactique, le writer, puis les actions de préparation et de transfert dans les
interfaces existantes. Les tests devront jouer la capture source, puis vérifier
capacité pleine, ancien format, refus du stockage, réessai, doublon et retour
du même individu. Ce travail n’est pas annoncé comme livré par l’extension
d’habitat ou par le secours du groupe.
