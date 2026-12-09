# Predator (1987) — couverture candidate.8, continuation B

**Instantané : 2026-12-07T10:11:48+01:00 — Europe/Paris.** Base : [candidate.7](SCENE_COVERAGE_CONTINUATION_20261207.md).

**154 PNG**, dont **152 actifs**, et **4 séries de 20 poses au total** sont contrôlés. Les **4 nouveaux fichiers** représentent deux feuilles de quatre poses et deux images fixes. **27 concepts restent sans ressource spécifique**, sur les 246 concepts historiques. Aucune validation artistique humaine ni fidélité 1:1 n’est déclarée.

## Résultat mesuré

| Mesure | Candidate.7 | Candidate.8 |
|---|---:|---:|
| PNG présents | 150 | 154 |
| PNG actifs et conformes | 148 | 152 |
| Séries dessinées contrôlées | 2 | 4 |
| Poses natives dans ces séries | 12 | 20 |
| Concepts sans ressource spécifique | 29 | 27 |

Les contrôles exécutent les branches réelles sur **30 chapitres**, **98 étapes**, **191 variantes d’état** et **24 échantillons de cinématiques**. Les images sont supposées chargées ; les appels sont relevés avant le filtrage par la caméra. Ce rapport ne pilote pas le navigateur.

Sur les **151 fichiers distincts sélectionnés**, **149** apparaissent sans les variantes de frappe et **2 feuilles** uniquement pendant ces actions. Ce premier total inclut déjà les déplacements, événements, montages et cinématiques. Un instantané limité au début de chaque étape n’en sélectionnerait que 130 ; ce chiffre ne mesure pas toute la couverture jouable.

## Quatre nouveaux fichiers

| Ressource et provenance | Format natif | Poses | Chapitres sélectionnés |
|---|---|---:|---|
| [dutch-duel-strike-sheet](../assets/dutch-duel-strike-sheet.png) · [source](../art-source/dutch-duel-strike-sheet.json) | 1254 × 1254 RGBA | 4 | `H15` |
| [forest-hit-splinters](../assets/forest-hit-splinters.png) · [source](../art-source/forest-hit-splinters.json) | 1254 × 1254 RGBA | 1 | `H08`, `P05` |
| [jungle-hunter-duel-strike-sheet](../assets/jungle-hunter-duel-strike-sheet.png) · [source](../art-source/jungle-hunter-duel-strike-sheet.json) | 1254 × 1254 RGBA | 4 | `P12` |
| [jungle-hunter-fallen](../assets/jungle-hunter-fallen.png) · [source](../art-source/jungle-hunter-fallen.json) | 1536 × 1024 RGBA | 1 | `H15`, `P12` |

Les PNG sont conservés sans retouche de pixels. Les prompts exacts, références, empreintes et limites propres à chaque génération restent dans les quatre provenances. Les dimensions, SHA-256 et alpha sont relus ici depuis les fichiers.

## Déclenchements et horloges

| Série | Horloge | Étapes effectivement rendues | Indices atteints |
|---|---|---|
| `dutch-river-swim` | distance parcourue | `H13:0` | 0, 1, 2, 3 |
| `dutch-combat-walk` | distance parcourue | `H02:0`, `H02:1`, `H03:0`, `H03:1`, `H04:0`, `H04:1`, `H05:0`, `H05:1` | 0, 1, 2, 3, 4, 5, 6, 7 |
| `dutch-duel-punch` | temps de l’action | `H15:2`, `H15:3` | 0, 1, 2, 3 |
| `jungle-hunter-duel-punch` | temps de l’action | `P12:3`, `P12:4` | 0, 1, 2, 3 |

Pour chaque nouvelle frappe, `selectActionFrame` reçoit `elapsed/duration`. Les quatre intervalles commencent aux phases **0 / 0,2 / 0,4 / 0,7** ; les échantillons sont pris au milieu de chaque intervalle. À la durée complète, le sélecteur retourne `null`. Les appels réels de `drawActors` et `drawCharacterSprite` utilisent les cellules natives et leurs appuis mesurés. Les états d’action sont synthétiques : les tests de combat et la QA navigateur sont des preuves distinctes.

