# The Isles — lot AC : level design peaufiné (19 décembre 2026)

Story : `ISLES-LOT-AC`. Données : `app/game/data/islesLevelDesignV1.json`. Module : `app/game/isles/islesLevelDesignV1.ts`.
Tests : `tests/isles-level-design-v1.test.mjs`. Preuves : `production/qa/evidence/isles-lot-ac-20261219/`.

## 1. Source : la liste de contrôle d'un terrain de chasse

La bible Yautja_Base (COVERAGE.md, ligne 325) donne ce que tout terrain de chasse doit offrir :
**sous-lieux, traversées, perchoirs, alarmes, objectifs, extraction, variantes jour/nuit**. Elle nomme quatre terrains de
référence (aérodrome mêlé de couvert de jungle ; fouilles à cavernes sur plusieurs niveaux ; complexe au-dessus d'une chute ;
colonie entourée de marais) et deux règles de chasse : l'embuscade se tend d'en haut ; pas de déplacement de canopée dans
les grottes.

Le lot applique cette liste aux quinze îles (les quatorze îles et le chapelet des Shallows).

## 2. La grille : résolue depuis les données du monde

La grille ne recopie rien. Elle lit les données qui dessinent déjà le monde et n'écrit que ce qu'elles ne disent pas.

| Rubrique | Lu dans les données existantes | Écrit dans la grille |
| --- | --- | --- |
| Sous-lieux | zones de `islesArchipelagoV1.json`, lieux souterrains (grottes, métro, intérieurs) | — |
| Traversées | liaisons entre îles, passerelles et viaducs de `islesBibleWorldV1.json` | couloirs nommés (types de `islesTraverseeV1.json` : canopée, ligne, cours d'eau ; plus sentier, toits, gué, pont, souterrain, nage, glace) |
| Perchoirs | points de vue du monde hauts de 3,5 m ou plus, structures de `islesVerticaliteV1.json` selon les tampons de l'île | perchoirs tenus par un lieu nommé : hauteur en mètres et ce qu'ils dominent |
| Alarmes | zones interdites de `islesLivingWorldV1.json`, projecteurs tournants du monde | ce qui donne l'alerte (chiens, sirène, radio, guetteur) |
| Objectifs | missions (`islesMissionsV1.json`, `islesMissionsIlesV1.json`), primes du monde | — |
| Extraction | repaires de `islesHunterTravelV1.json`, embarquements du monde | ferry, pont, gué, bateau, nage |
| Nuit | gens de nuit différents du jour, missions de nuit, repères allumés | la phrase qui dit ce qui change pour le chasseur |

Minimum par île (`minimum` du JSON) : 3 sous-lieux, 2 traversées, 2 perchoirs, 1 alarme, 1 objectif, 1 extraction, 1 variante
de nuit écrite. Le seuil d'un perchoir (3,5 m) est celui de `perche.minAuDessusMetres` de la verticalité ; le test vérifie
que les deux valeurs restent égales.

Aucun perchoir n'est résolu ni accepté dans un lieu d'enfants, de culte ou de patrimoine (`interdits` de
`islesVerticaliteV1.json`) : un enfant n'est jamais une cible ni mis en danger par la chasse. Le validateur refuse un
perchoir écrit dans une telle zone (le test l'essaie sur le zoo d'Eastbank).

Terrains de référence de la bible : Verdant (complexe au-dessus d'une chute : la centrale des chutes), Ember (cavernes sur
plusieurs niveaux : les tunnels de lave), Saltmarsh (colonie dans le marais : Bayou Cross), Tallgrass (piste sous le
couvert : l'aérodrome de brousse).

## 3. Avant et après, par île

« Avant » : la même lecture sur les données de la branche avant le lot, sans les entrées écrites.

| Île | Sous-lieux | Traversées | Perchoirs | Alarmes | Objectifs | Extraction | Nuit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Grayhaven | 6 | 2 → **4** | 5 | 1 → **2** | 3 | 1 → **2** | 7 → **8** |
| Redmesa | 7 | 2 → **4** | 7 → **8** | 1 → **2** | 5 | 2 | 5 → **6** |
| Hollowpine | 7 | 3 → **5** | 6 → **7** | 3 → **4** | 5 | 2 | 5 → **6** |
| Ember | 5 | 1 → **5** | 3 → **8** | 0 → **1** | 3 | 1 → **2** | 4 → **5** |
| Calder | 23 | 6 → **8** | 6 → **7** | 0 → **2** | 7 | 4 | 11 → **12** |
| Steelwater | 10 | 3 → **5** | 9 | 2 → **3** | 3 | 3 | 7 → **8** |
| Eastbank | 9 | 3 → **5** | 2 → **4** | 0 → **1** | 2 | 1 → **2** | 5 → **6** |
| Highland Isle | 4 | 2 → **4** | 6 → **7** | 0 → **2** | 2 | 2 | 4 → **5** |
| Halcyon Cay | 5 | 1 → **5** | 1 → **8** | 1 → **4** | 3 | 0 → **3** | 4 → **6** |
| Verdant | 9 | 5 → **9** | 4 → **5** | 0 → **2** | 4 | 3 | 5 → **6** |
| Solana | 5 | 2 → **5** | 6 → **7** | 1 → **2** | 3 | 2 | 6 → **7** |
| Saltmarsh | 4 | 2 → **5** | 5 → **6** | 0 → **2** | 2 | 2 | 4 → **5** |
| Frost Isle | 3 | 2 → **4** | 2 → **7** | 0 → **2** | 3 | 1 → **2** | 3 → **4** |
| Tallgrass | 6 | 2 → **5** | 6 → **8** | 0 → **2** | 4 | 2 | 6 → **7** |
| The Shallows | 5 | 1 → **4** | 4 → **6** | 0 → **2** | 1 | 2 → **3** | 4 → **5** |

Avant le lot, dix îles n'avaient aucun point d'alarme lisible dans les données, trois n'avaient qu'une traversée, et
Halcyon Cay n'avait ni sortie ni second perchoir.

## 4. Ce qui a été ajouté dans le monde

Tout passe par les formats existants ; rien n'est ajouté à `IslesModeV1.tsx`.

### Halcyon Cay

- **Repaire** `halcyon-aven` (zone 8.3) : un aven sous un figuier étrangleur de la jungle privée. Ajouté à
  `islesHunterTravelV1.json`, à `lairs.zones` de `islesLivingWorldV1.json`, comme point `lair` du monde (`8.3-aven`), comme
  intérieur (`islesBibleSuiteInteriorsV1.ts`) et dans l'alignement des souterrains (`islesBibleWorldInfraV1.json`).
  **`ship: false`** : le vaisseau ne s'y pose pas.
- **Abords du manoir** (nouveau plan de zone 8.1, sept lieux hors du parc muré) : poste du portail et son projecteur,
  chenil, pavillons d'invités (toits à 4,5 m), belvédère de la butte (14 m), corniche nord (18 m) et son sentier,
  terrasses du verger.
- **8.3** : passerelle au-dessus de la fosse (5 m). **8.4** : fanal de l'embarcadère (12 m), second repère de l'île vu de
  loin (`fanal-embarcadere`).
- **Verticalité** : le tampon `manor` reçoit le relais sur pylône (30 m) en plus du château d'eau.
- **Intérieur du manoir** : il existait déjà (`halcyon-manor` de `islesUndergroundInteriorsV1.json`, mission I-IL-HC-01).
  Rien à ajouter.

### Ember et Frost Isle

- Ember passe d'un plan de zone à trois : **3.2** (derrick du forage de 24 m, conduite de vapeur à 4 m, poste de garde et
  projecteur, baraquements, vasques de soufre, fumerolles) et **3.4** (refuge des volcanologues, aire de l'hélicoptère,
  mât du sismographe de 12 m, champ de bombes volcaniques, ancien poste de guet).
- Frost Isle passe d'un plan à deux : **13.2** (crête de congères de 10 m, mât anémométrique de 18 m, dépôt de carburant,
  chenil des chiens de traîneau, abri de carottage) ; **13.3** reçoit le sérac du guetteur (14 m) et un trou de phoque.
