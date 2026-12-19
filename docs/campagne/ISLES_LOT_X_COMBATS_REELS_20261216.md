# The Isles — lot X : les missions jouées par le vrai combat (16 décembre 2026)

Branche `claude/isles-lot-x-combats-reels-1216`, sur `codex/retour-du-chasseur-20261215` (lots R, S, T, W).
Story : ISLES-LOT-X.

Les lots R et W validaient les missions surtout par des crochets QA qui déclaraient la prise (`missionKillPrey`,
`missionKillLegendary`, `missionKillTarget`, `qaHuntKill`). Le lot X rejoue les missions **par le vrai combat** : la
recette pose le chasseur près de la cible et le tourne vers elle, puis appuie sur les vraies touches (E : lame, G :
interagir, O/X : Bio-mask). Les dégâts, la mort, l'étape de mission, la récompense, l'honneur et la prime viennent du code
du jeu (`arsenal.hits` → `damageIslesFaunaV1` / `damageIslesPeopleV1` → `stepIslesMissionV1`, `islesHuntClaimBountyV1`).

## 1. Recette

`scripts/qa-isles-lot-x-20261216.mjs` (esbuild + Chromium sans écran, même banc que les lots R et W).
Preuves : `production/qa/evidence/isles-lot-x-20261216/` (`verification.json`, 7 captures JPEG de 30 à 40 Ko) et
`campagne/` (passe de la campagne seule, jusqu'à la fin de I-SC-14).

Crochets utilisés : `place` (déplacement), `actor().facing` (orientation), `setHour`, `forceWeather`, `quietCordon`,
`profilePatch` (mise en place : honneur, missions des autres fichiers marquées faites, drapeaux des autres chaînes), `calm`
(soin quand le chasseur passe sous 35 % de santé, compté dans `heals`). Jamais `missionKill*`, `qaHuntKill` ni `missionStart`.
`forceLegendary` ne sert que si le légendaire appelé par l'étape ne se montre pas (il n'a pas servi dans la passe retenue).
Le vaisseau de la carte (`travel`) n'est plus utilisé : chaque vol l'use (lot L), et la recette l'immobilisait au bout de
quelques îles (« Le vaisseau est immobilisé »). C'est la règle du jeu, pas un défaut.

## 2. Matrice

| Mission / partie | Île | Ce qui est couvert | Résultat | Détail |
|---|---|---|---|---|
| I-IL-HP-01 L'ours de la scierie | Hollowpine | étape `prey`, objectif `blade` | **atteint** (après correctif 1) | ours brun tué à la lame, 2 objectifs tenus, honneur + 1 121 |
| I-IL-HL-01 Le grand cerf de la lande | Highland | étape `legendary`, objectif `blade` | **atteint** | Le Seize-Cors appelé par l'étape à l'aube, tué à la lame (6 coups), légendaire inscrit pris, honneur + 1 140 |
| I-IL-VD-02 Les cages du camp | Verdant | `target` humain armé, `blade`, `noMassacre` | **atteint** | braconnier armé tué à la lame, 3 objectifs tenus, honneur + 1 623 |
| I-IL-SW-01 L'abattoir | Steelwater | mission de nuit, `target` armé, `noMassacre`, `legendary` | **atteint** (après correctifs 2 et 3) | contrebandier tué, Le Molosse de l'abattoir tué ; objectif « sans être vu » perdu au combat (règle du jeu), honneur + 1 488 |
| Primes (humains armés) | Solana, Highland, Halcyon Cay, Grayhaven, Verdant, Saltmarsh, Shallows, Redmesa, Tallgrass | prime d'un Ooman armé | **atteint** (10 sur 10) | chaque prime tuée à la lame, réclamée une fois, 300 à 508 d'honneur |
| CH-10 Les têtes nommées | — | trois primes | **atteint** | par les primes réelles |
| CH-11 Le Banni des collines | Solana | prime `le-banni` | **atteint** | Le Banni tué |
| CH-12 Le cordon brisé | — | `cordonDown` | **mis en place** | drapeau posé par la recette (chaîne du cordon hors périmètre combat) |
| CH-13 Les mains de Hale | Highland, Halcyon Cay | primes du Guetteur et de Corwin Ashby | **atteint** | les deux tués |
| CH-14 Le sang de Grayhaven | Grayhaven | `vashtarJudged` + prime de l'Effaceur | **partiel** | l'Effaceur tué (après le Charognard, prime de l'île qui passe d'abord) ; le jugement de Vash'Tar posé par la recette |
| CH-15 La Longue Chasse | — | dix primes, `haleArcEnded`, `siegeDone` | **partiel** | dix primes réelles ; fin de Hale et siège posés par la recette |
| I-SC-14 Le trait de clôture | Verdant (autel) | scène finale | **atteint** | `longueChasseClose` levé par le jeu, scène ouverte, G à l'autel : `longueChasseDite` et codex « La Longue Chasse » |