Les deux séquences antérieures restent contrôlées par `selectMotionFrame` et la distance. Les nouvelles feuilles ne sont donc pas inspectées avec une distance de marche artificielle.

| État inspecté | Émission réelle exécutée | Nouveaux effets sélectionnés |
|---|---|---|
| `H08:1@barrage-shot` | `emitBarrageShot` | `forest-hit-splinters` |
| `H08:1@barrage-shot-left` | `emitBarrageShot` | `forest-hit-splinters` |
| `H08:1@barrage-shot-canopy` | `emitBarrageShot` | `forest-hit-splinters` |
| `P05:0@barrage-observer-shot` | `updateBarrage`, `emitBarrageShot` | `forest-hit-splinters` |

`forest-hit-splinters` provient de `emitBarrageShot`, puis de la branche `barrageSplinters` de `drawEffects`. Sa durée de 0,42 s, sa dérive et son fondu sont calculés par le moteur ; le fichier contient un seul dessin. La pose `jungle-hunter-fallen` est sélectionnée en **H15:4 et P12:5**, avec le tronc séparé.

## Couverture de tous les chapitres

| Chapitre | Étapes inspectées | PNG distincts sélectionnés | Nouveaux fichiers |
|---|---:|---:|---|
| A01 · L’approche côtière | 2 | 14 | — |
| A02 · Le poste avancé | 2 | 18 | — |
| H01 · Ordres et insertion | 3 | 29 | — |
| H02 · L’épave | 2 | 12 | — |
| H03 · Les hommes de Hopper | 2 | 12 | — |
| H04 · Reconnaissance du camp | 2 | 14 | — |
| H05 · Assaut sur le camp | 2 | 26 | — |
| H06 · La mission réelle | 3 | 14 | — |
| H07 · Hawkins disparaît | 3 | 11 | — |
| H08 · Blain et le mur de feu | 3 | 17 | `forest-hit-splinters` |
| H09 · Du bivouac au filet | 5 | 15 | — |
| H10 · Mac et Dillon | 3 | 5 | — |
| H11 · Le dernier passage de Billy | 3 | 8 | — |
| H12 · Poncho tombe | 4 | 6 | — |
| H13 · Cascade et boue | 4 | 6 | — |
| H14 · Devenir le chasseur | 4 | 9 | — |
| H15 · Le duel | 5 | 20 | `dutch-duel-strike-sheet`, `jungle-hunter-fallen` |
| H16 · Extraction | 3 | 10 | — |
| P01 · Descente | 3 | 4 | — |
| P02 · Des intrus dangereux | 3 | 25 | — |
| P03 · Première prise | 4 | 6 | — |
| P04 · Le canon de Blain | 3 | 5 | — |
| P05 · Sous la tempête de balles | 2 | 13 | `forest-hit-splinters` |
| P06 · Le filet de jour | 4 | 7 | — |
| P07 · Mac et Dillon | 5 | 7 | — |
| P08 · Billy | 3 | 6 | — |
| P09 · Poncho | 3 | 7 | — |
| P10 · La proie disparaît | 4 | 5 | — |
| P11 · Trophées et retour au duel | 3 | 5 | — |
| P12 · La dernière chasse | 6 | 17 | `jungle-hunter-duel-strike-sheet`, `jungle-hunter-fallen` |

## Raccords au film modifiés

