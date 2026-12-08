# V240 — RTS14, La dernière caisse du ponton

## Portée et source

Le [module de chargement V240](../app/game/systems/clanWarRtsCargoMissionsV240.ts) ajoute un mandat physique à RTS14. Les vingt-trois autres scénarios délèguent leurs commandes, leur simulation et leur reprise à V239. Les anciens moteurs ne sont pas modifiés par ce module. Le nombre de contrats RTS spécialisés passe de douze à **treize** : RTS01–09, RTS12, RTS13, RTS14 et RTS16. RTS10, RTS11, RTS15 et RTS17–24 restent génériques.

La référence est [la Bible V6 cumulée](../app/game/clanWarBibleV6Source.json), classeur **Yautja_V6_Bible_Cumulative_et_Dialogues.xlsx**, SHA-256 du classeur `87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183`. Les cellules ci-dessous décrivent les intentions ; les quantités de lots, géométries, durées et résistances V240 sont des réglages d’exercice.

| Source | Cellules | Intention appliquée |
| --- | --- | --- |
| Scénarios RTS, RTS14, ligne 19 | C19, E19, F19 | MAP07 ; évacuer une charge lourde sous la menace du quai |
| Même ligne | G19, H19 | Maximum 18 PC et réserve initiale de 60 RAV |
| Même ligne | I19–K19 | Installer le treuil, aligner le contenant, maintenir une équipe sur le chemin haut, occuper réellement les opérateurs, compter les occupants du bateau rival, décider quand interrompre le chargement |
| Même ligne | L19, M19 | Créditer seulement les lots déplacés ; préserver personnes, pertes et charges laissées au retour |
| Même ligne | N19, O19 | Transaction de campagne unique et 8 XP : restent hors de ce RTS autonome, `campaignApplied: false` |
| Cartes des escarmouches, MAP07, ligne 12 | D12–L12 | 36 × 24 cases source, quais, approche rivale, murs opaques, montée d’eau annoncée, retour physique ; les limites de hauteur et de cavité sont précisées plus bas |

Le déploiement hérité de l’adaptateur source conserve **huit personnes alliées** : trois U19, deux U20 et trois U07. Les huit rivaux sont trois U26, deux U13 et trois U07. Les trois U26 commencent réellement dans le bateau rival ; ils ne sont pas recréés lors de son arrivée. Les identifiants sont ceux du scénario V234/V239. Les valeurs des profils, PV, vitesses, portées, coûts de recrutement et PC restent celles des moteurs communs et de leurs définitions source.

## Boucle de jeu et objets finis

L’ordre d’installation assigne un U20 au kit existant. L’artisan rejoint le kit, le prend, le porte à vitesse réduite puis monte le treuil au contact. Il ne peut pas porter simultanément ce kit, des RAV et un autre kit de chantier. Sa mort fait tomber le kit à sa position réelle. Une interruption conserve le travail effectué et laisse l’objet dans le monde ; relancer l’ordre ne duplique pas le kit.

Les trois lots sont une partition d’exercice du contenant lourd source. Leurs noms, leur nombre et leur charge de deux places par lot ne prétendent pas être des quantités littérales de la Bible. Chaque lot possède un identifiant unique, une origine et une position courante. Deux U19 doivent l’aligner et poser ses sangles. Un U20 et un U19 prennent ensuite le poste du treuil. Ces personnes deviennent indisponibles pour le combat pendant leur travail.

La traction requiert le treuil installé, le lot aligné, le transport amarré au ponton, la capacité disponible et deux personnes effectivement en garde sur la voie haute. La présence est recalculée après les pertes de combat de chaque sous-pas ; un garde tué ne procure pas un dernier instant de traction. Les opérateurs attendent si la garde manque, si un rival conteste le poste ou si l’eau est haute. Le lot suit une trajectoire continue jusqu’à la coque. Une interruption garde sa position intermédiaire et n’ajoute aucune charge au manifeste.

**Cesser le chargement** libère les travaux d’installation, d’alignement et de traction. Les progrès et objets restent présents. Le même bouton peut rouvrir le chargement, mais les personnes doivent être réaffectées. Le joueur peut partir en laissant un lot freiné au quai. Ce lot ne devient jamais une récompense.

L’objectif de garde est une condition du chargement. Après les trois lots chargés, après un arrêt volontaire de la manœuvre ou après la perte de la coque, il n’exige plus de personnel et le HUD peut guider vers le retour. Une simple pause tactique ou une suspension temporaire par la marée conserve l’exigence de garde. La condition physique du treuillage est inchangée.

## Transport, capacité et pertes

La coque alliée compte ses passagers, ses charges embarquées et les réservations des ordres en approche. U19, U17 et U26 occupent deux places ; une personne portant des RAV occupe également deux places ; les autres occupent une place. Les trois U19 du déploiement initial, les cinq autres personnes et les trois lots occupent donc **17 places sur 18**. Les réservations d’embarquement et du lot en cours de treuillage empêchent un dépassement même si les actions sont simultanées.

