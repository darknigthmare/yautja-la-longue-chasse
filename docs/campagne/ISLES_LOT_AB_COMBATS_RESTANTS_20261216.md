# The Isles — lot AB : combats restants (16 décembre 2026)

Story : ISLES-LOT-AB. Suite du lot X (`docs/campagne/ISLES_LOT_X_COMBATS_REELS_20261216.md`).
Recette : `scripts/qa-isles-lot-ab-20261216.mjs` (même banc que le lot X : esbuild + Chromium sans tête, SwiftShader).
Preuves : `production/qa/evidence/isles-lot-ab-20261216/` (`verification-cordon.json`, `verification-hale.json`, captures).

Règles de jeu de la recette : déplacement par `place`, orientation par `actor().facing`, vraies touches (G maintenu, E lame,
F arme). Mise en place comptée : `profilePatch` (honneur, missions des autres fichiers marquées faites sauf I-MP-08 et
I-SG-01), `setHour`, `cordonRefresh`. Soins par `calm` comptés : 3 pendant le cordon (un après chaque sabotage), 88 pendant
le combat de Hale. Jamais `missionKill*`, `qaHuntKill`, `missionStart`, `bossHit`, `grayPatch`, ni pose d'un drapeau de
chapitre.

## 1. Décision « Les cages » / L'abattoir (corrigé)

