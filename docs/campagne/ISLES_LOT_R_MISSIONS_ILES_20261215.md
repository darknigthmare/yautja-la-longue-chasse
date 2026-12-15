# The Isles · lot R · missions scénarisées par île (15 décembre 2026)

Story : ISLES-LOT-R. Décisions : LD7 (proie signature et style de chasse), LD8 (météo et saisons), LD10 (repères
Bio-mask contextuels), GD7 (durée selon la cible), GD9 (fil rouge ARGOS, Hale, Bad Blood), GD10 (furtivité et duel
récompensés, massacre jamais).

## Contenu

`app/game/data/islesMissionsIlesV1.json` : 32 missions, de 2 à 3 par île sur les 14 îles. Ids `I-IL-<île>-0n`, distincts
de I-MP-02 à 08 et des missions du récit.

| Île | Missions | Proie signature | Lieux réels |
|---|---|---|---|
| grayhaven | GH-01 La meute du mur, GH-02 Le pillard de l’étui (après I-MP-05) | mutant | 1N.2 mur, 1N.3 site de l’incident, 1N.6 port d’Ashgrove |
| redmesa | RM-01 Le puma des canyons, RM-02 Le dépôt sous la mesa | puma | 1S.1 canyons, `redmesa-underground` (1S.6) |
| hollowpine | HP-01 L’ours de la scierie, HP-02 Le collet de Harvest Flats, HP-03 Traces dans la neige (hiver, automne) | ours brun | 2.1 pins, 2.7 Harvest Flats, 2.2 montagne et lac |
| ember | EM-01 Les tubes de lave, EM-02 Sous les cendres de Sulfur Springs | salamandre | `ember-lava-tubes` (3.1), 3.2 |
| calder | CA-01 La ligne morte, CA-02 Le puma du barrage, CA-03 Le brouillard d’Old Harbor | puma | `calder-metro-service` (4.3), 4.9 barrage, 4.2 Old Harbor |
| steelwater | SW-01 L’abattoir, SW-02 Le hangar caché (grande) | chien de garde | 5.3 usine de viande, 5.10 île du hangar |
| eastbank | EB-01 Le fauve de l’orage, EB-02 Le Bad Blood des collecteurs (grande) | fauve du zoo | 6.2 zoo, 6.9 collecteurs |
| highland | HL-01 Le grand cerf de la lande, HL-02 Le feu du phare | cerf des landes | 7.1 lande, 7.2 falaises, 7.4 phare |
| halcyon-cay | HC-01 La serre du manoir, HC-02 La jungle privée | requin | `halcyon-manor` (8.1), 8.3 jungle privée |
| verdant | VD-01 Le jaguar de la canopée (grande), VD-02 Les cages du camp, VD-03 Les fouilles d’ARGOS | jaguar | 9.8 canopée et `verdant-caves`, 9.4 camp, 9.5 fouilles |
| solana | SO-01 Le loup de la garrigue, SO-02 Les ruines antiques | loup | 11.3 garrigue, 11.4 ruines |
| saltmarsh | SM-01 Le vieux du bayou, SM-02 Les fûts de la raffinerie | alligator | 12.1 bayous, 12.3 raffinerie |
| frost-isle | FI-01 L’ours de la banquise (grande), FI-02 La station polaire | ours polaire | 13.3 glacier, 13.2 station polaire |
| tallgrass | TG-01 Le lion du point d’eau (grande), TG-02 Le safari-camp, TG-03 L’aérodrome de brousse | lion | 14.4 point d’eau, 14.3 safari-camp, 14.5 aérodrome |

Fil rouge : 19 missions rattachées (ARGOS : lot 9, capteurs, fûts, station polaire ; Hale : pièges, carnet, safari ;
Bad Blood : EB-02). Le « lot 9 » relie Redmesa, Steelwater, Saltmarsh, Highland, Halcyon Cay et Tallgrass.

Récompenses : 700 à 1 400 d’honneur pour une chasse ordinaire, 1 500 à 1 900 pour une grande cible, dans la fourchette
des missions I-MP (700 à 2 500) ; +20 % par objectif tenu (règle existante).

## Règles ajoutées (toutes optionnelles, `app/game/isles/islesMissionsV1.ts`)

- `discover` (LD10) : une mission avec repère ne démarre plus à l’arrivée sur l’île. Son repère n’apparaît qu’au
  Bio-mask en vision, à moins de `discovery.cueMeters` (140 m), et ne se montre ni sur une île fermée par le cordon
  d’ARGOS ni hors de la météo ou de la saison voulues. G au repère lit l’indice et lance la mission ; ce G n’agit pas
  sur la première étape. Les missions sans `discover` gardent leur démarrage.
- `when` (LD8) : listes `weather` et `season` ; une liste présente exige une météo ou une saison connue qui y figure.
- Étape `prey` (LD7) : `count` bêtes de `species` tuées sur l’île de la mission (une bête interdite, jeune ou mère, ne
  compte pas : elle n’entre pas dans `missionPrey`).
- Objectifs GD10 : `blade` (proie ou cible achevée à la lame ; une mort au plasma le perd) et `noMassacre` (au plus
  `max` morts hors de la cible pendant la mission). Chaque mission a un objectif de furtivité ou de lame ; chaque
  mission à cible humaine a `noMassacre`.
- `palier` (GD7) : les missions `grande` rejoignent `grandesMissions` du Fil de chasse au chargement
  (`ISLES_FIL_RULES_LIVE_V1`), sans modifier `islesFilDeChasseV1.json`.
- `signature`, `fil`, `lieu` : données descriptives, vérifiées par les tests.

## Branchement

`IslesModeV1.tsx` fusionne les deux fichiers (`islesMissionsMergeV1`), passe au moteur le masque, la météo, la saison et
les bêtes tuées, pose le repère dans la liste de rendu, affiche « Repère Bio-mask · … · N m (G) » dans la carte
« Mission » existante quand aucune mission n’est en cours. Crochets de recette : `missionCues`, `missionCuesAll`,
`missionFound`, `missionState`, `missionMask`, `missionKillPrey`, `missionKillTarget`.

## Interprétations de design

- Les cibles humaines sont toutes des adultes armés (chasseur, braconnier, contrebandier, milice, militaire, ARGOS,
  garde privé, gangster, charognard, Bad Blood) ; aucune mission ne vise un civil. TG-03 fait ouvrir une caisse où un
  jeune guépard est relâché : un jeune n’est pas une proie.
- Plusieurs cibles peuvent être épargnées (`spare`), comme Garrett Vance.
- La proie signature est prise dans la faune de l’île (`islesLivingWorldV1.json`) ; le lot C ne l’avait pas encore
  fixée sur cette branche.
- Les lieux construits n’ont pas d’identifiant individuel : la mission se place dans la zone qui les porte (ex. 13.2
  station polaire) et `lieu` nomme leur type de `islesBuiltPlacesV1.json`. Les lieux souterrains et intérieurs sont
  désignés par leur vrai id, sans case imposée.

## Vérification

Tests : `tests/isles-missions-iles-v1.test.mjs`. Recette : `production/qa/evidence/isles-lot-r-20261215/README.md`.
