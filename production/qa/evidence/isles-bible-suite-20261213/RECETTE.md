# Recette navigateur : suite de la Bible, mode archipel des Îles (2026-12-13, 2e passage après corrections)

- Branche : `claude/isles-bible-suite-1797164398` (worktree `/home/user/main-wt`). Rien n'est commité.
- Script : `scripts/qa-isles-bible-suite-v1.mjs`. Le service est celui de `qa-isles-bible-v1.mjs` : bundle esbuild, serveur HTTP node, `NEXT_PUBLIC_ISLES_V1_QA=1`.
- Navigateur : Chromium headless (playwright-core), WebGL via SwiftShader (rendu logiciel). Vue 1280×720, deviceScaleFactor 1 ; un contrôle de mise en page à 390×844.
- Données brutes : `report-qa.json` (étapes, comptes, temps de frame, anneaux et surface sous chacun, rectangles de la bande HUD, sha256 de chaque capture).
- Relancer : `node scripts/qa-isles-bible-suite-v1.mjs`. Pour quelques étapes seulement : `--stages load,panel,a11y,quality,trial,siege,save`.

## Verdict

**Les 7 étapes passent**, ainsi que les contrôles 8a et 8b. Aucune erreur de page ni de console sur la session.
Le premier passage avait échoué à l'étape 5 (défaut D1) et relevé R1, R2 et R4. Les quatre sont corrigés, voir plus bas.

| # | Étape | Résultat | Preuve |
|---|---|---|---|
| 1 | Suite présente au chargement, bande HUD | **OK** : 59 routes ; objectif guidé, sous-titre et radio dans le DOM | `01` |
| 2 | Panneau Bible, 5 onglets | **OK** : chaque onglet a du contenu ; G à l'étal de Mara ouvre le panneau | `02` à `06` |
| 3 | Qualité basse, moyenne, haute | **OK** : les comptes changent ; **les lampadaires apparaissent en moyenne et en haute** (R1 corrigé) | `08`, `09` |
| 4 | Accessibilité et mise en page | **OK** : en « grand », la police passe de 12 à 15 px ; flashs à 0,25. **Aucun chevauchement à 1280×720** entre la bande et les autres cadres du HUD (R2 corrigé) | `07`, `14` |
| 5 | Épreuve chronométrée | **OK** : « Les toits de Calder » se termine en 8,5 s, **médaille or**, +150 honneur ; les 8 anneaux sont 1,5 m au-dessus d'un toit (D1 corrigé) | `10`, `11` |
| 6 | Siège d'Ironhook | **OK** : `spotted` reste **false** à l'arrivée sous l'alerte du cordon (R4 corrigé). G maintenu 3 s coupe `projecteur-1` | `12` |
| 7 | Sauvegarde aller-retour | **OK** : après rechargement, `bibleSuiteV1` est identique, **médaille or comprise** (`medals: {toits-de-calder: [or]}`, record 8,5 s) | `13` |
| 8a | Aucune erreur pageerror ou console | **OK** : 0 | n/a |
| 8b | Enfants jamais ciblables | **OK, mais la vérification est vide** : 0 spawn observé pendant la session | n/a |

## Corrections

**D1 : anneaux des épreuves à une hauteur absolue.**
- `islesSuiteTrialRingsV1(trial, zoneAt, surfaceAt)` place maintenant chaque anneau à `y = surfaceAt(x, z) + h`. La surface est le toit d'un bâtiment s'il y en a un, sinon le sol ou l'eau.
- Le mode injecte sa hauteur de tuile, bâtiments compris : `heightAtV1(map, ...tileAtV1(map, x, z))`, par `input.surfaceAt` de l'hôte. Le module reste pur.
- Les décalages des anneaux des 11 épreuves de la suite ont été recalés sur le monde généré, avec `h` = 1,5 m (0,5 m pour la nage) :
  - toits : uniquement sur des toits plats ; aux Toits de Calder, le toit retenu est le plus proche de la hauteur prévue à l'origine ;
  - nage : en eau libre ;
  - autres épreuves : sur un sol dégagé.
- Aucun anneau n'est dans la géométrie ou sous la surface.
- Le temps des médailles compte la montée réelle entre les anneaux résolus. Toits de Calder : or 2:27, argent 3:23, bronze 4:36.
- Sous chaque anneau de Calder (`ringsUnder`) : les toits font 102, 111, 84, 81, 153, 117, 108 et 90 m, et chaque anneau est 1,5 m au-dessus de son toit.
- `canopee-verdant` n'est pas géré par la suite : c'est l'épreuve de `islesFreeHuntV1.json`, hors de cette correction.

