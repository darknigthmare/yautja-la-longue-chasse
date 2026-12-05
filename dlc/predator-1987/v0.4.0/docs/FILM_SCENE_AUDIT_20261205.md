# Predator (1987) — audit des références du film

**État du 5 décembre 2026 · DLC v0.4.0.**

Inventaire de références visuelles et de concepts/états à comparer, répartis en 26 séquences. Les 246 identifiants sont des candidats de travail, pas 246 fichiers manquants, ni 246 fichiers réalisés. Le raccord constaté dans le dépôt est publié séparément dans SCENE_COVERAGE_20261205.json.

## Méthode et limites

La galerie comprend 649 captures repérées. **261 captures ont été inspectées**, plus trois images de costumes civils. Le lot personnages ajoute 23 images IMFDB inspectées par son agent de génération. Il s’agit d’un échantillonnage ciblé ; chaque plan du film n’a pas été audité.

001–059 et aperçu 268 ; échantillons espacés 060–645 ; compléments ciblés 118–149, 388–406, 426–439, 470–499, 608–625. Tous inspectés en planches-contact, puis références principales ouvertes en plein format. Aucun timecode absolu inféré à partir du numéro. Cette inspection ne couvre pas chaque plan du film. Compléments ultérieurs 283–286 et 288 ouverts en plein format : Blain sans manches et Mac, avant/après l’attaque de Blain.

Les pixels des captures du film ne sont pas inclus dans ce dossier. Les noms, URLs et SHA-256 identifient les références inspectées. Les numéros de capture ne sont pas des timecodes. Les générés restent des adaptations 2D à valider.

La galerie Movie-Screencaps sert de piste complémentaire. Les téléchargements de ses CDN ayant échoué dans ce lot, ses images ne sont pas incluses dans le total de 261 captures AvPGalaxy effectivement inspectées.

Les 287 références et leur SHA-256 sont conservés dans [FILM_SCENE_AUDIT_20261205.json](FILM_SCENE_AUDIT_20261205.json). L’état effectif des fichiers et sélecteurs est dans [SCENE_COVERAGE_20261205.md](SCENE_COVERAGE_20261205.md).

## Décisions de référence

- Le constructeur Bell identifie le **Bell 212 / UH-1N Twin Huey** et le **Bell 206 JetRanger** dans le film. Les deux appareils restent distincts.
- Le **camion bâché de la base** est partiellement cadré en 009. Sa cabine et son modèle ne sont pas confirmés. Le **Willys pickup du camp**, associé à la pompe, est un autre véhicule.
- « Hut philipine » est interprété comme **poste de Phillips / palapa**. Une origine architecturale philippine n’a pas été établie.
- Le pad observé est rectangulaire et surélevé, avec marches, balises rouges et projecteurs ; aucun grand marquage H n’est confirmé dans les références retenues.
- **Mac arrive sans chapeau**, en costume gris/olive, chemise blanche et cravate. Les six hommes de l’arrivée ont des tenues civiles distinctes ; Dillon est rencontré au briefing.
- Les adultes et jeunes civils restent des figurants non combattants. Un seul adulte et un seul jeune sont actuellement représentés par les PNG du lot ; les variantes assises et les deux autres jeunes ne sont pas assimilées à ces fichiers.
- Le repos et le sanglier sont nocturnes (380). La fabrication du piège collectif (395–405) et son déclenchement (426–439) sont diurnes. Le contrepoids vertical de la fin (620) ne certifie pas la géométrie de ce premier piège.

## Sources

