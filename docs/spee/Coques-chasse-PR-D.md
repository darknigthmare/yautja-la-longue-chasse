# SPEE · PR D — Extérieurs de chasse

**Contrôle** : `/dev?lieu=dev-flagship-ships` (`app/dev/updates.ts` → `app/dev/exercise.tsx` → `FlagshipShipsExercise`, chargé à la demande). Alterner posé/vol, baie absente/fermée/ouverte, vues Trois quarts, Profil, Dessus, Dessous et Arrière. Glisser ou cibler la vue au clavier : flèches, +/−, Début. Le composant ne reçoit ni sauvegarde ni port d’expédition.

## Seconde passe · lecture des silhouettes

`app/dev/flagship-ships-exercise.tsx#inspect` : projection orthographique, nez à droite en profil et en plan. Cadrage sur les sommets visibles projetés, rampe comprise, pas sur les coins du gabarit. La scène occupe la hauteur disponible entre les commandes. Pas de recalcul pour la seule rotation des turbines.

| Coque | Construction dans `app/game/spee/` | Écart encore visible avec la planche |
|---|---|---|
| Classique | `flagshipWings.ts#blades` : deux courbes indépendantes par faux ; `flagshipShell.ts#spine` : 17 vertèbres, joues en recouvrement, baie encastrée. Deux fûts saillants. | Retour des pointes plus court et plus anguleux ; baie encore lisible de dessus. |
| Wolf | `claws` : deux paires de griffes séparées, lames arrière et ailettes hautes ; `flagshipShip.ts#cradle`, `#nozzle` : berceau à vérins et réacteur axial bleu. | Berceau moins massif, surtout de trois quarts. Au posé le bas de la tuyère dégage l’entrée. |
| Feral | `flagshipShell.ts#elytra` : ovale étroit, suture, plages d’os et dix rangées de lamelles ; `flagshipShip.ts#nacelle` : rotules cerclées sur cardans. | Nacelles au maître-couple, pas aussi en arrière que sur la planche : pivots V1 à z=0. |
| Kwei | `flagshipWings.ts#prongs` : deux sections fermées indépendantes, avec ouïes et rainures ; `backplate` : éperon ; `engines` : deux tuyères orange et deux anneaux ventraux. | Éperon court : il s’arrête au bord du vide imposé. Lueur de lèvre, pas de panaches hors gabarit. |

`flagshipPlates.ts#patch` lisse les normales **par tôle** avant le regroupement de `Panels`. `#tile` module les couleurs de sommets d’après la palette, l’usure du chant et la position de la plaque. Acier, bronze et os désaturés, rugosité de base 0,536, métal 0,43 ; `#patina` ajoute un grain local atténué à distance. Aucune image, aucune carte d’environnement. Les feux restent dans le lot non éclairé. Les gravures fines, l’éclairage de hangar et les reflets de sol de la référence ne sont pas reproduits.

Six planches Chromium (`capture_hulls`, quatre lignes × cinq vues) : cadrage sur la première passe ; volumes séparés ; épaississement des ailes et patine ; retours des faux, élytres et blindage du U ; lamelles et capots ; vérification finale après correction des courses de sas et de cardan. Comparaison visuelle effectuée, **acceptation utilisateur en attente**.

## Repères et écarts à reprendre en E

`app/game/spee/models.ts#createShip(recoveryBay, spec)` ne sélectionne jamais de fiche. Avec fiche, `flagshipShell.ts#hullFrame` passe de `flagshipHullsV1.json` inchangé à SPEE par **(x, y + hauteur/2, z)** en mètres. Aucune rotation, échelle ou recentrage longitudinal : nez vers −Z, soles des patins à y=0. Les sections bornent la silhouette, ailes et nacelles comprises, pas un volume à remplir. `flagshipShip.ts#engines` place les lèvres et pivots aux ancres dans l’ordre V1 : +Z à l’arrière, −Y sous Kwei, de +Z à −Y pour les nacelles de Feral.

Le compartiment suit **le skiff**, pas une homothétie de la fiche. `Hangar.ts#hangarFloor` et `PlanetRig.ts` imposent le pont à y=1, la charnière (0,1,4) et le pied (0,0,7). `PilotSeat.ts` garde l’assise à z=0 et ses pivots verticaux ; l’œil de référence de `PlanetRig` reste (0,2.67,0). Puits : z=2.19 (`planetFrame.ts#WELL_Z`), deux portes coulissantes sur 1.64 × 1.96 m (`RetrievalRig.ts#RescueWinch`).

| Fiche convertie, couples (y ; z) | Rampe | Sas | Siège | Œil | z de fermeture réalisé |
|---|---|---|---|---|---:|
| Classique | 0.80 ; 5 | 1.70 ; 4.90 | 1.20 ; −2.10 | 2.42 ; −2.28 | 3.915 |
| Wolf | 0.50 ; 3.60 | 0.96 ; 3.45 | 0.98 ; −1.10 | 2.14 ; −1.25 | ≈3.45, dans la tuyère |
| Feral | 0.74 ; 5 | 1.22 ; 4.90 | 0.66 ; −1.25 | 1.78 ; −1.45 | 3.915 |
| Kwei | 0.95 ; 7 | 2.12 ; 6.85 | 2.16 ; 0.50 | 3.45 ; 0.30 | 3.915 |