**R1 : aucun lampadaire à Calder.**
- Cause : toutes les lignes de bus étaient tracées comme `road`, dont `lampEvery` vaut 0 dans `islesBibleWorldInfraV1.json`.
- Correction : un tronçon routier entre deux zones urbaines (gabarit `city`, `town` ou `suburb`) est tracé en `street`, qui a un lampadaire tous les 28 m. Le monde compte maintenant 832 lampadaires (contre 0 avant).
- Un lampadaire qui tombe sur un toit, un mur ou dans l'eau est déplacé vers le sol libre le plus proche, à 6 m au plus (`lampSnapMeters`). S'il n'en trouve pas, il n'est pas dessiné.
- Listes de dessin à Calder 4.1, 22 h :

| Qualité | lampadaires | lumières | cheminées |
|---|---|---|---|
| basse | 0 | 0 | 3 |
| moyenne | 8 | 9 | 3 |
| haute | 45 | 14 | 3 |

Ces nombres sont comptés avant les plafonds de l'UI (0 / 24 / 80) et avant le filtre de sol.

**R2 : la bande HUD chevauchait d'autres cadres.**
- La radio, le chrono, le boss, l'objectif et le sous-titre forment maintenant une seule colonne (z-index 3), en haut au centre. Elle se place entre le panneau d'état et les cartes de droite, au-dessus de la légende de scène et de la barre du biomask.
- Mesure à 1280×720, texte grand : la radio est à [330,52 → 950,109], le sous-titre à [330,115 → 950,182] et l'objectif à [330,188 → 950,246]. **0 chevauchement.**
- 390×844 : la mesure est enregistrée mais pas exigée, car la grille téléphone du mode empile déjà ses propres cartes : la légende passe sur la barre du haut, les contrats sur la carte de saison.
  - Pendant la mesure, seul l'objectif était affiché ([10,405 → 380,484]) et il ne recouvrait rien (capture `14`).
  - Lors d'un passage précédent, le sous-titre recouvrait le panneau d'état. Sur téléphone, il reste au-dessus de ce panneau et lisible, mais il le couvre.

**R4 : siège repéré dès l'arrivée.**
- `spotted` n'est plus déduit de « alerte ≥ 2 ». Il vient de `islesBibleSuiteSpottedV1(events)` : quelqu'un a donné l'alarme après avoir vu le chasseur (`report`) ou lui a tiré dessus (`shot` sans `targetId`).
- L'alerte 5 du cordon d'ARGOS ne compte donc plus. Cela vaut aussi pour les missions des îles, qui reçoivent le même signal.
- En navigateur, à la digue : `spotted` vaut false avant et après la coupure du projecteur.

## Remarques nouvelles (non corrigées)

- La radio affiche « Radio des Îles · Radio des Îles : … » : le libellé est en double, entre le composant et le texte de l'hôte.
- Capture `10` : pendant la course, le HUD indique « Biomask au sol ». Le chasseur est posé de toit en toit par le crochet de recette. Ce n'est pas lié à ces corrections.
- Dans les données du monde, certaines épreuves perdent leur relief prévu. Leurs anneaux suivent le terrain réel, mais le décor imaginé n'existe pas dans la carte générée :
  - le téléphérique : le terrain descend dans le sens de la course ;
  - la grande roue : la roue n'est pas modélisée, et les derniers anneaux sont sur un bâtiment de 7 m ;
  - le toit du stade des Jumelles : seul le mur d'enceinte existe.
- `failBelow` reste une hauteur absolue au-dessus de la mer. Un test vérifie que la surface sous chaque anneau est au-dessus de ce seuil.
- Ces points sont à arbitrer par la conception.

## Temps de frame (rAF, 10 s par mesure, même lieu et même heure)

| Qualité | images | médiane | p95 | ≈ fps |
|---|---|---|---|---|
| basse | 30 | 333,3 ms | 416,7 ms | 3,0 |
| haute | 31 | 300,0 ms | 433,2 ms | 3,3 |

Ces mesures viennent de SwiftShader (rendu logiciel) sur le CPU partagé du conteneur. Ce ne sont pas des fps de joueur ; il faut une mesure sur GPU réel.

## Non couvert

- Une revue visuelle des lampadaires : ils figurent dans les listes de dessin, mais on ne les distingue pas nettement dans `08` à cette distance de caméra.
- La suite de l'étape 1 du siège et les étapes 2 à 5.
- Un échange au marché.
- Les apparitions d'enfants.
- La revue artistique.
- Une mesure de performance sur GPU réel.
- Une course jouée au clavier : la recette pose le chasseur d'anneau en anneau.