| Séquence | Nouveaux fichiers sélectionnés | Portée et limites |
|---|---|---|
| 14. Attaque de Blain et tir de suppression | `forest-hit-splinters` | Un dessin fixe d’éclats de bois/végétation est désormais émis par emitBarrageShot puis rendu par drawEffects en H08:1 et P05:0. Le moteur le déplace et le fond pendant 0,42 s. Les fragments sont reconstruits depuis 297/309 ; ni trajectoire filmée exacte, ni collision terrain, ni animation dessinée des éclats ou douilles ne sont validées. |
| 23. Chasse nocturne finale | — | La chasse finale réemploie le PNG de flèche déjà présent dans une action temporelle de jeu et un impact dédié. Trois touches ouvrent la progression : ce nombre est une règle de gameplay. Aucun nouvel arc, geste complet de tir à l’arc ou lancer de lance n’est produit ; les captures 565–585 ne prouvent pas ce lancer. |
| 24. Démasquage et corps-à-corps | `dutch-duel-strike-sheet`, `jungle-hunter-duel-strike-sheet`, `jungle-hunter-fallen` | Deux nouvelles feuilles de quatre poses alimentent les frappes de Dutch en H15:2–3 et du Hunter en P12:3–4. La pose fixe du Hunter vaincu avec dépôts verts arrive au raccord après le contrepoids, H15:4/P12:5. Ce raccord appartient à la fin du duel et au début du compte à rebours. Membres cachés et chorégraphie sont adaptés pour le jeu ; tubes détachés et chute articulée restent non représentés. |
| 25. Compte à rebours et explosion | `jungle-hunter-fallen` | Le Hunter utilise une pose fixe affaissée après le contrepoids, H15:4/P12:5, avec le tronc séparé. La fuite de Dutch reste une pose fixe et le panorama antérieur conserve son cadre de cockpit. Les captures 635/637 montrent un panache et la forêt dévastée, sans prouver un flash initial ou anneau de choc distinct ; ces concepts restent ouverts. |

Le raccord H15:4/P12:5 est partagé entre la fin du duel et le début du compte à rebours. Cela permet de rattacher les dépôts verts du Hunter vaincu aux captures 622/623/625 sans inventer une autre sélection d’acteur. Tous les totaux dédupliquent les ressources.

## Concepts nouvellement représentés

| Concept | Relation | Preuve et limite |
|---|---|---|
| `forest_hit_splinters` | PNG fixe dédié | Éclats fixes de bois/végétation guidés par 297/309 et raccordés au vrai événement barrageSplinters. Expansion, dérive et fondu sont procéduraux ; pas de physique du terrain ni de cycle dessiné de fragments. |
| `green_blood_wound` | Composant peint | Dépôts verts peints sur le Hunter vaincu, guidés par 622/625. Composant de personnage, pas un VFX autonome de gerbe ou de sang projeté. Pose complète reconstruite depuis le corps masqué par le tronc en 623 ; raccord H15:4/P12:5 partagé avec la fin du duel. |

**Le sang vert est peint sur le personnage blessé. Ce lot ne contient aucun effet autonome de gerbe ou de projection sanguine.** Les feuilles de frappe et la pose vaincue améliorent également des concepts déjà représentés ; elles ne créent pas de nouveaux identifiants dans la liste historique.

### 27 concepts encore sans ressource spécifique

| Concept | Séquence associée |
|---|---|
| `ammo_boxes` | 10. Assaut du camp |
| `billy_dropped_rifle` | 20. Tronc au-dessus du ravin et dernier combat Billy |
| `bonfire` | 22. Préparation des pièges de Dutch |
| `breathing_tubes_detached` | 24. Démasquage et corps-à-corps |
| `camp_perimeter` | 16. Bivouac et défense nocturne |
| `claymore` | 16. Bivouac et défense nocturne |
| `concealed_trigger` | 17. Construction du piège |
| `door_m134` | 6. Vol nocturne et insertion |
| `fallen_gear` | 8. Découverte de l'équipe précédente |
| `falling_branches` | 18. Déclenchement et évasion |
| `foliage_disturbance` | 13. Fuite d'Anna et embuscade Hawkins |
| `fuel_can` | 9. Observation du camp de guérilla |
| `hanging_remains` | 8. Découverte de l'équipe précédente |
| `hunter_perch` | 15. Soins du Jungle Hunter |
| `improvised_bow` | 22. Préparation des pièges de Dutch |
| `mud_tracks` | 13. Fuite d'Anna et embuscade Hawkins |
| `nuclear_flash` | 25. Compte à rebours et explosion |
| `prisoner_body` | 10. Assaut du camp |
| `rope_bindings` | 8. Découverte de l'équipe précédente |
| `sentry_post` | 16. Bivouac et défense nocturne |
| `shockwave` | 25. Compte à rebours et explosion |
| `spent_cases` | 14. Attaque de Blain et tir de suppression |
| `three_dot_laser` | 19. Poursuite de Mac et Dillon |
| `tripwire` | 9. Observation du camp de guérilla; 16. Bivouac et défense nocturne |
| `tripwire_stakes` | 17. Construction du piège |
| `trophy_branch` | 8. Découverte de l'équipe précédente |
| `trophy_taken` | 16. Bivouac et défense nocturne |

