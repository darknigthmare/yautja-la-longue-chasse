# The Isles — lot AF : Le Boucher, IA d'entraînement et preuves du lot AD (19 décembre 2026)

Story : ISLES-LOT-AF. Branche `claude/isles-lot-af-boucher-ia-1219`, posée sur le lot AD. Suite des points 6, 7 et 8 de
`ISLES_LOT_AD_MANQUANTS_20261219.md`. Aucun fichier du monde ni du level design n'est modifié.

## 1. Le Boucher de Calder (I-PNJ-28, annexe I-AN-17)

### Ce que dit la Bible

| Source | Texte |
|---|---|
| `ISLES_PRODUCTION_COMPLETE_20261121.md:247` | « tueur en série armé, recherché par la police *(proposé)* » ; apparition : « nuit, après 3 crimes signalés à la radio » |
| `ISLES_PRODUCTION_COMPLETE_20261121.md:652` | « traquer le tueur que la police ne trouve pas » |
| `ISLES_FICHES_MISSIONS_20261122.md:174` | déclencheur « 3 crimes à la radio » ; « le trouver dans son repaire, une victime vivante » ; « victime sauvée » |
| `ISLES_PROMPTS_IMAGE_20261122.md:103` | long manteau, tablier, « hatchet and pistol » |
| `islesLegendaryMindV1.json` (lot C) | « suit sa proie à distance dans la foule, frappe au hachoir, se fond dans la ville quand il est blessé » ; phases `gite`, `suit`, `hachoir`, `fond` |

La Bible ne dit rien de ce qu'il fait des corps ni de pièges : rien n'a été ajouté sur ces points.

### Ce qui manquait (limites du lot T, `ISLES_LOT_T_LEGENDAIRES_DECORS_20261215.md:50-51`)

- La condition radio ne bloquait pas : il sortait toutes les nuits. L'annexe I-AN-17, elle, s'ouvrait après une minuterie
  muette (40 s passées à Calder, une fois par session, trois sessions).
- Ses phases du lot C n'étaient jamais exécutées : il est une personne, et la conduite du lot C meut des animaux. Il se
  battait donc comme un homme des Docks (pistolet à 20 m, alerte donnée à la police). Le repli du lot T posait l'état
  `flee`, que l'IA des personnes armées n'exécute pas : il continuait de se battre.

### Ce qui est fait

**La radio.** `islesBoucherV1.ts` / `islesBoucherV1.json`. La radio de l'archipel signale au plus un crime par nuit de
jeu, à une heure tirée de la graine. Le compte est gardé au profil (`boucherCrimesV1`, champ optionnel : un ancien profil
se lit tel quel). Le Boucher n'apparaît à Calder que si le compte atteint `condition.crimesMin` de
`islesLegendaryV1.json` (3, jamais recopié). L'annexe I-AN-17 entend les mêmes signalements (`radioReports` de
`islesBibleRuntimeV1.ts`) : chaque crime compte une fois, l'annexe s'ouvre au troisième quand le chasseur est à Calder.
Les autres annexes à radio gardent leur minuterie.

| Valeur | Choix | Raison |
|---|---|---|
| un crime par nuit au plus | règle | « 3 crimes » d'un tueur en série : trois nuits (72 min de jeu, une heure = 60 s) |
| `nightShare` [0,15 ; 0,8] | part de la nuit (20 h – 6 h) où le crime est dit | ni à la tombée de la nuit, ni à l'aube |
| `max` 6 | la radio se tait ensuite | éviter un compteur sans fin |
| `takenFlags` | `legendaryBoucherTaken` | pris dans son repaire, il ne tue plus |
| nuits non vécues | pas rattrapées | la radio ne s'écoute qu'en jeu |

Les cinq lignes de radio ne disent que ce que des humains savent (disparitions, police sans suspect) ; au troisième
crime le journal ajoute « Trois crimes signalés à Calder : la nuit, le Boucher sort. »

**Sa conduite.** Les phases, leurs passages, leurs vitesses et leurs dégâts restent ceux du lot C. `islesBoucherV1.json`
dit seulement quel mode de la machine des personnes exécute chaque phase ; `islesPeopleV1.ts` reçoit ce mode par personne
(`conduct`, absent pour tout le monde sauf lui).