Les transferts entre la terre et la coque durent 1,8 seconde et déplacent le même corps. Une navigation est refusée tant qu’un transfert est engagé. Les personnes embarquées ne marchent, ne combattent et ne dévoilent pas le terrain à travers la coque. Les helpers de disponibilité V240 sont nécessaires au panneau, à la sélection, à la minicarte et au dessin. Le bateau rival, son action de ciblage et ses transferts ne sont présentés que selon la ligne de vue effective.

Le bateau rival quitte son point au large à 64 secondes, pendant l’avertissement de montée d’eau, parcourt l’eau puis débarque les trois U26 du déploiement par des transferts progressifs. Les autres rivaux utilisent leurs déplacements, portées et lignes de vue. Les tirs contre les coques appliquent les profils de combat ; l’action de tir alliée consomme 0,2 RAV lorsqu’elle utilise une arme à distance, inscrite au registre des munitions.

Les pertes gardent leurs identités. Un passager encore embarqué ou engagé dans un débarquement est perdu avec la coque si elle coule avant la fin de son transfert. Un membre déjà débarqué reste vivant sur sa rive. Un membre seulement en approche d’embarquement n’est pas transformé en passager perdu. Sa disparition ne supprime pas l’ordre et la réservation de ses coéquipiers encore valides. Une coque alliée détruite permet de clore explicitement la sortie : les personnes encore vivantes au quai deviennent des personnes laissées sur place, distinctes des morts.

Au retour, les lots quittent physiquement le transport pendant trois secondes et sont déposés sur la rive. L’arrivée de la coque ne suffit pas à les créditer. La navigation attend la fin de ce déchargement. Les personnes débarquent puis rejoignent la véritable zone d’extraction. Le résultat est une victoire quand tous les survivants sont revenus avec les trois lots ; les pertes éventuelles restent au rapport. Un retour incomplet conserve son résultat de repli. Aucun compte de campagne, XP ou stock global n’est modifié par ce rapport autonome.

## Ravitaillement et réglages d’exercice

La réserve source de 60 RAV reste conservée : 40 disponibles et deux caches de 10 au départ. Le dépôt de retour et les deux caches conservent leurs identités et positions des systèmes communs. Les recrutements sont payés avec leurs PC et délais normaux, apparaissent au dépôt réel, puis nécessitent une navette pour rejoindre le ponton. Ils ne surgissent pas près du treuil. Chaque relecture vérifie la conservation des RAV disponibles, en cache, portés, abandonnés et dépensés.

| Paramètre V240 | Réglage |
| --- | --- |
| Dimensions continues | 2 592 × 1 728 ; conversion de la carte 36 × 24 |
| Contact de travail / extraction | Rayon 58 / 95 |
| Prise du kit / vitesse chargé | 2 s / 65 % de la vitesse normale |
| Montage du treuil | 5 s après acheminement |
| Alignement d’un lot | 4 s avec deux U19 |
| Traction d’un lot | 10 s avec U20 + U19 ; un seul treuillage à la fois |
| Chargement humain / débarquement | 1,8 s par transfert |
| Déchargement d’un lot au retour | 3 s ; plusieurs lots peuvent descendre ensemble |
| Garde de la voie haute | Deux personnes, rayon 105 autour de (1 230 ; 630) |
| Coque alliée | 18 places, intégrité 64 |
| Coque rivale | 6 places, intégrité 40 |
| Vitesse des coques | 94 unités du monde par seconde |
| Marée | Basse 64 s, avertissement 12 s, haute 34 s ; cycle 110 s |
| Contrôle des attaques ennemies contre la coque | Intervalle maximal du contrôle 2 s, portée et cadence individuelle toujours appliquées |
| Kit / treuil | (650 ; 920) / (795 ; 1 150) |
| Lots initiaux | (920 ; 1 130), (980 ; 1 040), (1 000 ; 1 190) |
| Coque au ponton / rive de retour | (800 ; 1 350) / (252 ; 1 330) |
| Points terrestres correspondants | (800 ; 1 230) / (252 ; 1 460) |
| Coque rivale au large / quai secondaire | (2 380 ; 1 590) / (1 884 ; 1 535) |

La terre comporte une région nord, deux pontons, une rive de retour séparée et trois volumes opaques, dont deux murs et une coque échouée. L’eau complémentaire constitue de vrais obstacles de marche. Les routes des navires utilisent leur domaine aquatique, distinct de celui des piétons.

## Sauvegarde et compatibilité

L’enveloppe V240 contient la projection mutable du mandat et le champ commun V236 pour un nouveau RTS14. Pour les autres scénarios, elle enveloppe une archive V239 avec `missionV240: null`. Les lecteurs V234 à V239 restent acceptés par délégation. Un ancien RTS14 générique reste explicitement **legacy** : il conserve ses personnes, positions, progrès et ressources d’origine et ne reçoit ni bateau ni chargement rétroactif.

La clé de travail du composant est `yautja.clan-war.rts25d.v240`. Les clés V239 à V234 et leurs archives restent consultables. Le [gestionnaire de checkpoints V238](../app/game/systems/clanWarRtsCheckpointV238.ts) conserve les protections contre le remplacement concurrent et l’archivage avant remplacement demandé. Le module V240 ne réécrit pas ces mécanismes.