Constat du lot X : à I-IL-SW-01, tuer Le Molosse (légendaire demandé par la mission) faisait manquer l'objectif
« Aucun animal tué par vous » de la mission annexe I-AN-01 « Les cages », restée en cours (l'objectif comptait tout
animal tué par le chasseur, sur n'importe quelle île).

Décision de l'utilisateur : exclure le Molosse. Correctif, piloté par la donnée :

- `islesStoryAnnexesV2.json`, I-AN-01 : `objective.ignore: [{"type": "killed", "missionTarget": true}]`. Champ optionnel ;
  les autres annexes ne changent pas.
- `islesStoryAnnexesV2.ts` : un événement qui correspond à un motif `ignore` ne compte pas pour `lostOn`.
- `islesMissionsV1.ts` : `islesMissionWantsBeastV1` dit si une bête tuée est celle que demande l'étape en cours
  (légendaire d'une étape `legendary`, ou espèce d'une étape `prey` sur l'île de la mission).
- `islesBibleRuntimeV1.ts` / `IslesModeV1.tsx` : le kill d'animal porte `missionTarget: true` dans ce cas.

Tests : `tests/isles-lot-ab-cages-molosse.test.mjs` (6 tests).

## 2. Siège d'Ironhook → CH-09 et CH-15 (corrigé)

Constat (lecture du code) : le siège de la suite de la Bible (`islesBibleSuiteSiegeV1`) remplace I-SG-01, que le mode
retire de sa liste. Gagné, il pose `siege-ironhook-done` et `caporal-awake`. Le fil de chasse attendait I-SG-01 ou
`siegeDone`, qu'aucun code ni aucune donnée du jeu ne pose : CH-09 et CH-15 ne pouvaient pas se clore en jouant le siège.

Correctif (donnée seule) : `islesFilDeChasseV1.json` accepte `siege-ironhook-done` (CH-09 : `flagsAny` ; CH-15 : une
troisième alternative). `siegeDone` reste lu pour les sauvegardes existantes.
Tests : `tests/isles-lot-ab-siege-fil.test.mjs` (4 tests ; 2 échouent sans le correctif). Le contrôle des drapeaux de
`tests/isles-lot-s-campagne-contrats.test.mjs` lit aussi la récompense du siège.

## 3. Matrice

| Chaîne | Joué | Résultat | Pourquoi |
|---|---|---|---|
| CH-12 cordon : sabotages `south-buoys`, `dam-relay`, `polar-relay` | G maintenu au point, cordon non silencieux | **atteint** (3 sabotages enregistrés) | messages du jeu « Sabotage : … se tait » |
| CH-12 cordon : étape 5 (`cordonMin: 5`) | — | **non atteint** | l'étape 5 exige aussi I-MP-08 (Hale) ; `wall-relay` n'est ouvert qu'à l'étape 5 |
| CH-15 Hale (I-MP-08) : station, salle radio, arrivée au glacier | vrais pas de mission (G au registre) | **atteint** | Hale apparaît, combat ouvert |
| CH-15 Hale : combat | E (lame), puis F (arme) | **non atteint** | voir ci-dessous |
| CH-15 Hale : choix final, `haleArcEnded`, `cordonDown` | — | **non atteint** | dépend du combat |
| CH-14 jugement de Vash'Tar | — | **non joué** | il ne s'ouvre qu'après I-GH-08 (campagne de Grayhaven entière, chaîne à part) ; le sauter demanderait `grayPatch`, interdit |
| CH-15 siège d'Ironhook (5 étapes) | — | **non joué au navigateur** | lancé par l'annexe I-AN-30 ; cinq étapes avec vagues, vedettes, hélicoptère et boss : hors du budget de ce lot. Le défaut bloquant (drapeau) est corrigé et testé |
| `blade` perdu au plasma, cibles `spare`, étapes `hold`/`listen` | — | **non couverts** | budget du lot consommé par Hale |

### Combat de Hale (observé)

- Phase 1 : l'armure ne prend que 25 % des coups et tient le corps à 70 % (`holdHealth: 0.7`) tant que l'arme d'épaule
  (`shoulderGun`, 150 PV) tient. Avec la lame seule : 255 coups, Hale bloqué à 420 PV, l'arme d'épaule intacte.
- Dans `IslesModeV1.tsx`, un coup de lame ne vise jamais une pièce d'armure, sauf le bracelet de Mara ; seul un tir
  (`!impact.melee`) vise la pièce. Or la donnée de la pièce donne `damageTaken.blade: 1`. **Incohérence à trancher par le
  design** (la lame doit-elle pouvoir détruire l'arme d'épaule au contact ?). Non corrigé.
- Avec l'arme (F, 201 tirs à 10 m) : 30 PV ôtés à l'arme d'épaule en 4 minutes ; la plupart des tirs ne touchent pas
  (visée, charge ou énergie de l'arme : non diagnostiqué).
- Plusieurs morts du chasseur pendant le premier essai : le combat repart de zéro (règle du jeu, « A boss fight lost starts
  again »). Les PV de Hale reviennent à 600.

## 4. Vérifications

- Source : `npx eslint --max-warnings=0` sur les fichiers changés : OK. `tsc --noEmit` (filtré `isles`) : aucune erreur.
- Tests : `node --test tests/isles-lot-ab-*.test.mjs tests/isles-story-v2.test.mjs tests/isles-bible-runtime-v1.test.mjs
  tests/isles-lot-x-combats-reels.test.mjs tests/isles-fil-de-chasse-v1.test.mjs tests/isles-lot-s-campagne-contrats.test.mjs`
  et les tests des annexes : 122 tests, tous passent.
- Navigateur : deux exécutions de la recette (`--only cordon`, `--only hale`), aucune erreur de page.
- Performance : non mesurée (SwiftShader).

## 5. Points ouverts

1. Design : la lame doit-elle atteindre l'arme d'épaule de Hale (donnée `damageTaken.blade: 1` jamais utilisée) ?
2. Recette : tir de l'arme (F) presque sans touche sur Hale ; à diagnostiquer avant de rejouer la fin de Hale, puis
   CH-12 (étape 5 ou `cordonDown`) et `haleArcEnded`.
3. Le Caporal de `islesStoryV2.json` (`condition.flag: "siegeDone"`) a le même défaut de drapeau que le fil ; non changé
   (le siège de la suite gère son propre Caporal). À confirmer.
4. Jugement de Vash'Tar et siège : à jouer dans un lot dédié (campagne de Grayhaven entière ; siège en cinq étapes).