Trois îles au moins : sept îles pour les missions et les primes. Aucune scène plus ancienne n'a été jouée : I-SC-01,
I-SC-13 et I-SC-02, en attente sur un profil neuf, ont été passées (touche /) pour laisser venir I-SC-14.

Code d'honneur, vérifié dans les passes : toutes les cibles et les primes tuées étaient armées (`armed: true`) ; aucun
enfant n'a été visé ; la règle « pas de trophée sur un Ooman désarmé » n'a pas été touchée.

## 3. Défauts trouvés et corrigés

1. **L'étape `prey` pouvait ne jamais finir.** La faune des îles est tirée par cellule et filtrée par les populations
   (lots H et vie) : sur Hollowpine, aucun ours brun près de 2.1 dans la plupart des passes, aucun sur les sept zones de
   l'île dans une sonde. Correctif : tant qu'une étape `prey` est en cours, si aucune bête de l'espèce n'est à moins de
   `discovery.preyCallMeters` (250 m, `islesMissionsIlesV1.json`) du chasseur arrivé près de la zone, le jeu en pose un
   adulte ordinaire près de la zone, comme l'étape `legendary` appelle son légendaire (lot W).
   `islesMissionPreyV1` (`app/game/isles/islesMissionsV1.ts`), `islesFaunaSpawnMissionPreyV1`
   (`app/game/isles/islesFaunaV1.ts`), branchement dans `IslesModeV1.tsx` (après les légendaires). Une bête qui est son
   propre groupe compte pour un adulte (`islesVieMemberV1`, `app/game/isles/islesVieFaunaV1.ts`) : sa prise n'est jamais
   une faute « jeune » ou « mère ».
2. **Le repère d'une mission de nuit ne répondait pas de jour.** Neuf missions sont `night` ; leur repère se montre de jour
   au Bio-mask (« … (G) »), mais G n'y faisait rien. G y dit maintenant « Repère : … La piste ne se suit qu'à la nuit
   tombée : revenir de nuit. » sans lancer la mission (`ISLES_MISSION_NIGHT_CUE_V1`, `stepIslesMissionV1`).
3. **Un véhicule qui passe volait le G du repère.** À l'abattoir de Steelwater, de nuit, G accrochait le chasseur au toit
   d'un camion (« Agrippé : le toit. ») au lieu de lancer I-IL-SW-01. Quand le Bio-mask est en vision, qu'aucune mission
   n'est en cours et qu'un repère est à portée (`islesMissionCueInReachV1`), G va au repère avant le véhicule.

Aucun champ de sauvegarde ajouté (`yautja.isles.profile.v1` inchangé) ; un seul réglage de données ajouté
(`discovery.preyCallMeters`).

## 4. Vérifications

- Tests : `tests/isles-lot-x-combats-reels.test.mjs` (5) ; inchangés et passants : `isles-missions-iles-v1`,
  `isles-lot-w-proies-legendaires`, `isles-missions-v1`, `isles-vie-fauna-v1`, `isles-fauna-v1`, `isles-fauna-life-v1`,
  `isles-lot-s-campagne-contrats`, `isles-fil-de-chasse-v1`.
- Navigateur : la passe complète (quatre missions, dix primes, campagne) termine sans erreur de page ; la passe
  `campagne/` va jusqu'à la fin de I-SC-14. SwiftShader : aucune mesure de performance.
- Revue artistique : aucune (captures de preuve seulement).

## 5. Ce qui reste

- Non joués au combat : CH-12 (cordon), le jugement de Vash'Tar, la fin de l'arc Hale (boss) et le siège d'Ironhook :
  leurs drapeaux sont posés par la recette. Ce sont des chaînes à part (sabotages, tribunal, boss), à rejouer dans un lot
  dédié.
- Pas couvert : un objectif `blade` perdu au plasma (seul le cas « tenu » est joué), les étapes `hold`/`listen` sur une
  mission de combat, les cibles `spare` épargnées.
- Observé, non corrigé : à I-IL-SW-01, tuer Le Molosse (légendaire demandé par la mission) fait manquer l'objectif
  « Aucun animal tué par vous » de la mission annexe de la Bible « Les cages » ouverte au même endroit. À trancher par le
  design (exclure la cible d'une mission de cet objectif, ou accepter le conflit).
- Observé une fois, non reproduit : une prime (Le Prédicateur, Verdant 9.4) sans aucun contact de lame quand la recette
  posait le chasseur 3 m au-dessus d'elle (sur une structure) ; la recette contourne maintenant la cible par un autre côté.
- À valider par le design : l'appel d'une bête de l'étape `prey` (correctif 1) est une interprétation, symétrique de
  l'appel du légendaire du lot W.