- **bell-official** — Bell 212 / UH-1N Twin Huey et Bell 206 JetRanger dans Predator : [source 1](https://news.bellflight.com/en-US/250528-soaring-through-cinema-the-legacy-of-bell-aircraft-in-hollywood-films/)
- **avpg-film-frames** — Apparence directement observable dans les captures du film : [source 1](https://www.avpgalaxy.net/predator-movies/predator/gallery/blu-ray-captures/)
- **movie-screencaps** — Galerie complémentaire 68 pages, liens accessibles avec User-Agent navigateur : [source 1](https://movie-screencaps.com/predator-1987/)
- **imcdb-jeep** — Famille Jeep CJ-5 ; millésime contesté, aucune année verrouillée : [source 1](https://www.imcdb.org/v062600.html)
- **imcdb-pickup** — Willys pickup du camp distinct du camion bâché de la base : [source 1](https://www.imcdb.org/v062601.html)
- **screenplay** — Mot palapa, structure narrative de production ; scènes non tournées/non montées à exclure des preuves visuelles : [source 1](https://assets.scriptslug.com/live/pdf/scripts/predator-1987.pdf)
- **costumes** — Captures individuelles de tenues civiles. Utiliser images comme preuves ; prose mélange parfois roman/scénario et film. : [source 1](https://www.avpcentral.com/rick-hawkins), [source 2](https://www.avpcentral.com/mac-eliot), [source 3](https://www.avpcentral.com/poncho-ramirez), [source 4](https://www.avpcentral.com/blain-cooper)
- **imfdb-character-frames** — Références de costumes/armes du lot personnages, identifiées par image exacte dans referenceFileInventory ; annotations techniques à vérifier séparément. : [source 1](https://www.imfdb.org/wiki/Predator_(1987))

## Ressources prioritaires demandées

### Huey / Bell 212 Twin Huey — `bell_212_huey`

**Preuve :** `observed`. Silhouette à patins, nez à pare-brise facetté, fuselage olive très sombre, poutre arrière longue, rotor principal bipale. La référence 008 est la meilleure vue de profil de l'arrivée.

**Limites :** Type Bell 212 confirmé par le constructeur Bell. Le moteur, les vitrages, la queue et les dimensions doivent suivre les captures ; ne pas substituer UH-1H, Black Hawk ou Bell 412.

**Références :** [avpg-008](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-008.jpg), [avpg-009](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-009.jpg), [avpg-038](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-038.jpg), [avpg-045](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-045.jpg), [avpg-056](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-056.jpg).

### Bell 206 JetRanger du héliport — `bell_206_jetranger`

**Preuve :** `observed`. Petit hélicoptère à nez étroit sur pad surélevé, cockpit sombre, patins et rotor bipale ; distinct du Huey.

**Limites :** Type confirmé par Bell ; les références 007 et 018 montrent son avant/profil. Cet appareil n'est pas le transport principal.

**Références :** [avpg-007](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-007.jpg), [avpg-017](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-017.jpg), [avpg-018](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-018.jpg).

### Plage et baie d'arrivée — `beach`

**Preuve :** `observed_partial`. Baie calme à l'heure bleue, côte boisée, petites embarcations, sable/gravier gris brun, eau au premier plan des civils.

**Limites :** Environnement composé de plusieurs plans. Les dimensions complètes de la plage et la géographie hors champ ne sont pas attestées par ces captures.

**Références :** [avpg-006](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-006.jpg), [avpg-009](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-009.jpg), [avpg-016](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-016.jpg).

### Héliport — pads, marches, balises — `heliport_pad`

**Preuve :** `observed`. Plateformes rectangulaires surélevées pâles, flanc sombre, marches en bois, petites balises rouges et projecteurs blancs, voie sableuse.

**Limites :** Aucun grand H blanc observé sur les références retenues. Pas de plateforme circulaire moderne inventée.

**Références :** [avpg-007](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-007.jpg), [avpg-009](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-009.jpg), [avpg-017](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-017.jpg).

### Camion bâché de la base — `canvas_truck`

**Preuve :** `observed_partial`. Camion sombre visible à gauche derrière les pads ; bâche claire gris/beige sur arceaux, caisse longue, deux essieux arrière discernables.

**Limites :** RÉFÉRENCE PARTIELLE : cabine hors cadre à gauche. Aucun fabricant, millésime ni immatriculation confirmé. Vue frontale et arrière à compléter avant validation 1:1.

**Références :** [avpg-009](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-009.jpg).

### Jeep ouverte olive de la base — `military_jeep`

**Preuve :** `observed_partial`. Calandre verticale, phares ronds, pare-brise droit avec essuie-glaces, ailes avant séparées, arceau ouvert, inscriptions blanches sur capot.

**Limites :** IMCDb classe la principale comme CJ-5 mais année contestée (1972 dans titre, 1976/77+ dans commentaires). Conserver détails de la capture. L'immatriculation ressemble à WT-2628 mais ne pas déclarer lecture certaine sans plan plus net.

**Références :** [avpg-017](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-017.jpg), [avpg-018](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-018.jpg).

### Poste de Phillips / intérieur du briefing — `phillips_command_post`

**Preuve :** `observed`. Murs enduits clairs, stores lattes, poutres, tables/chaises bois, ventilateur plafond, lampe verte, carte et photos de reconnaissance.

**Limites :** « Hut philipine » peut désigner la hutte de Phillips. Nom neutre : poste de Phillips / palapa. Ne pas attribuer une architecture philippine à cette scène.

**Références :** [avpg-010](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-010.jpg), [avpg-015](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-015.jpg), [avpg-020](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-020.jpg), [avpg-021](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-021.jpg), [avpg-022](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-022.jpg), [avpg-023](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-023.jpg), [avpg-024](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-024.jpg), [avpg-025](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-025.jpg), [avpg-026](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-026.jpg), [avpg-027](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-027.jpg), [avpg-028](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-028.jpg), [avpg-031](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-031.jpg), [avpg-033](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-033.jpg), [avpg-034](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-034.jpg).

### Abri palapa du littoral — `coastal_palapa`

**Preuve :** `observed_partial`. Toit bas de palmes sèches à franges, poteaux de bois irréguliers, absence de murs fermés, feu au sol, rondins, blocs de maçonnerie empilés.

**Limites :** Abri distinct du poste intérieur. Face arrière et toit complet partiellement hors champ.

**Références :** [avpg-016](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-016.jpg).

### Palmes, fougères et végétation côtière/jungle — `palm`

**Preuve :** `observed_partial`. Feuilles pendantes longues, frondes/fougères au premier plan, troncs sombres et lianes selon la scène.

**Limites :** Identification botanique exacte et silhouette complète d'un palmier isolé non confirmées par ces seuls plans. Éviter un cocotier générique de plage comme unique végétation.

**Références :** [avpg-016](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-016.jpg), [avpg-065](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-065.jpg), [avpg-070](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-070.jpg), [avpg-105](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-105.jpg), [avpg-110](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-110.jpg), [avpg-115](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-115.jpg).

### Civils adultes du littoral — `civilian_adult`

**Preuve :** `observed`. Adultes à chapeaux paille larges et pantalons clairs ; figures assises sous l'abri. Tenues sobres, usées, sans équipement militaire.

**Limites :** L'homme qui marche en uniforme vert est un soldat ; ne pas le fusionner aux civils.

**Références :** [avpg-016](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-016.jpg).

### Jeunes civils du littoral — `civilian_youth`

**Preuve :** `observed`. Trois jeunes : un T-shirt blanc et pantalon sombre ; deux torses nus avec pantalons beige et sombre. Cheveux courts foncés.

**Limites :** Figurants sans armes, comportement d'observation. Ne pas les transformer en ennemis, cibles d'honneur ou combattants.

**Références :** [avpg-016](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-016.jpg).

### Dutch en tenue d'arrivée — `dutch_civil`

**Preuve :** `observed`. Polo rouge manches courtes, pantalon beige/kaki, ceinture sombre, lunettes de soleil à l'arrivée, montre noire, cigare.

**Limites :** La tenue civile est séparée des fatigues combat, débardeur et variante boue.

**Références :** [avpg-018](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-018.jpg), [avpg-020](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-020.jpg), [avpg-022](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-022.jpg), [avpg-026](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-026.jpg), [avpg-027](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-027.jpg), [avpg-031](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-031.jpg).

### Billy en tenue d'arrivée — `billy_civil`

**Preuve :** `observed_partial`. Veste claire gris/beige à larges panneaux rouges et bandes blanches, chemise grise ouverte au col, pendentif, cheveux noirs mi-longs.

**Limites :** Bas du corps insuffisamment visible ici : conserver statut partiel sur pantalon/chaussures.

**Références :** [avpg-011](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-011.jpg), [avpg-017](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-017.jpg).

### Blain en tenue d'arrivée — `blain_civil`

**Preuve :** `observed_partial`. T-shirt noir à grand motif blanc, jean bleu, lunettes aviateur miroir, moustache, montre métallique.

**Limites :** Graphisme exact du T-shirt partiellement couvert par bras ; ne pas inventer slogan.

**Références :** [avpg-011](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-011.jpg), [avpg-017](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-017.jpg).

### Mac en tenue d'arrivée — `mac_civil`

**Preuve :** `observed`. Costume gris/olive, chemise blanche, cravate sombre rayée, lunettes de soleil, crâne rasé, sans chapeau.

**Limites :** Référence individuelle complémentaire inspectée : mac-in-suit.webp. La silhouette sombre de 011 pouvait faussement évoquer un chapeau.

**Références :** [avpg-011](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-011.jpg).

### Poncho en tenue d'arrivée — `poncho_civil`

**Preuve :** `observed`. Polo clair à larges bandes grises horizontales avec fins liserés rose/rouge, pantalon sombre, grandes lunettes noires, pendentif.

**Limites :** Référence individuelle complémentaire inspectée : poncho-arrives-in-civilian-clothes.webp. Chaussures et face arrière non vues.

**Références :** .

### Hawkins en tenue d'arrivée — `hawkins_civil`

**Preuve :** `observed`. Débardeur olive, jean bleu clair, lunettes à cordon noir, montre, cheveux bruns courts.

**Limites :** Référence individuelle complémentaire inspectée : hawkins-early-life.webp. Chaussures et face arrière non vues.

**Références :** .

### Dillon au briefing — `dillon_civil`

**Preuve :** `observed`. Chemise claire ouverte au col, manches retroussées, pantalon clair/ocre en partie caché, moustache.

**Limites :** Dillon se trouve déjà dans le poste et ne fait pas partie des six commandos débarquant du Huey.

**Références :** [avpg-010](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-010.jpg), [avpg-025](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-025.jpg), [avpg-028](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-028.jpg), [avpg-031](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-031.jpg), [avpg-033](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-033.jpg), [avpg-036](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-036.jpg).

### Général Phillips — `phillips`

**Preuve :** `observed`. Uniforme olive, casquette souple à étoiles, cheveux clairs/gris, visage âgé.

**Limites :** Référence de face/torse nette ; équipement et chaussures à contrôler sur plans larges.

**Références :** [avpg-015](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-015.jpg), [avpg-019](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-019.jpg), [avpg-021](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-021.jpg), [avpg-024](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-024.jpg), [avpg-026](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-026.jpg), [avpg-034](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-034.jpg).

## Les 26 séquences et leurs candidats

Chaque liste décrit des objets, des personnages, des états ou des effets à distinguer. Un même fichier peut servir plusieurs concepts ; un concept peut nécessiter plusieurs poses ou calques. Ces listes ne sont donc pas un compteur de PNG ni un taux de complétion.

### 01. Prologue orbital

Identifiant : `p87_00_orbit`.

**Captures :** [avpg-002](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-002.jpg), [avpg-003](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-003.jpg), [avpg-004](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-004.jpg), [avpg-005](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-005.jpg).

**Concepts et états :** `vaisseau_jungle_hunter_exterieur`, `capsule_descente`, `terre_limb`, `etoiles`, `trainee_entree_atmosphere`.

Utiliser uniquement le vaisseau et la capsule vus au prologue ; un intérieur de vaisseau issu du scénario ne doit pas être ajouté au montage fidèle.

### 02. Approche de la baie et atterrissage

Identifiant : `p87_01_coastal_approach`.

**Captures :** [avpg-006](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-006.jpg), [avpg-007](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-007.jpg), [avpg-008](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-008.jpg), [avpg-009](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-009.jpg).

**Concepts et états :** `bell_212_huey`, `bell_206_jetranger`, `beach`, `ocean_background`, `barques_cotieres`, `heliport_pad`, `pad_steps`, `pad_red_beacon`, `pad_floodlight`, `rotor_dust`, `canvas_truck`, `military_ground_crew`, `coastal_forest`.

Séparer mer, côte, voie, plateformes et appareils pour parallaxe et mise à l'échelle.

### 03. Civils et abri côtier

Identifiant : `p87_02_coastal_villagers`.

**Captures :** [avpg-016](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-016.jpg).

**Concepts et états :** `coastal_palapa`, `civilian_adult_straw_hat`, `civilian_adult_seated`, `civilian_youth_white_shirt`, `civilian_youth_beige_trousers`, `civilian_youth_dark_trousers`, `shore_water`, `campfire`, `cut_logs`, `stacked_masonry_blocks`, `palm_thatch_roof`, `wood_posts`.

Les civils de cette scène observent l'arrivée ; aucune arme ni fonction de proie attribuée.

### 04. Équipe civile et transfert en jeep

Identifiant : `p87_03_civil_arrival`.

**Captures :** [avpg-011](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-011.jpg), [avpg-012](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-012.jpg), [avpg-013](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-013.jpg), [avpg-014](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-014.jpg), [avpg-017](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-017.jpg), [avpg-018](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-018.jpg).

**Concepts et états :** `dutch_civil`, `billy_civil`, `blain_civil`, `mac_civil`, `poncho_civil`, `hawkins_civil`, `military_jeep`, `duffel_bags`, `cigar`, `sunglasses`, `helicopter_open_door`.

Équipe arrivée = six hommes ; Dillon les rejoint au briefing. Animations à prévoir : descendre, marcher, monter/descendre jeep, attendre.

### 05. Poste de Phillips et briefing

Identifiant : `p87_04_briefing`.

**Captures :** [avpg-010](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-010.jpg), [avpg-015](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-015.jpg), [avpg-020](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-020.jpg), [avpg-021](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-021.jpg), [avpg-022](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-022.jpg), [avpg-023](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-023.jpg), [avpg-024](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-024.jpg), [avpg-025](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-025.jpg), [avpg-026](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-026.jpg), [avpg-027](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-027.jpg), [avpg-028](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-028.jpg), [avpg-031](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-031.jpg), [avpg-033](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-033.jpg), [avpg-034](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-034.jpg), [avpg-036](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-036.jpg), [avpg-037](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-037.jpg).

**Concepts et états :** `phillips_command_post`, `phillips`, `dillon_civil`, `dutch_civil`, `wood_table`, `slatted_chair`, `ceiling_fan`, `green_lamp`, `wall_map`, `recon_photographs`, `wall_blinds`, `hanging_cables`, `bottles`, `door_frame`.

Le poste est une scène d'ambiance et de dialogue. Le plan de référence montre précisément mobilier et ouvertures, pas l'extérieur complet.

### 06. Vol nocturne et insertion

Identifiant : `p87_05_insertion`.

**Captures :** [avpg-038](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-038.jpg), [avpg-039](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-039.jpg), [avpg-040](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-040.jpg), [avpg-041](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-041.jpg), [avpg-042](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-042.jpg), [avpg-043](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-043.jpg), [avpg-044](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-044.jpg), [avpg-045](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-045.jpg), [avpg-046](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-046.jpg), [avpg-047](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-047.jpg), [avpg-048](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-048.jpg), [avpg-049](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-049.jpg), [avpg-050](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-050.jpg), [avpg-051](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-051.jpg), [avpg-052](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-052.jpg), [avpg-053](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-053.jpg), [avpg-054](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-054.jpg), [avpg-055](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-055.jpg), [avpg-056](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-056.jpg), [avpg-057](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-057.jpg), [avpg-058](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-058.jpg), [avpg-059](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-059.jpg), [avpg-060](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-060.jpg), [avpg-065](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-065.jpg).

**Concepts et états :** `bell_212_huey`, `huey_cabin_interior`, `huey_cockpit`, `cabin_red_light`, `rope_descent`, `crew_pilot`, `door_gunner`, `door_m134`, `headsets`, `dutch_combat`, `dillon_combat`, `mac_combat`, `blain_combat`, `billy_combat`, `hawkins_combat`, `poncho_combat`.

Tenues combat distinctes de tenues civiles. Radio et armes indépendantes. Ne pas faire une cabine rouge permanente de toutes les scènes Huey.

### 07. Épave suspendue dans la canopée

Identifiant : `p87_06_wreck`.

**Captures :** [avpg-070](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-070.jpg), [avpg-075](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-075.jpg), [avpg-080](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-080.jpg), [avpg-085](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-085.jpg).

**Concepts et états :** `helicopter_wreck_hanging`, `broken_rotor`, `wreck_cabin`, `vines_heavy`, `jungle_trunk_moss`, `bamboo_cluster`, `wet_ground`, `dutch_combat`, `billy_combat`, `poncho_combat`.

Epave spécifique : ne pas réutiliser seulement Huey intact recoloré. La référence 075 montre le train/structure dans les lianes.

### 08. Découverte de l'équipe précédente

Identifiant : `p87_07_previous_team`.

**Captures :** [avpg-090](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-090.jpg), [avpg-095](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-095.jpg), [avpg-100](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-100.jpg), [avpg-105](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-105.jpg), [avpg-110](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-110.jpg).

**Concepts et états :** `hanging_remains`, `rope_bindings`, `trophy_branch`, `dog_tags`, `fallen_gear`, `fern_cluster`, `jungle_canopy`, `billy_tracking`, `dutch_inspect`, `team_reaction`.

Préserver évènement narratif ; niveau de détail visuel adapté au jeu sans duplications de corps décoratifs à travers toute la jungle.

### 09. Observation du camp de guérilla

Identifiant : `p87_08_camp_recon`.

**Captures :** [avpg-115](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-115.jpg), [avpg-120](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-120.jpg), [avpg-121](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-121.jpg), [avpg-123](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-123.jpg), [avpg-125](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-125.jpg), [avpg-130](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-130.jpg), [avpg-131](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-131.jpg), [avpg-135](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-135.jpg).

**Concepts et états :** `camp_palapa_large`, `wood_watchpost`, `sandbag_emplacement`, `guerrilla_sentry`, `guerrilla_straw_hat`, `guerrilla_working`, `water_pump`, `fuel_can`, `explosive_satchel`, `tripwire`, `camp_footbridge`, `palm_screens`.

Distinguer ce camp du littoral allié. Les silhouettes, palapa et fortifications demandent plusieurs vues.

### 10. Assaut du camp

Identifiant : `p87_09_camp_assault`.

**Captures :** [avpg-133](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-133.jpg), [avpg-137](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-137.jpg), [avpg-139](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-139.jpg), [avpg-140](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-140.jpg), [avpg-141](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-141.jpg), [avpg-145](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-145.jpg), [avpg-147](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-147.jpg), [avpg-150](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-150.jpg), [avpg-155](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-155.jpg), [avpg-160](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-160.jpg), [avpg-165](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-165.jpg), [avpg-170](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-170.jpg), [avpg-175](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-175.jpg), [avpg-180](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-180.jpg), [avpg-185](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-185.jpg), [avpg-190](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-190.jpg).

**Concepts et états :** `camp_palapa_damaged`, `camp_palapa_burning`, `willys_pickup_pump`, `pickup_belt_drive`, `fuel_explosion`, `wood_debris`, `fire_smoke`, `guerrilla_rifleman`, `guerrilla_leader`, `guard_bunker`, `wood_bridge`, `camp_barracks_interior`, `ammo_boxes`, `documents`, `prisoner_body`, `muzzle_flashes`, `grenade_impact`.

Le Willys du camp est différent du camion bâché de la base ; ne pas fusionner les fiches véhicule. Variantes destructibles nécessaires.

### 11. Dillon, documents et capture d'Anna

Identifiant : `p87_10_camp_aftermath`.

**Captures :** [avpg-195](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-195.jpg), [avpg-200](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-200.jpg), [avpg-205](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-205.jpg), [avpg-210](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-210.jpg).

**Concepts et états :** `anna_captive`, `dillon_combat`, `burned_camp`, `radio_documents`, `wood_crates`, `thermal_team_silhouettes`, `jungle_hunter_cloak_observation`.

La vision thermique est une présentation du chasseur, pas une recoloration arbitraire de tous les sprites.

### 12. Marche et progression vers l'extraction

Identifiant : `p87_11_eastward_route`.

**Captures :** [avpg-220](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-220.jpg), [avpg-230](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-230.jpg), [avpg-240](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-240.jpg), [avpg-250](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-250.jpg).

**Concepts et états :** `riverbed_shallow`, `riverbank_rocks`, `bamboo_arch`, `hanging_lianas`, `fallen_branches`, `anna_running`, `hawkins_radio`, `billy_tracking`, `jungle_hunter_canopy`.

Couverture par plans échantillonnés ; relief/verticalité du niveau à adapter en gardant signatures visuelles.

### 13. Fuite d'Anna et embuscade Hawkins

Identifiant : `p87_12_hawkins_ambush`.

**Captures :** [avpg-250](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-250.jpg), [avpg-260](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-260.jpg), [avpg-270](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-270.jpg).

**Concepts et états :** `anna_flee`, `anna_fall`, `hawkins_pursue`, `jungle_hunter_cloaked_melee`, `foliage_disturbance`, `mud_tracks`, `blood_mark_small`.

La silhouette du chasseur doit suivre l'effet optique observé ; pas d'invisibilité uniforme totalement vide.

### 14. Attaque de Blain et tir de suppression

Identifiant : `p87_13_blain_and_barrage`.

**Captures :** [avpg-280](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-280.jpg), [avpg-283](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-283.jpg), [avpg-284](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-284.jpg), [avpg-285](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-285.jpg), [avpg-286](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-286.jpg), [avpg-288](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-288.jpg), [avpg-290](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-290.jpg), [avpg-300](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-300.jpg), [avpg-310](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-310.jpg), [avpg-320](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-320.jpg), [avpg-330](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-330.jpg).

**Concepts et états :** `blain_minigun`, `mac_minigun`, `blain_down`, `team_suppression`, `plasma_impact`, `forest_hit_splinters`, `cut_foliage`, `green_blood_leaf`, `smoke_plumes`, `spent_cases`.

Les états down/attaque sont à comparer à des frames supplémentaires ; les images échantillonnées donnent surtout contexte, visages et sang vert. Le complément 283 montre Blain au T-shirt noir graphique sans manches, chapeau souple, harnais et pansement taché au bras gauche. 286 est un état après impact, avec la poitrine atteinte : ne pas recopier cette blessure sur un état préalable. 288 montre Mac, pas Blain.

### 15. Soins du Jungle Hunter

Identifiant : `p87_14_hunter_treatment`.

**Captures :** [avpg-340](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-340.jpg), [avpg-345](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-345.jpg), [avpg-350](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-350.jpg).

**Concepts et états :** `jungle_hunter_wounded`, `medical_kit_open`, `medical_tools`, `healing_tool`, `green_blood`, `hunter_perch`.

Le kit exact est visible en 345. Ne pas remplacer ses outils par accessoires humains génériques.

### 16. Bivouac et défense nocturne

Identifiant : `p87_15_night_defense`.

**Captures :** [avpg-355](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-355.jpg), [avpg-360](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-360.jpg), [avpg-365](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-365.jpg), [avpg-370](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-370.jpg), [avpg-375](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-375.jpg), [avpg-380](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-380.jpg), [avpg-385](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-385.jpg).

**Concepts et états :** `camp_perimeter`, `tripwire`, `claymore`, `sentry_post`, `blain_body_covered`, `mac_watch`, `boar`, `boar_disturbance`, `jungle_night_layers`, `trophy_taken`.

Le sanglier est confirmé visuellement en 380, au sol la nuit. Le prélèvement de Blain exige des captures complémentaires avant validation de pose exacte.

### 17. Construction du piège

Identifiant : `p87_16_trap_build`.

**Captures :** [avpg-390](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-390.jpg), [avpg-395](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-395.jpg), [avpg-398](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-398.jpg), [avpg-399](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-399.jpg), [avpg-400](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-400.jpg), [avpg-402](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-402.jpg), [avpg-405](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-405.jpg), [avpg-410](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-410.jpg), [avpg-415](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-415.jpg), [avpg-420](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-420.jpg), [avpg-425](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-425.jpg).

**Concepts et états :** `net_trap`, `net_ropes`, `counterweight_log`, `tripwire_stakes`, `concealed_trigger`, `leaf_cover`, `team_preparing`, `anna_observe`, `mac_razor`.

La fabrication implique plusieurs composants séparés et états armé/déclenché ; ces états sont une adaptation interactive. Les captures 395–405 montrent la fabrication au jour, après le repos nocturne (sanglier en 380). Ne pas confondre le mécanisme collectif avec le contrepoids vertical du duel final visible en 620.

### 18. Déclenchement et évasion

Identifiant : `p87_17_trap_escape`.

**Captures :** [avpg-430](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-430.jpg), [avpg-432](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-432.jpg), [avpg-433](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-433.jpg), [avpg-434](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-434.jpg), [avpg-435](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-435.jpg), [avpg-437](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-437.jpg), [avpg-440](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-440.jpg).

**Concepts et états :** `jungle_hunter_net`, `net_torn`, `swinging_log`, `poncho_wounded`, `team_fire`, `falling_branches`, `mac_pursue`, `dillon_pursue`.

Détails précis des poses d'évasion à compléter avec plans voisins. Le filet doit garder la maille/proportion du film.

### 19. Poursuite de Mac et Dillon

Identifiant : `p87_18_mac_dillon`.

**Captures :** [avpg-445](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-445.jpg), [avpg-450](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-450.jpg), [avpg-455](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-455.jpg), [avpg-460](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-460.jpg), [avpg-465](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-465.jpg).

**Concepts et états :** `mac_crouch_hunt`, `dillon_crouch_hunt`, `three_dot_laser`, `hunter_plasmacaster`, `dillon_wounded`, `dillon_last_stand`, `root_tunnel`, `leaf_occluder`.

Respecter la succession et les couverts, ne pas faire un duel de face permanent en zone ouverte.

### 20. Tronc au-dessus du ravin et dernier combat Billy

Identifiant : `p87_19_log_crossing`.

**Captures :** [avpg-470](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-470.jpg), [avpg-471](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-471.jpg), [avpg-472](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-472.jpg), [avpg-473](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-473.jpg), [avpg-474](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-474.jpg), [avpg-475](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-475.jpg), [avpg-480](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-480.jpg).

**Concepts et états :** `ravine_log_bridge`, `ravine_walls`, `river_depth_layer`, `billy_bare_chest`, `billy_machete`, `billy_dropped_rifle`, `dutch_support_poncho`, `anna_escape`, `poncho_down`.

Le combat Billy hors champ ne doit pas être annoncé comme reconstitution littérale 1:1 si une animation complète est inventée.

### 21. Chute, eau et camouflage défaillant

Identifiant : `p87_20_waterfall`.

**Captures :** [avpg-483](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-483.jpg), [avpg-485](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-485.jpg), [avpg-486](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-486.jpg), [avpg-487](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-487.jpg), [avpg-488](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-488.jpg), [avpg-489](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-489.jpg), [avpg-490](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-490.jpg), [avpg-491](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-491.jpg), [avpg-492](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-492.jpg), [avpg-493](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-493.jpg), [avpg-494](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-494.jpg), [avpg-495](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-495.jpg), [avpg-496](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-496.jpg), [avpg-497](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-497.jpg), [avpg-498](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-498.jpg), [avpg-499](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-499.jpg), [avpg-500](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-500.jpg), [avpg-505](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-505.jpg), [avpg-510](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-510.jpg), [avpg-515](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-515.jpg), [avpg-520](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-520.jpg), [avpg-525](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-525.jpg).

**Concepts et états :** `waterfall`, `pool_water`, `water_splash`, `dutch_swim`, `dutch_mud`, `jungle_hunter_wet`, `cloak_electrical_failure`, `mud_bank`, `thermal_mud_hidden`.

La panne du camouflage et la boue sont des états de gameplay explicitement différenciés.

### 22. Préparation des pièges de Dutch

Identifiant : `p87_21_final_preparation`.

**Captures :** [avpg-530](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-530.jpg), [avpg-535](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-535.jpg), [avpg-540](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-540.jpg), [avpg-545](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-545.jpg), [avpg-550](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-550.jpg), [avpg-555](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-555.jpg).

**Concepts et états :** `dutch_mud`, `improvised_bow`, `wood_arrows`, `explosive_arrow`, `spear`, `vine_binding`, `deadfall_log`, `counterweight`, `fire_torch`, `bonfire`, `hunter_trophy_skull`.

Certains petits outils/étapes exigent plans complémentaires ; ne pas valider une arme moderne supplémentaire ici.

### 23. Chasse nocturne finale

Identifiant : `p87_22_final_hunt`.

**Captures :** [avpg-560](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-560.jpg), [avpg-565](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-565.jpg), [avpg-570](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-570.jpg), [avpg-575](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-575.jpg), [avpg-580](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-580.jpg), [avpg-585](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-585.jpg).

**Concepts et états :** `dutch_mud_attack`, `hunter_masked_combat`, `fire_arrow`, `arrow_explosion`, `plasma_bolt`, `thermal_fire`, `spark_impacts`, `rock_shelter`, `riverbank_night`, `hanging_vines`.

Visuel nocturne bleu/vert et feu chaud. Pas de lumière diurne uniforme sur ces sprites et scènes.

### 24. Démasquage et corps-à-corps

Identifiant : `p87_23_unmasked_duel`.

**Captures :** [avpg-590](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-590.jpg), [avpg-595](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-595.jpg), [avpg-600](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-600.jpg), [avpg-605](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-605.jpg), [avpg-608](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-608.jpg), [avpg-609](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-609.jpg), [avpg-610](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-610.jpg), [avpg-611](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-611.jpg), [avpg-612](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-612.jpg), [avpg-613](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-613.jpg), [avpg-614](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-614.jpg), [avpg-615](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-615.jpg), [avpg-616](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-616.jpg), [avpg-617](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-617.jpg), [avpg-618](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-618.jpg), [avpg-619](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-619.jpg), [avpg-620](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-620.jpg), [avpg-621](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-621.jpg), [avpg-622](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-622.jpg), [avpg-623](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-623.jpg), [avpg-624](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-624.jpg), [avpg-625](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-625.jpg).

**Concepts et états :** `hunter_biomask_detached`, `breathing_tubes_detached`, `hunter_face`, `mandibles`, `hunter_unmasked_melee`, `dutch_injured`, `log_trap_final`, `crushed_log`, `green_blood_wound`.

Jungle Hunter 1987, masque classique et anatomie du film ; pas Feral/City Hunter/Super Predator.

### 25. Compte à rebours et explosion

Identifiant : `p87_24_self_destruct`.

**Captures :** [avpg-630](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-630.jpg), [avpg-635](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-635.jpg).

**Concepts et états :** `wrist_device_open`, `red_glyph_countdown`, `hunter_grounded`, `dutch_run`, `nuclear_flash`, `shockwave`, `distant_mushroom_cloud`, `helicopter_cockpit_view`.

Les glyphes doivent être vérifiés au plan 630. Pas de minuterie numérique humaine sur le bracelet.

### 26. Extraction finale

Identifiant : `p87_25_extraction`.

**Captures :** [avpg-640](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-640.jpg).

**Concepts et états :** `bell_212_huey`, `huey_cabin_interior_day`, `dutch_exhausted`, `anna_survivor`, `phillips`, `pilot`, `jungle_departure`.

Le plan 640 montre Dutch assis, sali et blessé. Le rotor, la porte et l'ambiance cabine varient par rapport au vol rouge nocturne.

## Références à compléter

- Camion bâché : cabine, modèle, calandre et face arrière non confirmés.
- Hutte/poste de Phillips : extérieur complet et plans de toiture manquent dans les références inspectées.
- Bas de corps/chaussures des six tenues civiles et dos des costumes : à compléter.
- Palmier isolé complet : type botanique et couronne non verrouillés.
- Animations : idle/marche et états multiples ne sont pas validables par une seule image statique.
- Nombreuses poses de mort, finale vue du pilote/Anna/Phillips : compléter avec captures voisines avant certification stricte.
- La comparaison des 246 candidats est publiée dans le rapport de couverture distinct ; aucune certification 1:1 automatique.

## Lot environnement produit à partir de ces références

Neuf PNG indépendants ont été produits par le lot environnement : `jungle-background`, `river-background`, `waterfall-background`, `night-jungle-background`, `guerrilla-hut`, `crashed-helicopter`, `log-bridge`, `trap-net`, `counterweight-log`.

9 PNG originaux indépendants ; copies byte-identiques aux sorties, aucune retouche programmatique.

Les surfaces hors champ, perspective latérale, extrémités et états statiques de certains props sont reconstruits. Détails et références sous art-source/<id>.json. Aucun changement de statut global des 246 candidats.

Ce sous-total décrit uniquement ce lot de génération. Le nombre total de PNG, leurs hashes et leur raccord actuel sont dans le rapport de couverture.
