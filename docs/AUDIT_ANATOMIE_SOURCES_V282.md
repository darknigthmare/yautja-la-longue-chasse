# V282 — Anatomie, sources et couverture des trophées

Audit du 10 décembre 2026. Base des assets : `c8345f74a01ef491f1145fd20d71f72c0cf04766`.
Les modules V282 sont examinés pendant leur intégration sur cette base.

## Portée de la vérification

Les quatre manifestes V15–V18 ont été lus dans Git. Tous leurs chemins runtime
existent dans l'arbre de la base : 8 objets V15, 92 objets d'archive V16,
203 dessins V17 et 203 dérivés V18 couvrant 228 identifiants d'ennemis.
Cela prouve la présence des fichiers, pas la disponibilité de chaque prélèvement
dans une partie ni une anatomie complète pour chacune des 228 cibles.

Onze candidats ont été restaurés individuellement avec `git show`, dans un
répertoire temporaire d'inspection : cinq V18 et six V16/V14. Leurs octets ont
été comparés aux SHA-256 des manifestes puis leurs dimensions et leur alpha
ont été décodés. Les onze empreintes et dimensions concordent. Huit de ces
images ont aussi été ouvertes pour constater leur contenu : dôme de drone,
couronne de prétorien, mandibule membraneuse, noyau mnésique, crâne canin,
tête xénomorphe en préparation, masque du Warlord et tête synthétique de Tessa.
Ce contrôle ne leur attribue aucune nouvelle validation artistique humaine.

Les `validation.bounds` des manifestes utilisent des maxima inclusifs et le
seuil alpha `> 16` des scripts d'audit. Un `getbbox()` sur tout alpha non nul
renvoie des maxima exclusifs et peut inclure quelques pixels périphériques
supplémentaires : ne pas mélanger ces deux conventions pour un crop.

## APIs existantes réellement raccordées

| API / module | Donnée réellement fournie | Limite à conserver |
| --- | --- | --- |
| `enemyTrophyGameplayForEnemyId` / `enemyTrophyGameplayForDefinitionId`, `app/game/enemyTrophyGameplayV18.ts` | Texture runtime 256 × 256, identité, `objectKind`, bornes alpha, ennemi source ; consommateurs chasse, mur, atelier. | `partId` historique limité à `skull`, `skull-and-spine`, `mask`, `insignia`. Une mandibule peut y porter `insignia` : ce champ ne constitue pas un profil anatomique. |
| `enemyTrophyVisualForEnemyId`, `app/game/enemyTrophyVisualRegistry.ts` | Source grand format V17 liée explicitement aux IDs V7/V8. | Consommateurs déclarés : bestiaires. Ce n'est pas une animation de prélèvement. |
| `trophyHuntVisualForDefinitionId`, `app/game/trophyVisualRegistry.ts` | Huit trophées de campagne V15, également utilisés au mur. | Le nom et le `partId` ne suffisent pas à inventer une colonne ou un squelette. |
| `FRANCHISE_TROPHY_ARCHIVE_ASSETS`, `app/game/franchiseTrophyRegistry.ts` | 92 objets d'archive, apparitions, garde-fous et textures. | `consumers: ['franchise-archive']`. Les dessins sont des représentations de projet d'objets référencés, pas des captures de film ni des pièces génériques de toutes les espèces. |
| `drawFieldTrophyPartV281`, `app/game/systems/huntTrophyPartsV281.ts` | Quatre présentations humaines : tête, crâne-colonne, colonne, avant-bras. | Aucune classification d'espèce ; les appelants doivent faire l'admission. |
| `drawArticulatedTrophyV270` / `solveTrophySpineV270`, `app/game/systems/huntRitualPresentationV270.ts` | Crâne rigide et chaîne de huit tranches vertébrales, avec attache mesurée. | Les textures de colonne sont humaines ; ne pas les appliquer à un synthétique ou à un xénomorphe. |
| `drawRiggedCampaignTrophyV270`, même module | Rig mesuré du trophée Cryostalker : tête et huit tranches de sa propre colonne. | Implémenté seulement pour `trophy-cryostalker`. Hydra représente trois crânes joints ; Léviathan, un éventail osseux. |