- `setShipFlying` : course des vantaux conservée, repli télescopique sur les poupes étroites uniquement. Wolf : rallonge rétractable de 0,40 m ; pas de rotor en travers du sas ouvert.
- Le casque debout culmine à 3,26 m. Le sas ouvert **ne retire plus le toit** au repos. À l’approche par l’allée ou au repli du siège, `PilotSeat.update` dégage le passage si `boarding-hood` existe : deux chariots latéraux sur la classique et Wolf, élytres télescopiques vers l’avant sur Feral. Kwei garde son plafond fixe. **Feral : l’œil actuel à 2,67 m reste au-dessus de l’enveloppe fermée de 2,60 m.** Reprendre le point de vue lors du branchement du cockpit, pas la fiche.
- Effets et terrain toujours calibrés sur le skiff : `Deployment.ts:370,500` et `TransitView.ts:34` utilisent ±3.35 m ; `PlanetRig.ts:57` et `planetFlight.ts:152-153` supposent quatre appuis à x=±2.17. Le critère de demi-largeur < 5 m de `tests/spee-docking.test.mjs` ne peut pas être repris tel quel pour Feral et Kwei. Aucun de ces tests ne change ici.

## Preuves

`tests/spee-flagship-ships.test.mjs#fingerprint` : SHA-256 calculés **avant modification** sur `main` `24ca69db7ef0f5746a10eb00ab4d1adc500c6d35` (blob Git de `models.ts` contrôlé : `b848827f62f641c3f93b62dec0d5f846ac2650e3`). Hiérarchie, attributs binaires et index, groupes, matériaux sans UUID aléatoire, visibilité, matrices locales et monde au posé, à 0.5 m et à 28 m. Comparaison après extraction de `Panels.ts` et seconde passe :

| Skiff sans fiche | SHA-256 de référence et résultat |
|---|---|
| Sans baie | `a60beb616019764f813a6d3c097010a7290147cd8e87417dc4afcfa136814fc4` |
| Avec baie | `fee81bacde0eb28500d5eb797f1e172e8cca324d4df4f6b4c0605c2e193b2dfc` |

Boîtes des sommets visibles hors passerelle déployée : marges inchangées, 3 cm en plan et 16 cm en hauteur (garde au sol après rétraction). Écarts maximaux mesurés : 0,012 m en plan, 0,123 m en hauteur. Contrôle supplémentaire des sommets par interpolation des couples, hors train et rampe, à 0 / 0,12 / 0,5 / 11 / 16 / 21 / 26 m : dépassements latéral, haut et bas de 0,000 m à la précision affichée. Tests de fermeture du toit avant et après l’embarquement, de coupe des triangles avec le volume de marche et le U de Kwei (même pièces cachées, |x| ≤ 1.48 avant z=−1.201). Les masques en plan normalisés diffèrent de 21,0 à 46,9 % selon la paire. Sondes supplémentaires sur les creux, les volumes et la taille du vitrage.

### Budget · triangles / appels

`tests/spee-flagship-ships.test.mjs#budget` : **≤ 2,5 × les triangles, ≤ 1,5 × les appels** du skiff à baie et pose identiques. `Total` inclut les pièces cachées ; deux passes pour le vitrage double face transparent du skiff. `Ouvert` = en l’air, sas ouvert et moteurs coupés ; `Transition` = `landingConfiguration(.5)`. Les valeurs posé/vol sans baie des quatre chasseurs ont aussi été mesurées dans `renderer.info.render` sous Chromium.

| Sans baie | Total | Posé | Vol | Ouvert | Transition |
|---|---:|---:|---:|---:|---:|
| Skiff témoin | 8880/16 | 8328/10 | 8224/13 | 7672/7 | 8880/16 |
| Classique | 18300/17 | 17820/11 | 17616/14 | 17136/8 | 18300/17 |
| Wolf | 16552/18 | 15392/13 | 15856/15 | 14696/10 | 16408/17 |
| Feral | 17816/19 | 17336/13 | 16968/16 | 16488/10 | 17816/19 |
| Kwei | 20192/17 | 19424/9 | 19344/14 | 18576/6 | 20192/17 |

| Avec baie | Total | Posé | Vol | Ouvert | Transition |
|---|---:|---:|---:|---:|---:|
| Skiff témoin | 9400/20 | 8848/14 | 8744/17 | 8192/11 | 9400/20 |
| Classique | 18708/19 | 18228/13 | 18024/16 | 17544/10 | 18708/19 |
| Wolf | 16960/20 | 15800/15 | 16264/17 | 15104/12 | 16816/19 |
| Feral | 18224/21 | 17744/15 | 17376/18 | 16896/12 | 18224/21 |
| Kwei | 20600/19 | 19832/11 | 19752/16 | 18984/8 | 20600/19 |

Pics relatifs en pose ouverte sans baie : **2,42 ×** en triangles (Kwei, 18576/7672) et **1,43 ×** en appels (Wolf et Feral, 10/7).

### Vérifications locales

- `node --test` (strip-types) : 18 tests dans `tests/spee-flagship-ships.test.mjs` et 50 dans `tests/{flagship-hulls,spee-approaches,spee-cockpit,spee-docking,spee-planet-rig,spee-winch-clearance}.test.mjs`. **68 réussis**, aucun ignoré. ESLint `--max-warnings=0` sur les 12 fichiers TS/TSX/MJS touchés : OK.
- `scripts/qa-spee-flagship-ships.mjs` : exercice seul, sélection, poses, baie, clavier, glisser, molette, fermeture en animation. 14 cadrages sans découpe, 92,6 % sur l’axe limitant (arrondi), dont contrôle en portrait 390 × 844. Un contexte rendu et libéré, 442 géométries et matériaux libérés, aucune requête ni écriture `Storage.setItem` observée.
- `tsc --noEmit` ciblé non passant dans l’extraction : déclarations `*.module.css` non chargées (dont celle de l’exercice), manifestes `public/game/` manquants, `toSorted`/`findLast` non reconnus par la bibliothèque ES du lanceur. **Non vérifiés** : parcours complet depuis le catalogue Next et intégration en expédition.