- Les ports (3.3 Vieux Port, 13.1 Northwick) ne reçoivent pas de plan : voir les limites.

### Solana, Tallgrass, Saltmarsh

- **Solana** : l'audit la disait vide sur trois zones. Vérification faite, `islesBibleWorldV1.json` dessine déjà ses cinq
  zones (cinq à huit lieux chacune) ; le tampon `none` de l'archipel est voulu. Rien n'a été ajouté aux zones.
- **Repères de tampon** (`landmarks.byStamp`) : gradins du théâtre antique (9 m, Solana), tour de guet du lodge (12 m,
  Tallgrass), toits sur pilotis (4 m, allumés la nuit, Saltmarsh). Les hauteurs sont celles que le tampon construit.

### Verdant

- L'accès souterrain n'était pas garanti sur le chemin du repaire : les grottes s'ouvraient en 9.8 et 9.5 seulement.
  Troisième entrée ajoutée en **9.2**, à 57 m du bassin : « résurgence au pied des chutes ». L'emplacement est vérifié sur
  le monde généré (sol praticable et plat, aucun lieu du monde dessus).

### Missions

- `lieu` corrigé : **I-IL-SW-02** `airfield` → `industrial` (le hangar caché est en 5.10, l'aéroport de fret en 5.5) ;
  **I-IL-SM-01** : `stilt-village` retiré (les bayous, zone 12.1, n'ont pas de lieu construit ; le village sur pilotis est
  en 12.2).
- `lieu` gardé et justifié dans `lieuxMissions` : I-IL-TG-03, I-IL-SO-01, I-IL-TG-01 (le monde dessine bien une piste, une
  bergerie, une mare dans ces zones au tampon générique), et six autres du même genre relevés par le nouveau contrôle
  (I-IL-HC-02, I-IL-GH-02, I-IL-CA-03, I-IL-SW-01, I-IL-HP-03, I-IL-SM-02). `lieu` n'est lu par aucun code de jeu : c'est
  une donnée de documentation et de test.
- Troisième étape, avec les genres d'étape existants :

| Mission | Étape ajoutée | Genre |
| --- | --- | --- |
| I-IL-CA-02 Le puma du barrage | tenir l'affût au-dessus du grillage du barrage | `hold` (observation) |
| I-IL-CA-03 Le brouillard d'Old Harbor | suivre le sang jusqu'à la porte d'un entrepôt | `clue` (approche) |
| I-IL-EB-01 Le fauve de l'orage | lire les traces du fauve dans l'allée vide | `clue` (approche) |
| I-IL-HL-01 Le grand cerf de la lande | tenir l'affût derrière un muret, sous le vent | `hold` (observation) |
| I-IL-HL-02 Le feu du phare | quitter le phare avant que le bateau n'accoste | `leave` (extraction) |
| I-IL-VD-02 Les cages du camp | écouter le camp depuis la lisière | `listen` (observation, en premier) |
| I-IL-TG-02 Le safari-camp | lire le carnet de chasse sous la tente | `clue` (approche) |

Les points des étapes `hold` et `clue` sont posés sur une tuile praticable du monde généré, à 10 m du repère de
découverte de la mission.

### Faune par zone

Le point du carnet « faune placée par île plutôt que par zone » est déjà traité : `faunaByZone` de
`islesBibleWorldLifeV1.json`. Rien à faire.

## 5. La grille, île par île

Extrait de la grille résolue (les entrées écrites d'abord ; « … (n) » donne le total).

### Grayhaven

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | Les Hauts ; Le mur ; Site de l’incident ; Ashgrove, ville abandonnée ; Banlieue figée ; Port d’Ashgrove |
| Traversées | Chemin de ronde abandonné, du mur aux Hauts ; Bouche de métro d’Ashgrove, vers le port ; pont gardé vers hollowpine ; poste du mur vers redmesa |
| Perchoirs | Grande roue figée (40 m ; domine Repère de la ville ; épreuve d’escalade) ; Grue tordue de l’ouest (38 m ; domine Port d’Ashgrove) ; château d’eau sur pieds (20 m) ; panneau publicitaire « 4 × 3 » sur portique, et sa passerelle (6 m) ; relais de téléphonie sur pylône treillis (30 m) |
| Alarmes | Sirène du camp ARGOS du site de l’incident : un garde qui voit un corps la déclenche ; Le mur (zone interdite : y entrer met l’alerte à 3) |
| Objectifs | I-IL-GH-01 « La meute du mur » ; I-IL-GH-02 « Le pillard de l'étui » ; Abattoir (prime) |
| Extraction | La cave de la station-service (repaire ; le vaisseau s’y pose) ; Pont gardé vers Hollowpine (pont vers l’île voisine) |
| Nuit | La nuit, la meute sort du site de l’incident et les projecteurs du mur s’allument : le halo de la cuvette guide, mais le mur voit loin. |

### Redmesa

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | Désert ouvert et canyons ; La Route 9 ; Dustwater ; Mine et Speedway ; Zone militaire cachée ; Sous-sols du désert ; Sous-sols du désert de Redmesa |
| Traversées | Canyon sec, du désert ouvert aux sous-sols ; Ligne électrique de la mine à Dustwater ; poste du mur vers grayhaven ; gué vers tallgrass |
| Perchoirs | Arche de grès (12 m ; domine la source et la piste des canyons) ; Antenne de la mesa du Chef (50 m ; domine Révèle la carte) ; Écran géant du drive-in (14 m ; domine La Route 9) ; Château d’eau (14 m ; domine Dustwater) ; château d’eau sur pieds (20 m) ; … (8) |
| Alarmes | Guetteur du repaire de bikers de la Route 9 : il klaxonne et tout le bar sort armé ; Zone militaire cachée (zone interdite : y entrer met l’alerte à 2) |
| Objectifs | I-MP-05 « Le marché » ; I-IL-RM-01 « Le puma des canyons » ; I-IL-RM-02 « Le dépôt sous la mesa » ; Motel au néon (prime) ; Strip-club « La Table rouge » (prime) |
| Extraction | La grotte cachée du canyon (repaire ; le vaisseau s’y pose) ; Relais routier (embarquement) |
| Nuit | La nuit, le désert froid rend la chaleur d’un corps visible de loin, le drive-in et le strip-club s’allument sur la Route 9 et la base cachée double ses rondes. |

### Hollowpine

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | Forêt de pins ; Montagne et lac ; Maple Hollow, zone résidentielle ; Petite ville de Maple Hollow ; Zone du lycée ; Parc de Maple Hollow ; Harvest Flats, zone agricole |
| Traversées | Cimes de la pinède, de la scierie au lac ; Ligne électrique de Harvest Flats ; pont gardé vers grayhaven ; pont vers solana ; ferry du nord vers frost-isle |
| Perchoirs | Tour de guet des forestiers (30 m ; domine le lac, la route forestière et la lisière de la pinède) ; château d’eau sur pieds (20 m) ; mirador de chasse (4 m) ; panneau publicitaire « 4 × 3 » sur portique, et sa passerelle (6 m) ; relais de téléphonie sur pylône treillis (30 m) ; … (7) |
| Alarmes | Guetteur de la tour de guet : il signale par radio toute fumée et tout mouvement sur la crête ; Cour de la prison du comté (projecteur qui balaie le sol, la nuit) ; Enceinte de la prison fédérale (projecteur qui balaie le sol, la nuit) ; … (4) |
| Objectifs | I-MP-03 « Le guide » ; I-IL-HP-01 « L'ours de la scierie » ; I-IL-HP-02 « Le collet de Harvest Flats » ; I-IL-HP-03 « Traces dans la neige » ; Garages (prime) |
| Extraction | La galerie de la vieille mine (repaire ; le vaisseau s’y pose) ; Gare basse du téléphérique (embarquement) |
| Nuit | La nuit, Maple Hollow se vide, les gardes forestiers rentrent et les loups descendent vers Harvest Flats ; seules Main Street et la prison restent éclairées. |

### Ember

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | Le volcan ; Sulfur Springs et la géothermie ; L’observatoire du volcan ; Le Vieux Port ; Tunnels de lave d’Ember |
| Traversées | Tunnels de lave, de Sulfur Springs au flanc sud du volcan ; Lacets du sentier, du Vieux Port à l’observatoire puis au cratère ; Ligne électrique de la centrale géothermique ; ferry vers saltmarsh ; Conduite de vapeur |
| Perchoirs | Tours de refroidissement de la centrale (24 m ; domine la centrale, les bassins et le village thermal) ; Toit de la coupole de l’observatoire (9 m ; domine les lacets du sentier et le refuge des volcanologues) ; Conduite de vapeur (4 m ; domine le champ de forage et la ronde des gardes) ; Derrick du forage n° 3 (24 m ; domine Vue sur la centrale, les vasques et la conduite) ; Mât du sismographe (12 m ; domine Vue sur la lèvre du cratère et sur le camp des pilleurs d’obsidienne) ; … (8) |
| Alarmes | Poste de garde de la conduite (projecteur qui balaie le sol, la nuit) |
| Objectifs | I-MP-06 « Le cordon » ; I-IL-EM-01 « Les tubes de lave » ; I-IL-EM-02 « Sous les cendres de Sulfur Springs » |
| Extraction | Le tunnel de lave fermé (repaire ; le vaisseau s’y pose) ; Ferry du Vieux Port vers Saltmarsh (ferry) |
| Nuit | La nuit, le panache rougeoie et se voit de tout l’archipel, les touristes de Sulfur Springs sont partis et les pilleurs d’obsidienne montent travailler sur les coulées. |

### Calder

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | Downtown, le centre d’affaires ; Old Harbor ; Midtown ; Commons Park ; Uptown ; The Heights ; Little Harbor ; Riverside ; … (23) |
| Traversées | Toits continus de The Heights ; Métro, de Downtown à Riverside ; pont suspendu vers solana ; digue vers ironhook ; ferry vers highland ; … (8) |
| Perchoirs | Toit-refuge de The Heights (30 m ; domine les terrains de basket et la rue des épiceries) ; Tour Hale (310 m ; domine Repère de l’île ; chasse de toit en toit au grappin) ; Campanile de l’université (48 m ; domine Uptown) ; château d’eau sur pieds (20 m) ; grue à tour (30 m) ; … (7) |
| Alarmes | Alarme de la banque de Downtown : la police arrive en force ; Un corps vu dans la rue : un passant appelle la police, l’alerte monte d’un cran à chaque témoin |
| Objectifs | I-MP-04 « L’argent » ; I-IL-CA-01 « La ligne morte » ; I-IL-CA-02 « Le puma du barrage » ; I-IL-CA-03 « Le brouillard d'Old Harbor » ; Tour du penthouse (prime) ; … (7) |
| Extraction | Le toit-refuge de The Heights (repaire ; pas d’aire pour le vaisseau) ; Gare routière (embarquement) ; Gare centrale et Calder Arena (embarquement) ; Gare routière du sud (embarquement) |
| Nuit | La nuit, les écrans de Lumen Square et les tours de Downtown éclairent les rues comme en plein jour, mais les toits restent noirs ; les gangs et le cartel tiennent Old Harbor, The Heights et Little Harbor. |

### Steelwater

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | Zone des entrepôts ; Le port ; Usine de viande et quartier des usines ; Entrepôts sud et zone d’usine ; Aéroport de fret ; Îles-barrières ; Zone des conteneurs ; Raffinerie lourde ; … (10) |
| Traversées | Ligne électrique de la raffinerie au quartier des usines ; Galeries techniques sous les entrepôts ; pont et rail vers eastbank ; navettes des plateformes vers sea ; second pont, à l’est vers eastbank |
| Perchoirs | La Grande, cheminée de la centrale (120 m ; domine 120 m : grimpable au grappin, palier par palier) ; Silos (24 m ; domine Entrepôts sud et zone d’usine) ; La Vieille, cheminée de l’ancienne fonderie (120 m ; domine Éteinte : pas de fumée, la meilleure vue sur le port) ; Feu de navigation vert (12 m ; domine Îles-barrières) ; grue à tour (30 m) ; … (9) |
| Alarmes | Sirène de la raffinerie lourde : un départ de feu ou un intrus vu près des cuves vide tout le site ; Hangar du vaisseau (projecteur qui balaie le sol, la nuit) ; Mirador (projecteur qui balaie le sol, la nuit) |
| Objectifs | I-IL-SW-01 « L'abattoir » ; I-IL-SW-02 « Le hangar caché » ; Motel des routiers (prime) |
| Extraction | La cale sèche désaffectée (repaire ; le vaisseau s’y pose) ; Quais à camions (embarquement) ; Usine de camions (embarquement) |
| Nuit | La nuit, la torchère et les fumées couvrent l’approche du hangar caché, les quais sont laissés aux gangs des docks et les projecteurs d’ARGOS tournent sur l’île du hangar. |

### Eastbank

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | Bayview, le grand centre commercial ; Le zoo et le grand parc ; Parc d’attractions ; Gull Pier et les boutiques du front de mer ; Parc aquatique ; Parking aérien et rue commerçante ; Petit aéroport d’Eastbank ; Les hauteurs ; … (9) |
| Traversées | Collecteurs de la boucle, de la bouche d’égout au parking aérien ; Sentier des crêtes boisées ; pont et rail vers steelwater ; pont et métro, par la Jumelle est vers calder ; second pont, à l’est vers steelwater |
| Perchoirs | Dernier niveau du parking aérien (15 m ; domine la rue commerçante et les rampes du parking) ; Antenne des hauteurs (40 m ; domine les crêtes boisées et l’abri des randonneurs) ; panneau publicitaire « 4 × 3 » sur portique, et sa passerelle (6 m) ; relais de téléphonie sur pylône treillis (30 m) |
| Alarmes | Vigiles et caméras du parking aérien : ils appellent la police dès qu’un homme armé tombe |
| Objectifs | I-IL-EB-01 « Le fauve de l'orage » ; I-IL-EB-02 « Le Bad Blood des collecteurs » |
| Extraction | Le local technique de la grande roue (repaire ; le vaisseau s’y pose) ; Second pont vers Steelwater, à l’est (pont vers l’île voisine) |
| Nuit | La nuit, les parcs ferment et se vident : il ne reste que les vigiles, les gangs de la jetée et les bêtes échappées du zoo ; la grande roue reste allumée et se voit de la mer. |

### Highland Isle

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | La lande ; Les falaises ; L’église et le cimetière ; Le phare |
| Traversées | Corniche des falaises, de la tour ancienne au phare ; Tourbière de la lande, à gué ; ferry vers calder ; ferry vers frost-isle |
| Perchoirs | Galerie du phare (33 m ; domine le ponton, la maison du gardien et la grève sous les falaises) ; Cairn du Ben (4 m ; domine Sommet de l’île : la lande, les falaises et le phare d’un seul regard) ; Tour de guet ancienne (9 m ; domine Les falaises) ; château d’eau sur pieds (20 m) ; relais de téléphonie sur pylône treillis (30 m) ; … (7) |
| Alarmes | Chiens de berger de la bergerie : ils aboient au vent du chasseur ; Lampe rouge du phare : le gardien prévient les contrebandiers, qui ne débarquent pas |
| Objectifs | I-IL-HL-01 « Le grand cerf de la lande » ; I-IL-HL-02 « Le feu du phare » |
| Extraction | La crypte de la vieille église (repaire ; le vaisseau s’y pose) ; Ponton du phare (embarquement) |
| Nuit | La nuit et dans le brouillard, les contrebandiers accostent sous les falaises et dans la crypte ; le phare tourne, le Seize-Cors traverse la lande à l’aube. |

### Halcyon Cay

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | Le manoir ; Les jardins et la plage ; La jungle privée ; L’embarcadère ; Le manoir de Halcyon Cay |
| Traversées | Sentier de la corniche nord, de l’embarcadère au-dessus du parc ; Cimes de la jungle privée, de la ménagerie à la palmeraie ; Lagon, de la plage privée au quai ; bateau privé vers verdant ; Passerelle de la fosse |
| Perchoirs | Toits du manoir (12 m ; domine la cour du portail, la piscine et l’héliport) ; Corniche nord (18 m ; domine le parc entier par-dessus le mur nord) ; Toits des pavillons d’invités (4,5 m ; domine le poste du portail et le chenil) ; Belvédère de la butte (14 m ; domine Vue sur le manoir, la jungle privée et le lagon) ; Passerelle de la fosse (5 m ; domine À 5 m au-dessus de la fosse : les soigneurs et les gardes passent dessous) ; … (8) |
| Alarmes | Chiens du chenil : ils donnent l’alerte avant les gardes ; Caméras du portail, reliées à la salle de contrôle du manoir ; Poste du portail (projecteur qui balaie le sol, la nuit) ; … (4) |
| Objectifs | I-MP-07 « La salle » ; I-IL-HC-01 « La serre du manoir » ; I-IL-HC-02 « La jungle privée » |
| Extraction | L’aven sous le figuier de la jungle privée (repaire ; pas d’aire pour le vaisseau) ; Bateau privé vers Verdant (bateau ou ponton) ; Plage privée, vers Verdant (à la nage) |
| Nuit | La nuit, le personnel et les invités ont quitté les jardins, les gardes d’élite sont plus nombreux au manoir et les projecteurs du portail et de l’embarcadère tournent ; la corniche et la jungle privée restent noires. |

### Verdant

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | L’autel yautja ; Les chutes et le repaire ; Le fleuve ; Camp des braconniers ; Fouilles archéologiques ; Piste cachée ; Port-Tahren ; La canopée ; … (9) |
| Traversées | Le fleuve, des gués aux chutes ; Cimes des géants, de la canopée à l’autel ; Gués nord et sud du fleuve ; Grottes de Verdant : du porche et du puits des fouilles à la résurgence des chutes ; bateau privé vers halcyon-cay ; … (9) |
| Perchoirs | Falaise des chutes (24 m ; domine le bassin, la passerelle et la petite centrale) ; Plate-forme du chercheur (28 m ; domine La canopée) ; château d’eau sur pieds (20 m) ; mirador de chasse (4 m) ; relais de téléphonie sur pylône treillis (30 m) |
| Alarmes | Poste radio du camp des braconniers : tant qu’il émet, le camp appelle la piste cachée ; Garde de la centrale des chutes : un coup de feu résonne dans la gorge |
| Objectifs | I-IL-VD-01 « Le jaguar de la canopée » ; I-IL-VD-02 « Les cages du camp » ; I-IL-VD-03 « Les fouilles d'ARGOS » ; Tente du chef (prime) |
| Extraction | La grotte derrière les chutes (repaire ; le vaisseau s’y pose) ; Ponton de l’hydravion (embarquement) ; Quai de Port-Tahren (embarquement) |
| Nuit | La nuit, les braconniers dorment sous les tentes et un seul veille, le jaguar chasse le long du fleuve et la brume des chutes révèle le camouflage sous la lune. |

### Solana

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | Porto Solana ; Les terrasses ; La garrigue ; Les ruines antiques ; Les calanques |
| Traversées | Toits-terrasses du village blanc ; Restanques, des terrasses à la garrigue ; Crique des calanques, à la nage jusqu’à la grotte marine ; pont vers hollowpine ; pont suspendu vers calder |
| Perchoirs | Falaise blanche des calanques (12 m ; domine les cabanons, le ponton et la livraison de nuit) ; Campanile (22 m ; domine Porto Solana) ; Clocher du monastère (24 m ; domine Les terrasses) ; Affût des chasseurs (4 m ; domine La garrigue) ; Guet des contrebandiers (4 m ; domine Livraisons de nuit à surprendre) ; … (7) |
| Alarmes | Cloche du monastère : les moines la sonnent pour un intrus dans le cloître, et la famille l’entend au port ; Cour fortifiée de la villa (projecteur qui balaie le sol, la nuit) |
| Objectifs | I-IL-SO-01 « Le loup de la garrigue » ; I-IL-SO-02 « Les ruines antiques » ; Villa de la famille (prime) |
| Extraction | La citerne antique sous les ruines (repaire ; le vaisseau s’y pose) ; Quai de plaisance (embarquement) |
| Nuit | La nuit, les touristes ont quitté le port et les ruines, la famille livre ses caisses par les calanques et les pilleurs fouillent autour du théâtre. |

### Saltmarsh

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | Les bayous ; Bayou Cross ; La raffinerie ; Le delta |
| Traversées | Bayous, de la cabane sur pilotis à Bayou Cross ; Passerelles sur pilotis de Bayou Cross ; Ligne électrique de la raffinerie abandonnée ; gué vers tallgrass ; ferry vers ember |
| Perchoirs | Cyprès doyen (38 m ; domine le bayou, la cabane sur pilotis et le sillon du vieux) ; Colonnes de distillation (30 m ; domine Hauteur ; passerelles entre les colonnes) ; panneau publicitaire « 4 × 3 » sur portique, et sa passerelle (6 m) ; relais de téléphonie sur pylône treillis (30 m) ; éolienne bipale de ferme (30 m) ; … (6) |
| Alarmes | Salle de contrôle des contrebandiers de la raffinerie : un guetteur y garde la radio ; Envol des oiseaux de la roselière : il trahit toute approche trop vive |
| Objectifs | I-IL-SM-01 « Le vieux du bayou » ; I-IL-SM-02 « Les fûts de la raffinerie » |
| Extraction | La cabane de chasse sur pilotis (repaire ; le vaisseau s’y pose) ; Ponton des crevettiers (embarquement) |
| Nuit | La nuit, les alligators chassent en surface, les lampes des contrebandiers s’allument à la raffinerie et l’eau noire trahit moins le camouflage que le jour. |

### Frost Isle

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | Northwick ; La station polaire ; Le glacier |
| Traversées | Piste de motoneige, de Northwick à la station polaire ; Banquise d’hiver, du port au front du glacier ; ferry du nord vers hollowpine ; ferry vers highland |
| Perchoirs | Dôme radar de la station (12 m ; domine les modules, le garage et la piste de motoneige) ; Crête de congères (10 m ; domine la station, sous le vent) ; Grues du port de Northwick (18 m ; domine les quais et la rue du port) ; Mât anémométrique (18 m ; domine Vue sur les modules, le dôme et la piste de motoneige) ; Sérac du guetteur (14 m ; domine Vue sur le camp des chasseurs de fourrure et sur le front de glace) ; … (7) |
| Alarmes | Chiens de traîneau du chenil : ils aboient à l’odeur du chasseur ; Sirène de la station polaire : les gardes privés s’enferment et tirent des fusées éclairantes |
| Objectifs | I-MP-08 « La chasse de Hale » ; I-IL-FI-01 « L'ours de la banquise » ; I-IL-FI-02 « La station polaire » |
| Extraction | La baleinière échouée (repaire ; le vaisseau s’y pose) ; Ferry du nord, de Northwick vers Hollowpine (ferry) |
| Nuit | La nuit polaire, la neige garde chaque trace et un corps chaud se voit de très loin ; la station et le port sont les seules lumières, l’ours blanc chasse au bord de la banquise. |

### Tallgrass

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | La savane ; Le lodge Halcyon ; Le ranch et le safari-camp ; Le point d’eau ; L’aérodrome de brousse ; Le lodge Halcyon |
| Traversées | Rivière saisonnière, de la savane au point d’eau ; Piste de terre, du lodge à l’aérodrome de brousse ; Ligne électrique du ranch ; gué vers redmesa ; gué vers saltmarsh |
| Perchoirs | Baobab du point d’eau (22 m ; domine la mare et ses berges de boue) ; Tour de guet du lodge (12 m ; domine les bungalows, la piscine vide et la piste) ; Kopje (14 m ; domine La savane) ; Affût de chasse (5 m ; domine Le point d’eau) ; château d’eau sur pieds (20 m) ; … (8) |
| Alarmes | Fuite du troupeau au point d’eau : les chasseurs du lodge regardent d’où elle part ; Radio du safari-camp : le chasseur de trophées appelle le lodge |
| Objectifs | I-MP-02 « Les enclos » ; I-IL-TG-01 « Le lion du point d'eau » ; I-IL-TG-02 « Le safari-camp » ; I-IL-TG-03 « L'aérodrome de brousse » |
| Extraction | La cave du lodge (repaire ; le vaisseau s’y pose) ; Piste en terre (embarquement) |
| Nuit | La nuit, les fauves viennent boire et chassent, les braconniers posent leurs pièges dans la savane et l’avion de brousse se pose sans feux à l’aérodrome. |

### The Shallows

| Rubrique | Contenu |
| --- | --- |
| Sous-lieux | Coral Key ; Les mangroves et les passes ; L’épave du Meridian ; Le ponton des trafiquants ; Le phare des Shallows |
| Traversées | Passes que la marée basse découvre, des mangroves au platier du Meridian ; Chenaux de la mangrove ; Route de pont en pont, de Coral Key aux mangroves ; gué à marée basse vers verdant |
| Perchoirs | Mâts du Meridian (24 m ; domine le platier, le campement des trafiquants et leurs caisses) ; Galerie du phare des Shallows (33 m ; domine les passes et le relais des bouées sonar) ; Guet (9 m ; domine Le ponton des trafiquants) ; château d’eau sur pieds (20 m) ; mirador de chasse (4 m) ; … (6) |
| Alarmes | Guet du ponton des trafiquants : une fusée rouge fait partir les bateaux rapides ; Bouées sonar du cordon : tant que leur relais émet, ARGOS entend ce qui nage dans les passes |
| Objectifs | Cabane sur pilotis (prime) |
| Extraction | La cabine du commandant, dans l’épave du Meridian (repaire ; le vaisseau s’y pose) ; Ponton des hydravions (embarquement) ; Gué à marée basse vers Verdant (gué vers l’île voisine) |
| Nuit | La nuit, la marée et la lune commandent : les passes s’ouvrent ou se ferment, les trafiquants chargent au ponton sous leurs lampes et les requins viennent sur le platier. |

## 6. Vérifications

- **Tests** : `tests/isles-level-design-v1.test.mjs` (9 tests). Test existant modifié :
  `tests/isles-bible-suite-world-v1.test.mjs` (18 → 19 lignes `todo` de l'alignement des souterrains, pour l'aven).
- **Navigateur** : `scripts/qa-isles-lot-ac-20261219.mjs` (Chromium sans écran, rendu logiciel), six captures de jour.
  Voir le LISEZMOI du dossier de preuves pour ce que chacune montre et ne montre pas.

## 7. Décisions à confirmer

1. **Repaire de Halcyon Cay.** `ISLES_ARCHIPEL_ZONES_20261128.md` (section 11) dit : « Repaire : aucun ; l'île se quitte à la
   nage ou en bateau. » Le lot en ajoute un, à la demande. Pour garder l'esprit de la fiche, le vaisseau ne s'y pose pas.
   Le document d'origine n'a pas été modifié.
2. **Pas de repère de tampon pour le manoir.** Le manoir est déjà le repère naturel de l'île au même point ; un second
   repère au même endroit ferait doublon. Le fanal de l'embarcadère le remplace.
3. **I-IL-SM-01 sans `lieu`** plutôt que déplacée à Bayou Cross : la chasse se passe dans les bayous.
4. **I-IL-VD-02** : l'étape d'écoute est ajoutée en tête. Une partie sauvegardée en cours de cette mission reprend une
   étape plus tôt ; aucune sauvegarde n'est invalidée.

## 8. Limites et ce qui n'a pas été vérifié

- **La grille n'est pas affichée en jeu.** C'est un contrôle de conception lu par les tests et ce document. Les
  traversées, alarmes et sorties *écrites* nomment ce qui existe dans le monde, sans effet de jeu nouveau : une alarme
  écrite ne déclenche rien par elle-même, l'alerte reste celle des témoins, des zones interdites et des projecteurs.
- **Perchoirs écrits sur un lieu nommé** (toits du manoir, tours de refroidissement, coupole, dôme radar, phares, mâts du
  Meridian, baobab, cyprès) : la hauteur est celle que le tampon ou le repère construit ; que le chasseur puisse y
  monter en jeu n'a pas été essayé.
- **Ports sans plan** : un lieu de terre ajouté à 3.3 ou 13.1 élargirait la terre gardée autour de l'ancre et comblerait
  le bassin du port. Il faudrait des lieux en mer, non faits ici.
- **Îlots** (Navigateur, Brisants, Rocher aux Mouettes, Cendres, Petite Ember) : hors du minimum. La grille sait les lire
  depuis le monde ; aucun contenu ne leur a été ajouté.
- **Hauteur des lieux neufs** : un lieu du monde est posé à l'altitude de l'ancre de sa zone. À 500 m de l'ancre, sur une
  pente, il peut former une terrasse. Les captures montrent des lieux posés sans trou visible, mais seulement six, de jour.
- **Jeu réel non fait** : aucune mission modifiée n'a été jouée de bout en bout ; l'aven n'a pas été visité ; l'entrée des
  chutes n'a pas été empruntée en jeu ; la nuit n'a pas été capturée.
- **Culture yautja** : les textes ajoutés (lectures d'indices, noms de lieux) n'ont pas été passés à la fiche de relecture
  `docs/campagne/culture-yautja/RELECTURE_DES_CREATIONS.md`.
- **Performance** : non mesurée. Le lot ajoute 33 lieux au monde (repères sans tuile compris) et une structure de verticalité sur un tampon.
- La vérification de types complète et la suite de tests complète sont lancées à part.