Dans la base V281, `ConservationSpecimenV271.tsx` affiche précisément les quatre
pièces humaines et des symboles pour les autres familles. La présence d'un
dessin V17/V18 ne signifie donc pas qu'il était déjà utilisé dans cet aperçu.

## Assets réutilisables et manques précis

Les chemins ci-dessous sont des URLs runtime ; leur fichier Git commence par
`public`. Les variantes V18 sont les dérivés compacts des sources V17.

| Famille / objet | Asset existant vérifié | État, géométrie et réutilisation possible | Manque pour les nouveaux prélèvements |
| --- | --- | --- | --- |
| Humain : tête et avant-bras | `/game/rituals/v270/flayed-human.png` | `HUMAN_FIELD_TROPHY_ART_V281` : tête `(410,1144,190,195)` ; avant-bras `(323,1180,112,334)` avec masque polygonal. Crops V281 existants. | Aucun découpage enregistré de doigt, oreille, œil, main ou dent autonome dans ce helper. Ces crops intacts ne doivent pas recréer une sous-pièce déjà prise. |
| Humain : crâne | `/game/rituals/v270/human-skull.png` | `HUMAN_SKULL_ART_V270.source = (250,96,746,1060)` ; cou `(642,1114)`. | Pas d'état de texture séparé pour chaque dent ou mâchoire manquante. |
| Humain : colonne | `/game/assets/v3/actors/yautja/hunter/trophies/registered/trophy-spine.webp` | Zone `(65,210,42,115)` de la feuille 256 × 384, répartie en huit tranches. | Aucune colonne synthétique, xénomorphe ou Yautja n'est établie par cet asset. |
| Drone xénomorphe | `/game/assets/v18/enemy-trophy-gameplay/enemy-trophy-dome-cranien.webp` | Dessin observé : tête allongée à dôme, face et dentition déjà présentes ; bornes V18 `[18,24,238,231]`. Lié à `xeno-drone`. | Ni mâchoire interne séparée, ni dent détachable, ni version avec sous-pièce absente. Ne pas traiter le nom « dôme » comme la preuve d'une plaque seule. |
| Prétorien xénomorphe | `/game/assets/v18/enemy-trophy-gameplay/enemy-trophy-couronne-chitineuse.webp` | Couronne sombre à longues pointes ; bornes `[17,40,238,215]`. Liée à `xeno-praetorian`. | Ce dessin n'est ni la tête du drone ni son segment caudal. Le prélèvement legacy `bone` du prétorien est un éperon thoracique. |
| Xénomorphe en préparation | `/game/assets/v16/franchise-trophies/franchise-avpr-xenomorph-head-processing.webp` | Tête horizontale, nervures et mâchoire ; 1392 × 1130 ; archive sans gore. | Pas une planche d'étapes ni un rig de mâchoire. Ne prouve pas une nouvelle caste ou l'identité de la victime. |
| Xénomorphe du mur de 1990 | `/game/assets/v14/hunter-kit/trophies/trophy-xenomorph-skull-p2.webp` | Archive liée à `franchise-p2-xenomorph-skull`, 1413 × 1113, octets vérifiés. | Aucun découpage articulé contrôlé dans cette passe ; pas d'usage générique imposé à chaque variante. |
| River Ghost | `/game/assets/v18/enemy-trophy-gameplay/enemy-trophy-mandibule-membraneuse.webp` | Pièce en arc avec membranes ; bornes `[17,35,238,220]`. Liée à `river-ghost-brute` et `cinder-12--river-ghost-brute`. | Ce n'est pas une mandibule Yautja. Son `partId: insignia` V18 n'est pas une définition biologique. |
| Chien de chasse extraterrestre | `/game/assets/v18/enemy-trophy-gameplay/enemy-trophy-crane-canin-a-crete.webp` | Crâne à museau, longue dentition et crête ; bornes `[17,20,238,235]`. Deux IDs Hell-Hound explicites. | Pas une anatomie commune aux félins, brouteurs, arthropodes ou espèces anonymes du mur. |
| Synthétique : ancien trophée | `/game/assets/v18/enemy-trophy-gameplay/enemy-trophy-noyau-mnesique.webp` | Module rond avec connexions ; bornes `[17,29,238,226]`. Lié à `weyland-synth` et `common--weyland-security-synth`. | Reste le trophée d'équipement existant. Ne pas récompenser le même noyau sous un nouvel ID anatomique ; le profil V282 nomme un coupleur secondaire distinct. |
| Synthétique : tête précise | `/game/assets/v16/franchise-trophies/franchise-badlands-tessa-synthetic-head.webp` | Portrait blond avec enveloppe fissurée et connexions cervicales, 1411 × 1114. | Identité Tessa ; pas un crâne humain, pas un portrait générique de chaque synthétique, pas une tête de Kalisk. |
| Yautja : objet d'archive | `/game/assets/v16/franchise-trophies/franchise-kok-warlord-yautja-skull-mask.webp` | Masque frontal osseux, 1411 × 1115. | Équipement précis. Aucune mandibule inférieure isolée, aucun rig de tête brute, aucune validation d'un squelette complet. |
| Yautja : collection de jeu | `/game/assets/v16/franchise-trophies/franchise-concrete-jungle-yautja-skull-rack.webp` | Ensemble d'archive de trois identités ; 1353 × 1163, octets vérifiés. | Ne pas découper arbitrairement un individu et l'attribuer à tout Yautja ; aucune inspection visuelle détaillée de ce rack dans cette passe. |