## Contrôles et conservation

| Contrôle | Résultat |
|---|---|
| PNG sans entrée manifeste | — |
| Empreintes divergentes | — |
| Dimensions divergentes | — |
| Nouveaux PNG sans provenance | — |
| Sélections normales indisponibles | — |
| Galerie uniquement | `dillon-wounded`, `hunter-wristbomb-open` |
| Repli uniquement | `dutch-river` |

Les **14 documents historiques** contrôlés gardent leurs empreintes. Leurs SHA-256, ainsi que ceux des sources exécutées, figurent dans le JSON. Les **4 blocages historiques** restent conservés ; aucune nouvelle tentative n’est déclarée. Les cas de PNG manquants sont inspectés séparément et exclus des totaux normaux.

## Limites

- Inspection de sources exécutées avec états synthétiques et images supposées chargées ; elle ne constitue ni une interaction navigateur, ni une validation des pixels à l’écran, ni une mesure de performance.
- Les quatre séquences sont candidates : marche à 8 poses et nage à 4 poses antérieures, plus deux frappes à 4 poses. Le contrôle vérifie les rectangles natifs, leur alpha et les indices rendus ; la continuité artistique et la fidélité au film restent distinctes.
- Les nouvelles frappes utilisent elapsed/duration de l’action, avec débuts de cellules 0 / 0,2 / 0,4 / 0,7. Leur chorégraphie et leur durée de 0,6 s sont des choix de jeu, pas des mesures du film.
- Le Hunter vaincu et les éclats sont chacun un dessin fixe. Transformer, déplacer ou fondre ces images ne crée pas une animation dessinée supplémentaire.
- green_blood_wound est représenté par des dépôts verts peints sur le Hunter vaincu, pas par un effet autonome de projection. Le raccord H15:4/P12:5 est inclus à la fois dans la fin du duel et dans le début du compte à rebours.
- Les trois touches de la chasse initiale sont une règle de progression. Le projectile réemploie un PNG existant ; aucun nouvel arc ni lancer de lance n’a été réalisé. Les captures 565–585 ne montrent pas un lancer de lance.
- Les tubes indépendants, le flash initial et l’onde de choc restent sans ressource spécifique. Les captures 590–599 ne prouvent pas des tubes posés au sol ;635/637 attestent le panache et les dégâts, pas ces deux effets.
- Les effets du barrage sont inspectés après exécution des helpers réels emitBarrageShot/updateBarrage. La projection est exécutée au sol et en canopée avec positions synthétiques ; le placement visible relève de la QA navigateur.
- Les 246 concepts historiques ne sont pas 246 fichiers et ne forment pas un pourcentage de complétion. Les alias antérieurs et blocages de génération sont conservés sans nouvelle tentative.
- Les poses, parties cachées, projections et raccords de scène sont des adaptations candidates. Aucune validation artistique humaine ni certification 1:1 n’est déclarée.

## Reproduction et preuves

- [Rapport JSON compact](SCENE_COVERAGE_CONTINUATION_20261207B.json) : inventaire, 246 concepts, 26 séquences de film, états, cellules et replis.
- [Références visuelles et incertitudes](VISUAL_REFERENCE_CONTINUATION_20261207B.md).
- [Comparaison candidate.7](SCENE_COVERAGE_CONTINUATION_20261207.md).

`python3 dlc/predator-1987/tools/build-continuation-coverage-20261207B.py`

Cet outil écrit uniquement les deux rapports suffixés `20261207B`. Il ne modifie ni les pixels, ni le jeu, ni les manifestes, ni les rapports précédents.