Le lecteur reconstruit les définitions et la géométrie depuis la Bible et le contrat connu, puis vérifie notamment :

- Les identités et côtés, les rôles requis, les corps embarqués, les pertes et les personnes réellement sorties.
- Les bateaux à leur amarrage ou sur leur segment aquatique exact, leurs capacités, leur intégrité et leurs réservations.
- Les transferts et leurs interpolations, les ordres encore responsables des membres en transit, et l’absence de conflit avec les tâches logistiques ou de construction.
- L’unicité des lots, les relations entre statut, alignement, traction, déchargement, destination et coordonnées.
- Le porteur du kit, le treuil installé, les quantités source et le bilan de ravitaillement.
- Des bornes chronologiques minimales : prise et acheminement du kit avant le montage, somme des travaux de traction du treuil unique, déplacement du bateau avant déchargement. Une sauvegarde de temps nul avec toutes les valeurs de progrès falsifiées de manière cohérente est refusée.

Ces contrôles assurent la cohérence et rejettent des progrès physiquement impossibles. Le fichier n’est pas un journal intégral de commandes signé : les bornes chronologiques ne constituent pas une preuve de provenance de chaque action d’une archive modifiée.

## Preuves et limites

Les preuves structurées sont dans [la validation RTS14](qa/clan-war-rts14-v240-validation.json). Le [test moteur](../tests/clan-war-rts-cargo-missions-v240.test.mjs) compte **13 tests réussis**, aucun échec ni test ignoré, après la dernière correction d’objectif. Son journal est conservé dans [rts14-tests.txt](qa/clan-war-rts14-v240-tests.txt).

Le parcours complet du test neutralise explicitement les ennemis au début et place leurs corps sur un sol légal. Il vérifie les trajets, travaux, transferts, capacités, retours, objets et sauvegardes ; il ne valide pas les combats. Les autres cas couvrent des ennemis natifs actifs, des limites explicites de naufrage, les renforts payés, une marée qui interrompt le travail, le repli, les pertes pendant un transfert et les archives falsifiées.

Un [script QA distinct](../scripts/qa-clan-war-rts14-v240.mjs) rejoue ensuite le mandat depuis sa création native, sans retoucher coordonnées, PV, réserves, ordres internes ou drapeaux. Il conserve les huit ennemis actifs et émet les commandes du joueur. Son [résultat JSON](qa/clan-war-rts14-v240-native.json) contient les commandes, les étapes de sauvegarde/relecture et les hashes des sources :

| Étape du parcours natif | Temps de simulation |
| --- | ---: |
| Kit acheminé, treuil installé, garde en poste, premier lot aligné | 15,70 s |
| Premier lot chargé | 27,50 s |
| Deuxième lot chargé | 43,30 s |
| Troisième lot chargé | 59,60 s |
| Victoire après retour des huit personnes et des trois lots | 83,97 s |

Le chargement maximal observé est de **17/18 places**. Les 60 RAV restent conservés. Cette route rapide évacue avant un échange de tirs : **aucun PV modifié, aucune munition consommée**. Elle démontre une réussite physique native, pas la difficulté du scénario sous un feu soutenu ni l’équilibrage de toutes les compositions.

Une revue indépendante a également vérifié une réservation simultanée de lot et d’embarquement qui atteint exactement 18/18 sans débordement ; un naufrage allié par tirs natifs avec huit corps perdus ; un naufrage rival après débarquement partiel qui conserve le premier débarqué et perd seulement les deux occupants restants ; et un repli natif pendant un débarquement. Ses fixtures de placement et de résistance, lorsqu’elles existent, sont déclarées dans la validation JSON.

Commandes de reproduction depuis la racine du dépôt :

```bash
node --test tests/clan-war-rts-cargo-missions-v240.test.mjs
node scripts/qa-clan-war-rts14-v240.mjs
```

Le contrôle TypeScript et la suite commune UI/rendu sont consignés dans la [validation générale V240](../art-source/clan-war-v240/validation.json). Une recette de moteur ne valide pas le Canvas, les sprites décodés, les interactions navigateur ou les FPS ; ces observations restent dans la livraison générale.

## Écarts conservés

La voie haute V240 est un corridor spatial gardé **sur le même plan de marche**. Le mandat n’ajoute pas encore les étages et connexions de MAP07 ni une cavité littorale conditionnelle pour une équipe de nageurs. La marée suspend réellement la traction ; elle ne constitue pas à elle seule une couverture de toutes les routes de la carte source. Le treuil de mission ne remplace pas l’ensemble des ateliers, quais et structures constructibles de la Bible.

Le retour identifie personnes et lots dans l’exercice autonome. La transaction de campagne, les 8 XP source, la reprise intermode du même terrain et une revanche persistante après ce rapport restent à raccorder au propriétaire de campagne. La fatigue RTS, les spécialisations A/B, le contrôle héroïque du même individu et les onze autres contrats génériques restent ouverts. RTS15 n’est pas présenté comme livré dans cette étape.