Il n'existe pas, dans les registres V15–V18 examinés, de collection de textures
autonomes nommées couvrant tous les nouveaux doigts, oreilles, yeux, mains,
dents, griffes et états partiels demandés. Un masque, une illustration groupée
ou une main du rig joueur ne constitue pas automatiquement ce nouvel asset.
Le décor `coastal-skeleton.png` est enregistré dans l'extension Badlands ; son
nom ne suffit pas à en faire un squelette articulé d'une espèce donnée.

L'atlas `victory_trophy.draft.json` possède trois pages 1272 × 1272, des cellules
318 × 318 et quatre clips, dont une sortie inversée. Il est explicitement
`draft`. Ses métadonnées ne valident ni la fluidité actuelle du rig natif ni
les nouvelles prises V282.

## Références, déductions et adaptations

| Domaine | Socle référencé | Limite de l'adaptation |
| --- | --- | --- |
| Tête / crâne-colonne humains | [Créateurs de Predator 2](https://www.stanwinstonschool.com/blog/predator-2-making-the-predator-suits), [accessoire de Stans](https://propstore.com/product/predators/predator-trophy-skull/), [IllFonic](https://predator.illfonic.com/about/). | Les secondes, qualités, petits prélèvements et sous-pièces consommables sont des règles originales de campagne. |
| Xénomorphe | Crâne Alien Warrior documenté par SWS ; [description licenciée Sideshow](https://www.sideshow.com/blog/game-over-man-new-photos-of-the-alien-warrior-are-here/) : exosquelette, membres segmentés, mâchoire interne. | Dôme allongé et mâchoire propres à sa morphologie ; aucune oreille ni œil humain inventé. « Exosquelette » n'est pas une preuve d'absence absolue de structures internes. |
| Synthétique | [Tête d'Ash, provenance de l'accessoire](https://propstoreauction.com/lot-details/index/catalog/505/lot/220798/Lot-438-Ash-s-Ian-Holm-Android-Head-ALIEN-1979), [entretien direct Gillis/Woodruff](https://www.avpgalaxy.net/website/interviews/alec-gillis-tom-woodruff-2/) sur l'effet de Bishop. | Les conduites et l'aspect laiteux sont des repères visuels. Les matériaux de l'accessoire et la recette de l'effet ne décrivent pas la chimie ou la construction canonique de tous les modèles. |
| Yautja | [Stan Winston sur les mandibules et défenses](https://www.stanwinstonschool.com/blog/predator-movie-making-the-predator). | La mandibule autonome et le droit de prendre la pièce sur un adversaire sont des adaptations locales, pas une coutume universelle prouvée. |
| Faune | SWS décrit la plupart des espèces du mur de Predator 2 comme anonymes. [NECA Feral](https://store.necaonline.com/collections/latest-drops/products/prey-ultramate-feral-predator-7-inch-scale-action-figure) distingue crâne, tête et colonne du loup. | Les profils de faune extraterrestre du jeu restent des créations ou adaptations explicites ; aucun nom d'espèce n'est déduit d'un crâne anonyme. |

## Géométrie originale ajoutée en V282

`app/game/systems/anatomyTrophyGeometryV282.ts` interroge uniquement
`anatomyProfileForSpeciesV282` et `anatomyPartDescriptorV282`. Il ne maintient
aucune deuxième liste d'espèces admises. Une pièce ou une espèce inconnue
renvoie `null`.

La sortie donne `family`, `bodyPlan`, `anatomyId`, `partId`, `stage`,
`excludedPartIds`, un `viewBox`, une attache et des primitives `path`/`ellipse`.
Chaque path fournit simultanément ses commandes numériques Canvas et le
`d` SVG issu de ces mêmes commandes. `huntAnatomyTrophyV282.ts` consomme ces
primitives, conserve le pivot de la main et restaure le contexte Canvas.

Les quatre familles de tête ont des structures distinctes. Les synthétiques
humanoïdes utilisent un châssis, des optiques et des conduites. Les machines
n'offrent que leur composant déclaré. Le xénomorphe conserve sa mâchoire
extérieure quand la mâchoire interne choisie manque. Le Yautja conserve les
trois autres mandibules lorsque l'inférieure gauche a été prélevée. Les
petites pièces et les sous-familles de faune utilisent des formes explicites.
L'éperon thoracique du prétorien est distinct du segment caudal du drone.

Les textures humaines V281 ne sont réutilisées que pour leurs pièces humaines
intactes : tête et avant-bras bruts, crâne-colonne et colonne. Une sous-pièce
absente désactive ce recours à la texture entière. Une tête ou un avant-bras
nettoyés ne réutilisent pas le crop brut. Les autres formes sont des
**géométries procédurales originales de petite taille**, pas de nouvelles
textures de film reproduites à l'identique.

Les coordonnées procédurales sont calibrées pour la référence terrain
`size: 62` : le doigt humain occupe environ 6–8 unités écran, la main 10–12,
et l'oreille, l'œil ou la dent restent plus petits qu'une tête. Le châssis
cervical synthétique reste proche de la hauteur de la tête humaine V281.
Ces proportions de rendu sont un choix d'illustration du jeu, pas des mesures
canoniques. Les facteurs restent constants après retrait d'une sous-pièce :
le cadrage de l'aperçu SVG peut s'adapter, mais le reste de la pièce tenue ne
grossit pas pour remplir une boîte.

Contrôle ciblé : `GOMAXPROCS=2 node --test --test-concurrency=1 tests/anatomy-trophy-geometry-v282.test.mjs`.
Huit tests réussis : tous les couples espèce/pièce admis, bornes finies et IDs
de primitives uniques,
différences de structure, absence des sous-pièces, génération Canvas/SVG
commune, proportions des petites pièces, attache retournée, textures humaines autorisées et restauration du
contexte en cas d'interruption. Ce résultat n'est pas un parcours complet de
chasse, une mesure de fluidité ou une validation artistique humaine.

## Corps source après extraction d'une tête

`huntCorpseSourceMasksV282.ts` enregistre uniquement trois cellules de mort
réellement examinées : `colonial-marine`, `weyland-synth` et `xeno-drone`, dans leurs feuilles V7
1536 × 192. La sixième cellule mesure 256 × 192. Les trois SHA-256 sont inscrits
dans le module et comparés aux octets réels dans le test dédié.

| Source exacte | Bornes alpha ≥ 24, `left, top, width, height` | Pivot de la cellule | Point de coupe de la cellule |
| --- | --- | --- | --- |
| `/game/sprites/v7/enemies/humanoid-badblood/colonial-marine-sheet.png` | `17, 120, 222, 67` | `128, 187` | `189, 159` |
| `/game/sprites/v7/enemies/flora-other/weyland-synth-sheet.png` | `42, 59, 114, 126` | `99, 185` | `114, 86` |
| `/game/sprites/v7/enemies/flora-other/xeno-drone-sheet.png` | `16, 121, 199, 65` | `115.5, 186` | `169.5, 146` |

Le transform reprend exactement le facteur `min(width / alphaWidth, height /
alphaHeight)` et le pivot inférieur central du renderer existant. Le clip
retire la tête visible dans son propre sprite ; le socket d'incision utilise
le même repère. Sur le xénomorphe, la zone ronde et brillante autour de
`162,136` est une épaule et reste présente. La tête est en dessous, en partie
masquée par l'avant-bras qui reste au premier plan.

Le Marine colonial conserve ses bottes, son armure, sa plaque d'épaule et son
avant-bras après retrait de la région tête/casque visible. Ce registre ne
prétend pas fournir un masque aux autres humains du catalogue. Leurs cellules
de mort et celles des autres variantes non mesurées gardent la présentation
de secours jusqu'à une inspection propre de leurs pixels.

Ce découpage conserve l'image existante et ne reconstruit pas les régions
qu'une tête ou un bras occultait dans le dessin aplati. Il n'est pas appliqué
aux autres variantes, même si leur nom, famille ou dimensions ressemblent.
Une URL, des dimensions ou une identité non enregistrées renvoient `null`
ou `false` ; les appelants gardent leur présentation de secours.

Quatre tests ciblés vérifient les empreintes des fichiers, les dimensions,
les pivots, le socket partagé, le maintien des points observés sur les bras,
l'épaule et la queue, ainsi que l'échec fermé pour les entrées inconnues.
Les premières planches natives qui ont révélé les problèmes de proportion
et le remplacement des corps par une ellipse sont conservées dans
`production/hunt-feedback-v282/native-node-visual/diagnostics-before-proportions/`.
Elles servent au diagnostic ; elles ne sont pas les preuves finales.

## Preuve native finale et portée

Le driver `scripts/qa-hunt-trophy-gestures-node-v282.mjs` construit un seul
bundle des fonctions de production, charge les vrais sprites depuis les
blobs HEAD vérifiés et les rend avec Skia Canvas 4.0.0, sans navigateur. Les
sorties finales se trouvent dans
`production/hunt-feedback-v282/native-node-visual/` : deux planches 960 × 840,
18 poses au total, puis une vidéo 752 × 400 de 10 secondes à 24 images/s.

Les six scènes couvrent les cinq familles admises et les petits prélèvements
humains, dont une main après prélèvement de l'index. La vidéo compare les
durées réelles de tête rapide (1,984 s) et soignée (5,44 s), suivies de leurs
victoires réelles. Un seul spécimen par méthode et un seul événement de
rugissement/vocalisation sont produits. La vidéo ne contient pas de piste
audio : les événements de la boucle de production sont consignés, sans
exécuter le bus Web Audio du navigateur.

`report.json` contient les empreintes des 871 sources et 58 assets ;
`inspection.json` rapporte l'examen des deux PNG et de quatre frames
originales de la vidéo. Les trois corps mesurés restent peints après
extraction. Les 18 poses gardent les origines de semelle à moins de
`3,3e-13` unité de leur référence. Le point d'incision correspond exactement
au socket de source. Une distance IK de 1,175 unité entre la main résolue et
sa cible subsiste sur l'échantillon de coupe synthétique ; elle est déclarée
dans le rapport, sans être masquée ou corrigée dans l'image.

Cette preuve observe les vrais modules dans des scènes contrôlées. Elle ne
remplace ni un parcours de chasse complet, ni une validation UI dans le
navigateur, ni une validation artistique humaine de toutes les espèces.