| Phase (lot C) | Mode | Ce qu'il fait |
|---|---|---|
| `gite` | `rest` | à son gîte ; approché à 10 m il se lève, frappé il sort le hachoir |
| `suit` | `shadow` | tant qu'il sait où est sa proie, il se tient entre 60 % et 90 % de sa portée de vue, face à elle, sans frapper ; il la suit si elle s'éloigne, recule si elle avance |
| `hachoir` | `strike` | vient au contact et frappe (portée 2,4 m, cadence 1,2 s, précision 0,7 ; modèle : la hache du bûcheron) |
| `fond` | `vanish` | rompt et court 20 s sans se battre, puis revient à `suit` |

Passages : `suit` → `hachoir` à 5 m, s'il est frappé, ou après 14 s de filature proie connue ; `hachoir` → `fond` sous
50 % de vie ; sous le seuil du lot T (25 %, plus avec la mémoire) la fuite est définitive. Dégâts au hachoir : 10 (type)
× 2 (légendaire, lot T, jusqu'ici non appliqué) × 1,3 (phase) = 26. Il ne donne jamais l'alerte (`silent`).

Deux valeurs du lot C changées pour lui dans `islesLegendaryMindV1.json` : `suit` passait à `hachoir` à 15 m, or un homme
voit à 12 m la nuit (`perception.nightRange`) : il aurait frappé dès qu'il voyait. La distance devient 5 m. `suit` gagne
aussi la sortie « frappé → hachoir », qui manquait.

Tests : `tests/isles-lot-af-boucher.test.mjs` (13).

### Limites et choix à valider

- `silent` (il n'appelle pas la police) est une déduction de « recherché par la police », pas une phrase de la Bible.
- Le pistolet de la fiche image n'est utilisé qu'au gîte, s'il voit le chasseur sans avoir été approché ; ailleurs il
  n'a que le hachoir.
- Il ne file que ce qu'il perçoit : la nuit, par brouillard ou sous camouflage, la filature se joue à quelques mètres.
- Le monde garde deux Bouchers, comme avant ce lot : le légendaire qui rôde (`leg:boucher-de-calder`) et celui du repaire
  de l'annexe (`an:I-AN-17:boucher`). Prendre l'un arrête la radio ; l'autre reste à prendre.
- Les crimes ne posent ni corps ni scène dans le monde.
- **Défaut vu au navigateur, non corrigé** : le module des escouades (`islesSquadsV1`) le prend pour un chef
  d'escouade et lance l'appel radio « Contact ! » ; l'alerte de l'île monte quand même. `silent` ne tient donc que pour
  sa propre machine à états.
- Le document du lot T (§ Limites) et celui du lot AD (§ 6) ne sont pas réécrits : ce document les remplace sur ce point.

## 2. I-IA-14 et I-IA-15

### Ce que dit la Bible (`ISLES_PRODUCTION_COMPLETE_20261121.md:343-344`, et `:696` « I-INV-11 Entraînement : contre IA »)

- I-IA-14 : « humains de Chasse inversée en IA — remplacent les joueurs absents : chercher les pièces, se regrouper, relever ».
- I-IA-15 : « Yautja de Chasse inversée en IA — mode entraînement côté humain ».

### I-IA-14 : existait sous un autre nom

| Exigence | Où | Preuve |
|---|---|---|
| remplacent les joueurs absents | `reverseLobbyStartV2` (`islesReverseHuntV2Net.ts`) : « Empty human places are played by the engine » ; `createReverseHuntV1` crée toute l'équipe | un seul humain assis, cinq dans la partie ; un joueur parti, son humain continue |
| chercher les pièces | `objective()` de `islesReverseHuntV1.ts` (« chercher … ») | les trois pièces se partagent l'équipe, puis sont trouvées |
| se regrouper | `objective()` (« garder la radio », rassemblement au mât) et `stepHumans` (« repli » vers les siens) | l'équipe au mât à l'appel ; un blessé rejoint ses équipiers |
| relever | `stepHumans` (« relever … », `rules.downed`) | un équipier à terre rejoint et relevé |

Aucun code changé. Tests : `tests/isles-lot-af-ia-entrainement.test.mjs` (4 des 9).

### I-IA-15 : manquait, fait au niveau du moteur

`islesReverseHuntTrainingV1.ts` / `islesReverseHuntTrainingV1.json`. Une fonction pure lit la partie et rend les entrées
qu'un clavier donnerait (`ReverseHuntInputV1`) : aucun dégât, aucune vitesse, aucune règle en plus. Trois niveaux :

| Niveau | Perçoit à | Réagit en | Camouflage | Plasma | Repli | Autodestruction |
|---|---|---|---|---|---|---|
| Jeune-sang | 22 m | 1,2 s | non | non | jamais | non |
| Chasseur | 40 m | 0,6 s | oui | oui | sous 30 % | non |
| Ancien | 70 m | 0,25 s | oui | oui | sous 45 % | oui |

Le code tient à tous les niveaux : il ne frappe ni ne tire quand l'humain que le moteur toucherait est rendu, désarmé ou
à terre. Six parties par niveau contre l'équipe du moteur (graines 1, 2, 3, 5, 8, 13) : Jeune-sang 0 victoire,
Chasseur 4, Ancien 5 ; aucune faute. Valeurs de départ, à régler au jeu. Tests : 5 des 9.

**Limite importante.** Le « côté humain » n'est pas jouable en local : le moteur ne reçoit aucune entrée pour un humain
(`reverseNetAssignV2` n'est appelé nulle part) et la partie en ligne des humains passe par un autre moteur
(`islesRoomModesV1.ts`). Le chasseur d'entraînement n'est donc **pas branché dans `IslesModeV1.tsx`** : il n'y a ni
bouton ni écran. Il se branche là où l'entrée du chasseur est donnée au moteur (`stepReverseTrainingV1` à la place de
`stepReverseHuntV1`) le jour où un joueur tient un humain.

## 3. Preuves au navigateur (lots AD et AF)

Recette : `scripts/qa-isles-lot-af-20261219.mjs` (fixture `tests/browser/isles-lot-af.fixture.tsx` : le chasseur porte
les deux outils de Wolf). Captures, ce qu'elles montrent et ce qu'elles ne montrent pas :
`production/qa/evidence/isles-lot-af-20261219/README.md` et `verification.json`.

Capturé : la seringue (journal et ligne de piste), le dissolvant (refus, trophée, dissolution ; la dépouille n'est pas
visible à l'image), l'étape Vieille-Griffe dans le tiroir, le Boucher dans ses trois phases. **Non capturé : le combat de
Hale** (il ne vient pas au glacier dans la recette ; cause non cherchée).

La recette a trouvé un défaut de ce lot que ni les tests ni ESLint ne voyaient : `ISLES_PEOPLE_TUNING_V1` lu dans
`IslesModeV1.tsx` sans être importé (erreur de page à la première apparition du Boucher). Corrigé.

## 4. Fichiers

- Nouveaux : `app/game/isles/islesBoucherV1.ts`, `app/game/data/islesBoucherV1.json`,
  `app/game/isles/islesReverseHuntTrainingV1.ts`, `app/game/data/islesReverseHuntTrainingV1.json`,
  `tests/isles-lot-af-boucher.test.mjs`, `tests/isles-lot-af-ia-entrainement.test.mjs`,
  `tests/browser/isles-lot-af.fixture.tsx`, `scripts/qa-isles-lot-af-20261219.mjs`.
- Modifiés : `islesPeopleV1.ts` (`conduct`), `islesBibleRuntimeV1.ts` (`radioReports`), `islesSaveV1.ts`
  (`boucherCrimesV1`), `islesLegendaryMindV1.json` (deux sorties de `suit`), `IslesModeV1.tsx`.
- `IslesModeV1.tsx`, huit ajouts courts : deux imports, une variable (`legendConduct`), le pas des crimes avant
  l'apparition du lot T, `crimes` dans la condition d'apparition, le pas de conduite après celui du lot T,
  `radioReports` dans l'appel du runtime de la Bible, trois crochets QA (`wolf`, `boucher`, `boucherCrimes`).

## 5. Vérifications

- Source : `npx eslint --max-warnings=0` sur les fichiers changés : aucun message.
- Types : `tsc` limité à `islesBoucherV1`, `islesPeopleV1`, `islesBibleRuntimeV1`, `islesSaveV1` : aucune erreur, avant
  l'ajout de l'IA d'entraînement et des derniers ajouts à `IslesModeV1.tsx`. **`IslesModeV1.tsx` et
  `islesReverseHuntTrainingV1.ts` ne sont pas vérifiés par `tsc` dans ce lot.**
- Tests : voir le rapport du lot.
- Navigateur : voir § 3. Performance : non mesurée.
