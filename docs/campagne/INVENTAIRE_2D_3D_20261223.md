# Inventaire 2D → 3D : guerre de clan, réserve, monde natal

Lecture seule du 23 décembre 2026, branche `claude/spee-meute-1223`. Aucun test, build ni navigateur lancé.
Chemins relatifs à `/home/user/yautja-la-longue-chasse/app/game/` sauf mention. Images : `public/game/…`.
« Actif » = atteignable par les imports depuis `GameClient.tsx`. **[I]** = interprétation proposée, pas un fait du 2D.

## 0. Échelles et contraintes

| Partie | Échelle dans le 2D | Source |
|---|---|---|
| Monde natal | **Explicite : 100 u = 2,3 m, soit 1 u = 0,023 m** | `systems/homeworldGeometryV64.ts:4-10` |
| Réserve, chasse V2/V3 | Non écrite. Gréement du chasseur 132×198 u. À 2,3 m : **86 u/m [I]** | `ReserveHuntFieldV2.tsx:101-102`, `systems/reserveHuntVisualScaleV3.ts:3` |
| Guerre, siège | Couloir abstrait 0–100, aucune unité | `data/clanWarSiegeV1.json` (`field`) |
| Guerre, commandement | Cases 44×28, aucune unité | `data/clanWarCommandV1.json` |
| Combat spatial | Arène de rayon 1500 u, aucune unité | `data/clanShipSpaceBattleV1.json:6` |

Contraintes de SPEE : drapeau `NEXT_PUBLIC_YAUTJA_SPEE==='1'` (`CampaignFrontEnd.tsx:24`) ; un seul rendu et une seule boucle (`spee/World.ts:28`) ;
honneur venant des seuls trophées (`spee/exoTrophies.ts:31,46`) ; aucun nom de franchise dans les textes ; aucun enfant ciblable ;
sauvegardes à clés strictes, plafond 512 Kio (`spee/storage.ts:22`) ; aucune sauvegarde de campagne, de guerre ou de réserve ouverte depuis SPEE.

## 1. Guerre de clan

### 1.1 Ce qui est réellement branché
Entrée `GameClient.tsx:581` → `ClanWarPanelV85.tsx`. Onglets : Carte du front, Mandats du clan, opérations, canyon, composition, dossier,
« L'éclaireur du canyon » (M035), « Passage des Lames Plates » (M037), **« Campagnes de bataille »** (conquête : siège, commandement, action de terrain).
Il n'existe **aucun fichier `warCampaign*` ni `WarDeployment*.tsx`** : le seul déploiement est `systems/clanWarDeploymentV103.ts:13`, actif, qui répartit les garnisons (18 combattants au moins par camp, 300 au plus au total).

Modules morts, à ne pas prendre comme référence : `ClanWarArtGalleryV235.tsx`, `ClanWarRtsMissionPanelV237` à `V242.tsx` (V243 est active),
`data/clanWarAssaultArtV234.json`, `systems/clanWarAssaultArtV234`, `clanWarArtGalleryPresentationV239`, `clanWarEarthMetricV127`, `useGeneratedWarCatalogV102`, `spaceBoardingV216.ts`.

### 1.2 Lieux

**Siège** (`data/clanWarSiegeV1.json`, simulation `systems/clanWarSiegeV1.ts:235,313,482,650`, dessin `ClanWarSiegeV1.tsx`). C'est le lieu le plus complet à bâtir.
- Axe : camp 4 → zone de tir 30 → mur 58 → donjon 92. Trois voies parallèles.

| Voie | Barrière | PV | Tireurs | Désarmés présents |
|---|---|---|---|---|
| Rempart nord | Mur d'enceinte | 300 | 3 | 0–2 |
| Grande porte | Porte de forge | 460 | 2 | 0–1 |
| Faille des chenils | Grille | 150 | 1 | 2–4 |

- Aspect : crépuscule brun `#1c1714 → #3b2a20 → #221a15`, crêtes `#2b211b`, sol des voies `#3a2c22`, zone de tir teintée rouille.
  Camp : 3 tentes de peau `#5d4a37`, fanion `#c9eb93` sur hampe `#b89772`. Rempart en assises `#4c372d`, barrière `#8f7450` virant à `#c0603c` abîmée.
  Donjon `#3d2d24` à merlons `#56402f`, vasque `#7c5b3b`, flamme `#ef9a4a` qui devient verte `#c9eb93` à la victoire. Tireurs `#e0703c`.

**Champ de commandement** (`data/clanWarCommandV1.json`, `systems/clanWarCommandV1.ts:279-328,721`, couleurs `ClanWarCommandV1.tsx:35-36`).
- 44×28 cases ; deux crêtes rocheuses à 36 % et 64 % de la largeur, épaisseur 2, trois passages de 3 cases ; 10 taches de couvert, 5 hauteurs ; terrain tiré d'une graine.
- Objectifs : Camp de guerre, Pierre de guet, Balise de crête, Fosse aux trophées, Bivouac rival. Prise : rayon 2,4 cases, 12 s.
- Couleurs : ouvert `#3b3327`, couvert `#2e3c29`, hauteur `#5c4b35`, goulet `#4b3d2c`, roche `#1d1916`, alliés `#c9eb93`, rivaux `#e0703c`, neutre `#d8b888`.

**Canyon des Lames Plates** (`systems/clanWarCanyonPathM037.ts:1`) : longueur 6→96, rampe ouest à 20, escalier est à 86, deux niveaux, pont rompu entre 48 et 56, signes à 34 et 72, postes à 34, 52 et 72. Trajet CON-T02 → CON-T09.

**Mondes du front** (`clanWarBibleV6Source.json`, `clanWarV85Source.json`, à la racine de `app/game`, pas dans `data/`) :
Korthas (36 territoires, 6 régions, 70 liaisons), Vesh-Kar (24, cratères de cendre), Namarra (28, canopée), Oruun (30, archipel), Sahr-Keth (24, glaciers), Ilyss (32, ruines et anneaux orbitaux).

| Région de Korthas | Terrain | Défense | Territoires |
|---|---|---|---|
| Crêtes des Deux Échos | Basalte élevé, deux corniches opposées | 15 % | Débarcadère du Premier Écho, Escalier des Lames, Corniche à Deux Vents, Sommet de l'Œil Fendu, Faille du Guide, Passage du Hurlement |
| Bassins de Verre Noir | Dépression, eau chaude, conduites, vapeur | 5 % | Citerne des Trois Reflets, Conduite Dormante, Bassin Fendu, Tour de Vapeur, Pont des Filtres, Source sous la Roche |
| Canopée des Piliers Brisés | Jungle verticale, trois hauteurs de marche | 10 % | Pied des Piliers, Passerelle Cassée, Nid de Guet, Racines Étranglées, Cime des Signaux, Chute des Cordages |
| Marais des Noms Perdus | Pilotis, îlots, chenaux | 10 % | Ponton des Retours, Îlot des Lanternes, Chenal du Silencieux, Digue aux Marques, Maison des Pêcheurs, Seuil des Eaux Rouges |
| Couronne des Forges Froides | Vestiges industriels, portes lourdes, rails | 20 % | Cour des Pièces, Forge Éteinte, Rails de la Charge, Porte des Chaînes, Atelier des Masques, Réserve Scellée |
| Plaines du Dernier Seuil | Terrain ouvert, anciennes portes | 0 % | Plaine des Trois Ombres, Colonnes Couchées, Couloir du Défi, Poste des Porteurs, Portail de la Coalition, Champ du Dernier Appel |

Douze cartes (cases) : Corniches opposées 32×24, Conduites de Verre Noir 30×26, Trois Cratères 36×28, Relais sous les Cendres 28×28, Canopée coupée 34×30, Gué des Deux Pistes 32×24,
Quais de la Marée Haute 36×24, Île aux Deux Feux 30×30, Faille aux Reflets 32×28, Galeries de Chaleur 28×26, Portes superposées 34×32, Anneau des Coques 38×22.
Dix-huit constructions : poste de veille, abri de relève, cache logistique, atelier d'ancrage, balise de route, plateforme de tir, seuil renforcé, pont de cordes, quai léger, aire de montures,
poste de soin, relais de signaux, écran de confinement, emplacement de duel, station d'écoute, dépôt de retour, anneau de treuils, plateforme d'escale.

**Espace** (`data/clanShipSpaceBattleV1.json`, `systems/clanShipSpaceBattleV1.ts`, dessin `ClanShipSpaceBattleV1.tsx:472`) : rayon 1500, ennemi à 880, fenêtre 300 s, champ de débris tiré d'une graine. Fond `#14202a → #07090c`, débris `#6b5a48 / #2b241e`.

**Salle du conseil** (`clan-ship/interiors/conseil-v1.webp`) : vaste halle de bronze, sol métallique sombre et mouillé, 7 niches ogivales ambre, barres cyan verticales sur les piliers, galeries en gradins, nervures en crocs, grand disque suspendu portant une carte d'étoiles aux orbites de bronze.
La table du conseil est un ovale de bronze à la même carte, au moins 5 pieds courbes, lumières cyan. Le râtelier est une ogive de bronze : 3 lances, 1 masque, 2 disques lancés.

### 1.3 Figures
- **Unités** (`data/clanWarUnitSprites.json`, planches `p0-sprites-20261113/units/u01-u06.png` … `u25-u30.png`) : adultes à peau fauve tachetée, dreads noires, visage le plus souvent nu, harnais croisé de cuir brun, ceinture à anneau, pagne, tibias bandés, pieds nus.

| Unités | Ce qui les distingue à l'image |
|---|---|
| U02 Éclaireur, U03 Veilleurs de marais | masque relevé et lunette de poignet ; cape de mousse et lance |
| U07 Lanciers, U08 Duelliste, U09 Disque | haute lance à une pointe ; longues lames de poignet ; disque rond |
| U10 Boucliers de forge, U11 Combistick | haut bouclier en amande et épaulières étagées ; bâton à deux pointes |
| U12 Grimpeurs, U13 Speargun, U14 Plasma | corde et grappin ; long fusil à harpon ; canon d'épaule à lentille bleue |
| U15 Filets, U16 Piégeurs, U17 Extraction | pistolet et filet ; piège à mâchoires ; brancard plié |
| U18 Soigneur, U20 Artisans, U21 Montures | tablier et fiole ambre ; tablier, clé et tambour ; peaux de selle et corde |
| U22 Chien, U23 Réserve, U24 Givre | chaîne ; jupe de mousse et longue-vue ; fourrure blanche |
| U26 Briseurs, U27 Quarantaine, U30 Ancien | armure lourde masquée à deux griffes ; masque vert et bidon ambre ; ceinture de défenses et bâton |

- **Onze clans adverses** (`data/clanWarConquestV1.json`, `clans`) :

| Clan | Chef | Sceau |
|---|---|---|
| Super Predators (nom à changer dans SPEE) | Harek | disque d'os à trois entailles |
| Maisons des Braises | Thar-Vosk | braise dans un anneau de fer |
| Peuple des Citernes | Saarvek | citerne traversée d'une lance |
| Gardiens des Hautes Branches | Ulkan-Rey | trois branches autour d'un croc |
| Veilleurs des Eaux Calmes | Moru-Kith | cercle d'eau barré d'une lame |
| Veilleurs des Crêtes | Ghesh'tal | éclair sur crête à trois pointes |
| Maisons du Rivage | Drun'akh | vertèbre sur une vague |
| Artisans de la Roche Chaude | Kesh-Ithor | marteau sur source chaude |
| Maisons du Givre | Vohl-Taar | couronne de glace à six pointes |
| Conservateurs des Anciennes Pierres | Irrek-Mah | pierre gravée cerclée d'os |
| Gardiens du Confinement | Zhaun-Tek | cage à quatre lames croisées |

- **Navires** : Lame de chasse (joueur, coque étroite, deux lances de proue, batterie dorsale ; coque 100, bouclier 90, énergie 100, vitesse 260), Rôdeur Épine (trois éperons ; 110/45), Barge écorcheuse (mâchoires ; 220/60, aborde), Frégate Braise (croissant ; 170/90).
- **Constructions vues** : graphite sombre, sangles de bronze, trois lampes ambre. `clan-war/v236/terrain/` : tour sur 4 pieds évasés avec auvent (s01), plateforme à mur arrière et garde-corps (s06), porte en arche à socles étagés (s07), chacune intacte et détruite.
- **Décor** : `clan-war/v234/terrain/` (pont de pierre à rails, falaise de basalte, tronc, fougères enroulées, plante cyan, flèche, souche, rocher) ; `clan-war/v235/ground/` (glace bleu pâle, crête fauve, pont métallique gris, volcan brun) ; `p0-sprites-20261113/props/` (barrière, balise nervurée ambre, caisses, relais à antenne en Y).

### 1.4 Règles
- **Siège** : pas de 0,1 s, 330 s. Escouades : lanciers 4×32 PV, boucliers 4×40, combistick 3×36, réserve 4×28. Quatre groupes de renfort de 3, 4, 3 et 4 adultes, 4, 22, 42 et 62 s **après la première brèche** (`systems/clanWarSiegeV1.ts:505-511`), puis 3 gardiens du brasier à 42 PV.
  Barrage : 2 charges de 140. Vue thermique : 24 s, recharge 10 s. Camouflage : 100, −7/s, tombe au corps à corps. Au plus 3 groupes de renfort vivants sur tout le champ. Déroute à 25 %. Prise du brasier : 10 s. Phases approche → brèche → donjon → fin.
  Code : désarmés, jeunes et gardiens des chenils jamais tirés ; rendu épargné ; la retraite emporte les morts.
- **Commandement** : 540 s. Victoire à 3 objectifs de terrain tenus ou sans rivaux ; défaite par camp perdu, groupe perdu ou temps. IA tenir, sonde, flanc, contre-attaque. Laisser une escouade sur le champ est un déshonneur.
- **Conquête** : 4 ou 6 régions, 24 ou 36 territoires, 2 à 4 points par région. Région à 100 % verrouillée ; une défaite rouvre 1 point ; toutes les régions hors capitale tenues → duel du chef → victoire. Aucun gain dans la sauvegarde de campagne.
- **Espace** : plasma 5 dégâts, lances 26 à 190 u, analyse 640 u, grappin 150 u pendant 3,5 s, saut de repli 3 s. Capsules et coques inertes jamais cibles ; 3 marques refusent la victoire.
- **Sauvegardes, à ne pas toucher** : `yautja.clan-war.v85.free.v1` (`systems/clanWarV85.ts:33`, lecteur strict `:483`), `yautja.clan-war.v96.planet.<id>.free.v1` (`:43`), `yautja.clan-war.conquest.v1.<clan>` (`systems/clanWarConquestV1.ts:119,283`) ; dans la partie : `warConquestR2M037`, `warNarrativeR2M035`, `warReturnR2M047`.
- **Dialogues et quêtes** : M035 (13 étapes, poursuivre ou protéger), M037 (passage), M047 (Passe des Cendres : rebâtir le pont ou escorter les blessés). Bible : `docs/campagne/BIBLE_DE_CAMPAGNE.md:397,658,1408,2587,2741`.
- **Sons** : aucun appel sonore trouvé dans le siège, le commandement et le combat spatial. Tout son 3D sera un ajout [I].

## 2. Réserve

### 2.1 Quatre systèmes actifs
| Système | Fichiers | Clé | Rôle |
|---|---|---|---|
| **Chasse de réserve** (boucle moderne) | `ReserveHuntCommandV1.tsx`, `ReserveHuntFieldV2.tsx`, `systems/reserveHuntV1.ts:142,498`, `reserveHuntWorldsV2.ts:199,292,378,468,559`, `reserveHuntExpanseV3.ts` | `reserveHuntV1` | acheter ou capturer, larguer, chasser, extraire |
| Réserve latérale | `GameReserveV66.tsx`, `systems/gameReserveV66.ts:241,356`, `gameReserveExpeditionV107/V108/V109.ts`, `gameReserveGrandHunt*.ts` | `gameReserveV66` | survivants qui réparent un vaisseau |
| Relevé | `systems/reserveSurvey.ts` | `reserveSurvey` | Dorsale d'ardoise, Moraine du silence |
| Capture vivante | `systems/reserveCaptureExpeditionV2.ts`, `reserveCaptureIntakeV2.ts` | mêmes noms | prises vivantes vers la soute |

Lecture stricte dans `save.ts:110-115,500,1817-1823`.

### 2.2 Lieux de la chasse
Chaque monde compte 7 scènes reliées **en boucles**, pas en ligne ; les liaisons exactes suivent les tableaux. Portails de rayon 72, certains à pied seulement.
La version V3 active agrandit x×2,4 et y×2,2 (carrefours), ×1,8 (ceintures) ou ×1 (passages), sans agrandir les corps. Mètres à 86 u/m [I].

**Vharuun**

| Scène | Mode | V2 (u) | V3 active (u) | V3 en mètres | Couverts / passages |
|---|---|---|---|---|---|
| Aiguade de dépose | carrefour | 940×700 | 2256×1540 | 26×18 | 11 / 2 |
| Galerie des racines | passage | 1560×240 | 3744×240 | 44×3 | 0 / 2 |
| Plaine inondée | ceinture | 1680×560 | 4032×1008 | 47×12 | 15 / 3 |
| Confluence des pierres | carrefour | 1080×830 | 2592×1826 | 30×21 | 11 / 4 |
| Traverse des figuiers | passage | 1820×240 | 4368×240 | 51×3 | 0 / 2 |
| Cercle de rabattage | ceinture | 1740×650 | 4176×1170 | 49×14 | 16 / 3 |
| Bassin de la balise | carrefour | 1160×900 | 2784×1980 | 32×23 | 12 / 2 |

**Avar’Kesh**

| Scène | Mode | V2 (u) | V3 active (u) | V3 en mètres | Couverts / passages |
|---|---|---|---|---|---|
| Perchoir de retour | carrefour | 780×950 | 1872×2090 | 22×24 | 11 / 2 |
| Ramure fendue | passage | 1880×240 | 4512×240 | 52×3 | 0 / 2 |
| Sous-bois des colosses | ceinture | 1740×680 | 4176×1224 | 49×14 | 15 / 4 |
| Couronnes jointes | carrefour | 1060×920 | 2544×2024 | 30×24 | 10 / 3 |
| Ponts de lianes | passage | 1960×240 | 4704×240 | 55×3 | 0 / 2 |
| Parvis du charnier | ceinture | 1500×740 | 3600×1332 | 42×15 | 15 / 3 |
| Nid du grand arbre | carrefour | 860×1080 | 2064×2376 | 24×28 | 12 / 2 |

**Khar-Duun**

| Scène | Mode | V2 (u) | V3 active (u) | V3 en mètres | Couverts / passages |
|---|---|---|---|---|---|
| Fosse des nacelles | carrefour | 1250×650 | 3000×1430 | 35×17 | 12 / 2 |
| Corniche du vent | passage | 1840×240 | 4416×240 | 51×3 | 0 / 2 |
| Couloir des éperons | ceinture | 2100×480 | 5040×864 | 59×10 | 15 / 3 |
| Carrefour du monolithe | carrefour | 1300×780 | 3120×1716 | 36×20 | 13 / 5 |
| Galerie des scories | passage | 1620×240 | 3888×240 | 45×3 | 0 / 2 |
| Carrière des éclats | ceinture | 1840×620 | 4416×1116 | 51×13 | 14 / 4 |
| Cirque de l’antenne | carrefour | 1120×840 | 2688×1848 | 31×21 | 13 / 2 |

**Iskhel**

| Scène | Mode | V2 (u) | V3 active (u) | V3 en mètres | Couverts / passages |
|---|---|---|---|---|---|
| Delta des balises | carrefour | 980×900 | 2352×1980 | 27×23 | 11 / 2 |
| Faille du givre | passage | 1700×240 | 4080×240 | 47×3 | 0 / 2 |
| Épave gelée | ceinture | 1620×720 | 3888×1296 | 45×15 | 16 / 3 |
| Lac de verre noir | carrefour | 1180×920 | 2832×2024 | 33×24 | 10 / 4 |
| Conduit des mineurs | passage | 1450×240 | 3480×240 | 40×3 | 0 / 2 |
| Champ de forage | ceinture | 1920×650 | 4608×1170 | 54×14 | 16 / 3 |
| Col du dernier feu | carrefour | 900×980 | 2160×2156 | 25×25 | 12 / 2 |

**Liaisons entre scènes** (portails)

- Vharuun : Aiguade de dépose → Galerie des racines, Plaine inondée ; Galerie des racines → Aiguade de dépose, Plaine inondée ; Plaine inondée → Galerie des racines, Aiguade de dépose, Confluence des pierres ; Confluence des pierres → Plaine inondée, Traverse des figuiers, Cercle de rabattage, Bassin de la balise ; Traverse des figuiers → Confluence des pierres, Cercle de rabattage ; Cercle de rabattage → Traverse des figuiers, Confluence des pierres, Bassin de la balise ; Bassin de la balise → Cercle de rabattage, Confluence des pierres.
- Avar’Kesh : Perchoir de retour → Ramure fendue, Sous-bois des colosses ; Ramure fendue → Perchoir de retour, Sous-bois des colosses ; Sous-bois des colosses → Ramure fendue, Perchoir de retour, Couronnes jointes, Parvis du charnier ; Couronnes jointes → Sous-bois des colosses, Ponts de lianes, Nid du grand arbre ; Ponts de lianes → Couronnes jointes, Parvis du charnier ; Parvis du charnier → Ponts de lianes, Sous-bois des colosses, Nid du grand arbre ; Nid du grand arbre → Parvis du charnier, Couronnes jointes.
- Khar-Duun : Fosse des nacelles → Corniche du vent, Carrefour du monolithe ; Corniche du vent → Fosse des nacelles, Couloir des éperons ; Couloir des éperons → Corniche du vent, Carrefour du monolithe, Carrière des éclats ; Carrefour du monolithe → Fosse des nacelles, Couloir des éperons, Galerie des scories, Carrière des éclats, Cirque de l’antenne ; Galerie des scories → Carrefour du monolithe, Carrière des éclats ; Carrière des éclats → Galerie des scories, Carrefour du monolithe, Couloir des éperons, Cirque de l’antenne ; Cirque de l’antenne → Carrière des éclats, Carrefour du monolithe.
- Iskhel : Delta des balises → Faille du givre, Lac de verre noir ; Faille du givre → Delta des balises, Épave gelée ; Épave gelée → Faille du givre, Lac de verre noir, Col du dernier feu ; Lac de verre noir → Delta des balises, Épave gelée, Conduit des mineurs, Champ de forage ; Conduit des mineurs → Lac de verre noir, Champ de forage ; Champ de forage → Conduit des mineurs, Lac de verre noir, Col du dernier feu ; Col du dernier feu → Champ de forage, Épave gelée.

**Points de jeu**

- Vharuun : arrivée au rayon 92 en (180, 530) de l'Aiguade ; fuite des proies au rayon 88 en (975, 740) du Bassin (coordonnées V2). Dépôts : clairière basse (400, 520), pierres levées (640, 600), berge orientale (1350, 410).
- Repères de Vharuun : pierre dressée à idole, bande d'eau centrale, trois pierres levées, deux palissades, débris du relais.
- Perchoirs à 126–172 u, soit 1,5–2 m à 86 u/m ; passage par la canopée et attaque plongeante (`systems/reserveHuntHabitatWorldsV1.ts`, `V2.ts`).

| Monde | Sol / ambiance | Fond, décrit d'après l'image |
|---|---|---|
| Vharuun | `#293d30` / `#0c2524` | `assets/v2/environments/jungle/layers/far-lake.webp` : jungle bleu nuit, arbres géants à lianes, lune, pitons karstiques, lac avec île-temple, quelques feux orange, sentier dallé |
| Avar'Kesh | `#30413b` / `#172326` | jungle-depth-v4 : aube verte brumeuse, lune énorme, porte de pierre à gauche, pont de corde, pontons et abri de pierre, arbre géant à échafaudage |
| Khar-Duun | `#564536` / `#35291f` | desert-depth-v8 : désert orange, deux soleils pâles, arches percées, tours en treillis, dômes nervurés à demi enfouis, colonnes |
| Iskhel | `#4c626b` / `#1e3341` | ice-depth-v4 : caverne de glace bleue, planète violette, aurore vert-violet, colonnes de cristal, portiques de mine rouillés, cascades gelées |

Décors `assets/v19/biome-decor/{jungle,desert,ice}/` : mur de racines, idole moussue, idole tombée, palissade à filet, roseaux, fleur rouge, capsule à feu rouge, arche de racines, plateforme de canopée ; lames d'obsidienne à veines orange, conteneurs hexagonaux enfouis, corniche, arche érodée, dalle de verre noir, portique rouillé ; pilier de glace à machine, conteneur gelé, foreuse jaune à feux rouges, pont de cristal, balise à œil cyan.

**Réserve latérale, mêmes mondes, autre plan** : 3 secteurs (V1), 8 secteurs sur 12 800 u, puis grandes traques de 12 secteurs de 1600 u (19 200 u), 24 adultes, 6 groupes, 6 vaisseaux, 6 relevés, 15 dangers.
- Vharuun : Jungle des Parachutes, Lisière de la Foreuse, Camp des Trophées, Crête des Balises, Bassin des Racines, Serres Renversées, Carrière des Échos, Quai des Brumes, Lagune des Épaves, Arches Étranglées, Pépinière Noyée, Promontoire du Signal.
- Avar'Kesh : Grève des Exilés, Canopée des Guetteurs, Écluses Envahies, Fonderie des Lianes, Ravin des Fougères, Antennes Brisées, Voûte des Racines, Débarcadère des Cendres, Temple Englouti, Palissade des Évadés, Gué des Racines, Plate-forme d'Exil.
- Khar-Duun : Débarcadère Sec, Gorges des Deux Rives, Corniche Vitrifiée, Chantier des Arches, Oued des Plaques, Rempart des Caravanes, Ravin des Crêtes, Terminal des Sables, Mines Effondrées, Défilé des Vents, Plateau de Verre, Porte des Dunes.
- Iskhel : Halte Boréale, Terrasses du Givre, Passage Crevassé, Galerie Bleue, Épave Congelée, Mine Blanche, Voûte des Aiguilles, Refuge Astral, Lac de Verre Noir, Forage Abandonné, Cirque des Balises, Col du Dernier Feu.

**Vaisseau** `ships/v14/game-preserve-ship.webp` : coque en amande vert sombre et noir, nez pointu, grande verrière lenticulaire, rangées d'écailles dorsales, nervures latérales, 4 nacelles cylindriques à anneaux cyan, petite dérive ventrale.

### 2.3 Figures
Proies (`systems/reserveHuntCatalogueV1.ts:66-116`) :

| Proie | PV / vitesse / dégâts / portée | Prix (marques) |
|---|---|---|
| Sere Voss | 70 / 58 / 5 / 300 | 110 |
| Marek Toll | 85 / 52 / 6 / 320 | 130 |
| Ilya Rhen, tir lointain | 65 / 48 / 8 / 430 | 160 |
| Oren Kest | 75 / 64 / 5 / 280 | 120 |
| Spectre d'ambre | 130 / 77 / 11 | 240 |
| Croc d'obsidienne | 95 / 94 / 8 | 190 |
| Griffe d'ardoise | 165 / 61 / 13 | 280 |
| Spectre du déclin | 145 / 71 / 12 | 260 |
| Khar'Vek, maître-filet | 150 / 64 / 10 / 250 | 330 |
| Vek'Thaar, traqueur | 175 / 79 / 12 / 280 | 380 |

Faune native : Croc d'obsidienne (Vharuun, Khar-Duun), Spectre d'ambre (Avar'Kesh), Griffe d'ardoise (Iskhel).
Aspect (`sprites/v7/enemies/`) : tenues rouge-brun, olive et sable à capuche ; maître-filet vert et rouge à roue dorsale ; traqueur gris sombre à lames ; Spectre d'ambre couleur os à griffes rouges ; Croc sombre à échine épineuse, quadrupède ; Griffe blanche et bleue, hérissée.
Réserve latérale : Veyra (cheffe), Marek (technique), Solen (tir), Oren (vétéran), Nara, Kess, Toren, Ira, puis Ilye, Darek, Sava, Lem, Neme, Rahel, Varo, Eira. Tous adultes.

### 2.4 Règles
- **Chasse** : rang Elite et vaisseau personnel. Doctrine clan, guerre ou libre ; avance 0, 15, 30 ou 60 s ; dépôt proche, centre ou loin ; 2 acolytes au plus, un chien, une monture. Coût 40 + 12 × place + avance/3 marques.
  Largage : parachute 150, capsule 132, lourd 168 pas à 30 Hz. Marche 220 u/s, monture 285, saut 420, gravité 980, esquive 9 pas, fuite des proies au bout de 480 s, analyse 180 pas (`systems/reserveHuntSimulationV2.ts:58`).
  Capturer, tuer ou laisser fuir, puis extraction et bilan. 16 places en stase, chargement ≤ 12. La doctrine de clan interdit la proie désarmée et la proie de son peuple. Aucune marque gagnée : seulement des captifs.
- **Latérale** : les humains réunissent 2 pièces, réparent un vaisseau, décollent après 900 pas à 60 Hz. Le chasseur prend, sabote, vide les caches, fait les relevés, revient à x = 115. « Aucun rite, rang ou équipement n'est accordé. »
- **Sons** : signaux synthétiques de largage (`systems/reserveHuntDeploymentAudioV1.ts:14-60`). Bible : `docs/campagne/BIBLE_DE_CAMPAGNE.md:1218`.

## 3. Monde natal

### 3.1 Ce qui est branché
Entrées `GameClient.tsx:568` (expédition), `586` (cité), `601` (régions), `603`, `604`, `606` (chasse régionale). Plan actif : `systems/homeworldWorldV77.ts:36-60,148`.
**Morts** : `HomeworldCityScene.tsx`, `HomeworldArchitectureV75.tsx`, `HomeworldExteriorDecorV76.tsx`, `HomeworldOutskirtsV71.tsx`, `HomeworldPopulationV68`, `HomeworldEcotonesV90`, `HomeworldRegionConnectionsV72.tsx`, `HomeworldRouteGuideV98/V109`, `HomeworldWayfindingV75.tsx`, `HomeworldSpatialCodex.tsx`, `HomeworldElementCodex`, `HomeworldArchivePlaqueWorldV109`, tous les `systems/homeworld*Codex*`, `homeworldCivicArchitectureV80`, `homeworldUrbanNavigationV78`, `homeworldPlacementGrammarV81`.
La carte `homeworld/v77/reference/homeworld-macro-layout-latest.png` ne sert qu'au codex.

### 3.2 Cité
Monde 10 400×6400 u = **239×147 m**, six niveaux : Cité haute 0 ; Terrasse du Conseil +12,0 m ; Acropole +24,8 m ; Rue descendante −8,3 m ; Galeries basses −16,6 m ; Ateliers −24,8 m.
Marche 330 u/s, soit 7,6 m/s ; course ×1,8 (`systems/homeworldCity.ts:191`). Porte minimale 80×128 u, soit 1,84×2,94 m.

| Liaison | Départ → arrivée (u) | Durée |
|---|---|---|
| Escalier du Conseil 0 → +1 | (4500, 2900) → (4500, 2720) | 8 s |
| Degré de l'acropole +1 → +2 | (4880, 2110) → (4880, 1610) | 12 s |
| Ascenseur des délégations 0 → +1 | (3250, 2350) | 5 s |
| Descente des bas-quartiers 0 → −1A | (3980, 3500) → (3980, 3940) | 11 s |
| Degré des galeries −1A → −1B | (4860, 3810) → (4860, 3990) | 7 s |
| Rampe des ateliers −1A → −1C | (2960, 4840) → (2960, 5040) | 10 s |
| Rampe de maintenance −1C → −1B | (3230, 3930) → (3680, 3930) | 6 s |

| Quartier | Niveau | Coin (m) | Taille (m) | Couleur |
|---|---|---|---|---|
| Port des Chasses | 0 | **153,6 ; 56,7** (4,1 + 149,5) | 25×29 | `#dfb078` |
| Marché des Clans | 0 | 24 ; 51 | 37×30 | `#9ec9bd` |
| Forges Profondes | 0 | 54 ; 51 | 35×30 | `#ef925b` |
| Esplanade des Trophées | 0 | 11 ; 34 | 29×26 | `#d9c28a` |
| Terrasses des Chasseurs | 0 | 35 ; 26 | 36×29 | `#a8c98a` |
| Domaine des Clans | 0 | 64 ; 29 | 31×29 | `#8bbaca` |
| Maison de la Mémoire | 0 | 11 ; 8 | 31×31 | `#99cbd1` |
| Grandes Arènes | 0 | 36 ; 6 | 35×30 | `#d59b8e` |
| Promenade des remparts | 0 | 118 ; 28 | 24×64 | `#91c5bb` |
| Temple des Rites | +1 | 64 ; 6 | 31×29 | `#c5b6db` |
| Bastion des gardiens | +1 | 89 ; 31 | 28×28 | `#c3b8b0` |
| Citadelle du Trône | +2 | 87 ; 5 | 31×31 | `#e2c56a` |
| Sous-Cité | −1B | 83 ; 59 | 33×27 | `#a494ce` |
| Ateliers des convois | −1C | 25 ; 82 | 55×34 | `#dca574` |

Aire d'atterrissage 23×17,5 m. Table des bâtiments en **annexe A** : 19 civiques et 24 résidences, tous visitables, zones intérieures nommées (`systems/homeworldInteriorsV64.ts`, `data/homeworldInteriorEnvelopesV64.json`, `data/homeworldResidencesV64.json`).

**Images clés** (`public/game/homeworld/`)
- `v81/royal-pyramid-front` : pyramide noire à degrés et flèches, lumières ambre rasantes, longue bannière rouge à glyphe d'or, deux statues à dreads encadrant la porte. Palais : 25,3×16,1 m, 16,2 m de haut.
- `v81/council-hall-left` : aile en L, statues cornues, bannières rouges. Emprise 19,6×11,5 m, 9,9 m de haut.
- `v81/prime-sky` : ciel orange, **trois soleils**. `distant-city-terraces` : terrasses de basalte, statues géantes de chasseurs, ponts, lave. `basalt-city-foundation` : colonnes de basalte, lueur de lave sous tablier métallique. `spaceport-gantry` : grue tripode, ailettes en dreads, griffe.
- `v75`, `v76/architecture/*` : pierre grise à liseré d'or, arches en défenses, portes trapézoïdales à lampes ambre. Arènes : deux défenses géantes et emblème rond. Bastion : deux tourelles cornues. Contrôle des quais : toits relevés, écrans cyan. Marché : auvents rouges. Vigie : fentes cyan. Mausolée : ogive. Refuge : voûte nervurée. Atelier : deux baies et cheminées.
- `v72/civic-identity-atlas.png` : dojo à cornes et bannières rouges, armurerie au disque, ziggourat de la mémoire à bande cyan, forge à deux cheminées, maison de soins au croissant cyan.
- **Remplacement au rendu** (`systems/homeworldCityArtV1.ts`, appelé par `HomeworldWorldSceneV77:64`) : le Conseil prend `city-v1/council-hall.webp` (largeur ×0,78), les maisons v64 prennent `residence-{vault,tower,tiered,forge}.webp`. Basalte sombre, nervures de bronze, fentes ambre, bannières rouges à glyphes d'or : voûte en berceau ; tour de 3 étages à toit penché et balcon ; petite ziggourat à défenses et cordes rouges ; forge à cheminée, tuyau, enclume et lances.
- `city-v1/lava-skiff` : longue barge de basalte et bronze.

### 3.3 Figures et enquête
Six organisations, douze personnages avec réplique (`systems/homeworld.ts:83,91-103`) : Officier des quais, Artisane du marché, Maîtresse des parures, Témoin des galeries, Héraut des prises, Instructeur des terrasses, Soigneuse des délégations, Capitaine des Enforcers, Conservatrice des marques, Intendant des arènes, Gardienne des rites, Roi de la Chasse.
Trois preuves (`:105`) : trophée suspect, registre de la mémoire, témoignage de la Sous-Cité. Choix du témoin : protéger, restituer, enquêter. Puis audience du roi.
Cinq actes (`:128`, `data/homeworldCampaignActsV1.json`) : Le Trophée impossible, Les Réserves silencieuses, Le Sang falsifié, Le Trône fracturé, La Dernière Chasse.
Population : 42 habitants de cité, 56 de village, 444 figurants (`homeworldNpcCastV84`), noms dans `data/homeworldResidentNames.json`. Missions : `systems/homeworldNpcMissionsV66.ts`, `homeworldContractsV68.ts:61-76`.
Clés : `SaveGame.homeworld` (`systems/homeworld.ts:181`), `homeworldRegionV68` (`systems/homeworldRegionsV68.ts:439,478`), `homeworldPassageV67`, `bloodedTempleV174`.
Sons : boucle `homeworld-city` synthétisée, vent sur basalte, rumeur de foule, coups de forge (`sound.ts:1605-1709`).

### 3.4 Dix régions
Village 8600×4000 u = 198×92 m, 12 bâtiments, 12 habitants dont **2 apprentis, jamais ciblables** (`systems/homeworldRegionsV68.ts:145-171`). Boucle : guide → 3 traces → observer la bête 90 pas → épreuve (2 esquives, 3 touches), protection (2 balises) ou cache → rapport. Aucun trophée.
Chasse régionale distincte (`data/homeworldRegionHuntV1.json`) : 7 ou 8 segments, 3 dangers, 2 faunes, un Alpha et son trophée (crâne, corne, mandibule ou vertèbre selon la région).

| Région | Village, guide | Image `regions/<id>-backdrop.png` | Alpha |
|---|---|---|---|
| Marches de Cendre `#da9a60` | Halte des Porte-Cendres, Rha'tek | plaine brune, mesa rougeoyante | Brouteur cuirassé des Marches |
| Désert de Verre `#dbb979` | Village des Citernes, Vek'shan | dunes orange, arches géantes | Fouisseur du Verre |
| Jungle des Piliers `#83ba79` | Terrasses des Hautes Branches, Sha'ra | brume verte, piliers et ponts de corde | Traqueur des Piliers, hexapode |
| Marais Luminescents `#6cd3b3` | Veillée des Racines, Nesh'ra | lac sarcelle, arches de racines, aqueduc | Rôdeur des Rides |
| Chaîne des Orages `#a7b9d2` | Refuge des Trois Vents, Vhar'ko | pics gris-bleu et ponts | Planeur cuirassé |
| Côte des Léviathans `#68b5cb` | Port des Marées Longues, Tor'na | falaises, côtes géantes courbées | Léviathan des hauts-fonds |
| Grottes Thermiques `#ed9562` | Enclave des Forges Basses, Kha'ru | brume orange, temple sous voûte | Écumeur des Fumerolles |
| Couronne Froide `#b5dae0` | Halte des Hautes Neiges, Ish'ta | pics bleus, cascades gelées, viaduc | Alpha de la Couronne (la Brute du givre est un gardien, pas l'Alpha) |
| Ruines de la Première Cité `#c2aa7d` | Camp des Archives Scellées, Osh'ren | tours brisées sépia, côtes | Lion des Stèles |
| Réserve Interdite `#bd78b6` | Poste des Gardiens de Réserve, Tha'vek | jungle violette, pylônes, mur | Colosse du Confinement |

Noms exacts des Alphas et trophées : Alpha de la Couronne (Crâne de l’Alpha de la Couronne) ; Brouteur cuirassé des Marches (Corne du Brouteur cuirassé) ; Fouisseur du Verre (Anneau mandibulaire du Fouisseur) ; Traqueur des Piliers (Double mandibule du Traqueur des Piliers) ; Rôdeur des Rides (Double mâchoire du Rôdeur des Rides) ; Planeur cuirassé (Vertèbre caudale du Planeur cuirassé) ; Léviathan des hauts-fonds (Vertèbre du Léviathan des hauts-fonds) ; Écumeur des Fumerolles (Nageoire basaltique de l’Écumeur) ; Lion des Stèles (Cœur minéralisé du Lion des Stèles) ; Colosse du Confinement (Noyau symbiotique du Colosse du Confinement).

Monde ouvert actif : 96 000×72 000 u = 2,2×1,66 km, capitale en (48 000, 31 200), rayon 1400 (`systems/homeworldTerrainV231.ts`). Relais propre à chaque région : `homeworld/traversal-v232/*-waystation.webp`.

**Faune V77** (`systems/homeworldFaunaV77.ts:30-39`, immobile, sans combat) : rhinocéros cuirassé 3,6 m (plaques brun-rouge, casque de corne, 2 défenses nasales) aux Marches ; quadrupède noir de type sanglier à ailes turquoise veinées, 3,0 m, dans la Jungle ; bête voûtée fauve à crête et 2 énormes défenses annelées, 3,5 m, au Marais ; vouivre rayée orange, jaune et noir à queue de braise, 3,1 m, aux Grottes.

### 3.5 Temple
`systems/bloodedTempleV174.ts:8-17`, `TempleArenaV205.tsx`. Six salles : Descente des Contrepoids, Galerie des Coques, Puits de Résine, Chambre de Confinement, Nef de la Reine, Sas de Purge. Chacune fait 6 colonnes × 2 rangs, murs `#0b1210 → #1d2a24`, vasque, levier au sol, cloison de bronze rouillé dans un cadre de pierre, glyphes de traits.
Trio joueur, pisteur (Saar ou Yena), garde (Vek ou Tov). Créature : charge → garder, balayage → esquiver, puis signal et frappe ; 2 coups par créature, 3 preuves, vitalité 3, délai 6 s, purge 60 s. Blessé à porter. Ensuite marque sur grille 3×3, cérémonie, registre.

## 4. Déjà présent dans SPEE

| Besoin | À reprendre | Limite |
|---|---|---|
| Ville, foule, circulation | `spee/exoCityPlan.ts:9,80,134`, `exoCityRules.ts:8,49,216`, `exoCityMesh.ts:11,56,114`, `ExoCityView.ts:107,139` | trame de 46 m tirée d'une graine, sans intérieur : seul l'atelier `Mason` et les passants servent à la cité natale |
| Pièces visitables | `spee/stationInterior.ts:76,86,252`, `StationInteriorView.ts:196` | gabarit de station, à alimenter par les zones 2D |
| Combat au sol, duel | `spee/exoHunter.ts`, `exoBanned.ts:36,64,83`, `ExoBannedView.ts:25,80` | un adversaire à la fois |
| Rencontres, dialogues | `spee/exoCamp.ts:70-116`, `ExoCampView.ts:91` | 5 voyageurs déjà nommés |
| Étapes d'une mission | `spee/exoMissions.ts:11,28,49,61`, `ExoMissionView.ts:25` | 3 missions |
| Rivaux, grandes bêtes | `spee/exoRivals.ts:10`, `exoTitans.ts:34,345`, `exoLineages.ts:125` | corps à régler sur les images |
| Ruines, murs | `spee/exoRuins.ts:69`, `ExoRuinView.ts:111` | aucune barrière destructible |
| Combat spatial | `spee/starDuel.ts:16,68,219`, `StarDuelView.ts:36`, `starDamage` | pas de lances, grappin ni abordage |
| Vaisseaux | `spee/yautjaFleet.ts:189` (réserve), `:400` (capsule), `:419` | les 3 coques ennemies 2D manquent |
| Chasseurs | `data/yautjaHunters.json` (22), `spee/yautjaHunter.ts:24,34`, `yautjaArmour.ts:188` | aucune des 30 tenues de guerre |
| Chiens, montures, grimpe | `spee/exoHounds.ts`, `exoMounts.ts`, `ExoClimb.ts` | – |
| Lieux possibles | `spee/starCatalog.ts:52` : 18 systèmes | ni monde natal, ni Korthas, ni les 4 réserves. `stars.json` ne contient que 8874 directions d'étoiles |

Limites notées par le projet : `docs/campagne/SPEE_CITES_20261222.md` (immeubles fermés, passerelles décoratives).

## 5. Proposition

Règles communes : sources 2D lues comme données (JSON et modules purs importés, jamais recopiés) ; une clé SPEE stricte par partie (`version: 1`) ; un site = une vue montée puis libérée dans la boucle de `World.ts` ; trophée comme seule source d'honneur ; relecture par `docs/campagne/culture-yautja/RELECTURE_DES_CREATIONS.md`.

### 5.1 Guerre – lot 1 : le siège
- **Lieu** : camp, zone de tir, trois voies, rempart, donjon et brasier. 1 unité = 2 m [I] : 176 m du camp au donjon, mur à 108 m du camp.
- **Figures** : joueur ; lanciers, boucliers, combistick et réserve (15 alliés) ; au plus 3 groupes de renfort de 3 à 4 adultes à la fois ; 3 gardiens du brasier ; désarmés adultes hors de la visée.
- **Boucle** : choisir la voie, donner ordre et voie aux escouades, ouvrir la brèche, tenir les vagues, prendre le brasier en 10 s, voir la flamme verdir.
- **Technique** : faire tourner `systems/clanWarSiegeV1.ts` tel quel comme arbitre ; la 3D place les corps et ajoute la participation du joueur [I].
- **Lots suivants** : 2, champ de commandement 44×28 à 4 m la case [I] et tour, plateforme, porte ; 3, combat spatial avec les trois coques sur `starDuel` ; 4, canyon à deux niveaux et pont rompu ; 5, salle du conseil avec sa table-carte et la conquête ; 6, régions de Korthas une à une, puis les autres mondes.

### 5.2 Réserve – lot 1 : Vharuun
- **Lieu** : les 7 scènes V3 et leurs liaisons en boucles, posées sur un seul terrain (environ 280 m de longueurs cumulées), repères et dépôts aux coordonnées 2D, ciel et palette de `far-lake`.
- **Figures** : Sere Voss, Marek Toll, Oren Kest, Croc d'obsidienne ; vaisseau de réserve et capsules existants.
- **Boucle** : choisir avance et dépôt, largage, pistage, capture ou mise à mort, extraction en 480 s, bilan. Trophée par `exoTrophies` pour une mise à mort ; aucune marque.
- **Lots suivants** : 2, Ilya Rhen, perchoirs, acolytes, chien, monture ; 3, Avar'Kesh ; 4, Khar-Duun ; 5, Iskhel ; 6, soute de stase et convoi ; 7, survivants qui réparent leur vaisseau (24 adultes) ; 8, relevés.

### 5.3 Monde natal – lot 1 : la cité haute
- **Lieu** : niveaux 0, +1 et +2 à taille réelle (239×147 m, +12,0 et +24,8 m), escalier du Conseil, degré de l'acropole, ascenseur, port, marché, esplanade, mémoire, Conseil et palais ; façades city-v1 et v81 ; trois soleils. Deux intérieurs : palais 24,6×15,4 m et mémoire. Autres portes closes au lot 1.
- **Figures** : les personnages de ces niveaux, dont l'officier des quais, la conservatrice et le roi ; passants adultes. Enfants, s'il y en a, non ciblables et armes au repos dans toute la cité.
- **Boucle** : atterrir, examiner le trophée suspect, lire le registre, entendre le témoin, être reçu en audience. Au lot 1, le témoin monte dans la cité haute [I], son lieu réel étant la Sous-Cité.
- **Lots suivants** : 2, niveaux −1A, −1B, −1C et témoin à sa place ; 3, tous les intérieurs ; 4, temple en six salles ; 5 à 14, une région par lot avec village, faune et Alpha ; 15, monde ouvert et convois.

### 5.4 Ordre conseillé
1. Siège : règles prêtes, espace court, peu de modèles. 2. Vharuun : réutilise vaisseau, capsule, chien et grimpe. 3. Cité haute : le plus gros volume d'architecture.

### 5.5 Faits 1:1 à garder
- Guerre : trois voies, PV des barrières, vagues, 330 s, code des désarmés, couleurs, flamme verte, sceaux ; aucune capsule ciblable.
- Réserve : liaisons et proportions des 7 scènes, noms, dépôts, sorties, statistiques, 480 s, 16 places, faune native de chaque monde.
- Monde natal : 0,023 m/u, six altitudes, emprises et hauteurs de l'annexe A, port décalé de +149,5 m, façades réellement affichées, trois soleils, répliques liées à leur rôle.
- Mots à remplacer dans SPEE : Super Predators, THE PIT, Hell-Hound, River Ghost, Cryostalker, Enforcers, Yautja et tout nom de créature de la franchise.

## 6. Questions ouvertes (contradictions des sources 2D seulement)
1. **Réserve** : un même monde a 7 scènes (chasse) ou 12 secteurs (latérale), avec des noms différents. Proposition : la chasse fait foi, les secteurs deviennent un anneau extérieur.
2. **Conseil ou Temple** : le quartier s'appelle Temple des Rites, son bâtiment Conseil des Anciens, et le temple aux six salles n'a pas de porte sur le plan. Où placer son entrée ?
3. **Façades** : l'emprise et la hauteur viennent de v64/v81, l'image affichée est city-v1 (Conseil réduit à 78 %). Proposition : emprise v64/v81, dessin city-v1.
4. **Faune** : village, chasse régionale et exposition V77 donnent parfois des bêtes différentes à la même région (aux Marches : titan cuirassé, brouteur cuirassé, rhinocéros). Laquelle est la bête de la région ?
5. **Harek** : chef du clan rival dans la conquête, « Bad Blood possible » dans la bible. Le mode a choisi chef.
6. **Cité** : plan V64 plat (166×136 m) ou V77 à six niveaux. V77 est actif ; à confirmer seulement si l'ancien plan plaît davantage.

## Annexe A – Bâtiments de la cité

Extraction directe du code. Position en unités puis en mètres, avant le décalage du port : ajouter 149,5 m en x à `dock-control` et aux `residence-port-*`. Les images `v64/*` et celle du Conseil sont remplacées au rendu (3.2).

```text
dock-control | Contrôle des quais | 540 2965 = 12.4 68.2 | emprise 13.1x7.8 mur 5.6 | homeworld/v76/architecture/dock-control.png | int 12.4x7.1 Quais · contrôle, inspection et relève Bureau des amarrages/Inspection du convoi et expédition/Réserve fermée des pièces et approche publique/Attente et préparation des délégations/Traverse publique des quais 
market-armory | Armurerie du marché | 1610 2805 = 37.0 64.5 | emprise 13.1x9.2 mur 5.1 | homeworld/v72/civic-identity-atlas.png | int 12.4x8.5 Marché · halle d’équipement des délégations Accueil des délégations/Parures et présentation de l’artisane/Réserve et préparation des équipements/Halle publique traversante/Réception et préparation des échanges 
market-canopy | Halle des échanges | 2180 2666 = 50.1 61.3 | emprise 13.1x7.8 mur 5.6 | homeworld/v75/architecture/market-canopy.png | int 12.4x7.1 Marché · halle des délégations Halte des délégations/Table des échanges/Chargements déposés 
deep-forge | Forge · atelier des parures | 3080 2898 = 70.8 66.7 | emprise 13.1x7.8 mur 5.1 | homeworld/v72/civic-identity-atlas.png | int 12.4x7.1 Forge · préparation, inspection et matériaux Allée publique des commandes/Inspection et réglage de l’artisan/Réserve des matériaux et outils/Préparation des parures/Manutention des lots fermés 
undercity-refuge | Refuge des galeries | 4520 3208 = 104.0 73.8 | emprise 13.1x7.8 mur 5.6 | homeworld/v75/architecture/undercity-refuge.png | int 12.4x7.1 Galeries · refuge du témoin Alcôve du témoin/Halte des galeries 
trophy-mausoleum | Mausolée des prises | 680 1965 = 15.6 45.2 | emprise 13.1x7.8 mur 5.6 | homeworld/v76/architecture/trophy-mausoleum.png | int 12.4x7.1 Mausolée · galerie des prises Registre des prises/Galerie de procession/Consultation des Grandes Chasses 
training-hall | Dojo des maîtres | 2230 1798 = 51.3 41.4 | emprise 13.1x8.3 mur 4.4 | homeworld/v72/civic-identity-atlas.png | int 12.4x7.5 Salle des maîtres Galerie des aspirants/Dojo du maître/Préparation des exercices 
clan-lodge | Maison des délégations et des soins | 3430 1906 = 78.9 43.8 | emprise 13.1x10.6 mur 5.1 | homeworld/v72/civic-identity-atlas.png | int 12.4x9.8 Loge des clans · soins, accueil et repos Traverse des délégations/Aile publique des soins/Salle commune et table de relève/Réserves de l’accueil/Alcôve de repos des visiteurs 
enforcer-bastion | Bastion des gardiens | 4520 1968 = 104.0 45.3 | emprise 13.1x7.8 mur 5.6 | homeworld/v75/architecture/enforcer-bastion.png | int 12.4x7.1 Veilleurs · preuves et dépositions Conservation des dossiers/Salle des dépositions 
memory-vault | Maison de la mémoire | 1160 1038 = 26.7 23.9 | emprise 13.1x11.0 mur 6.4 | homeworld/v72/civic-identity-atlas.png | int 12.4x10.3 Registre des marques Galerie de consultation/Registre des marques/Réserve des archives 
pit-gate | Porte de la Fosse | 2300 992 = 52.9 22.8 | emprise 13.1x7.8 mur 5.6 | homeworld/v75/architecture/pit-gate.png | int 12.4x7.1 THE PIT · admission et préparation Admission aux arènes/Préparation des combattants 
rite-sanctum | Conseil des Anciens · galerie des clans | 3730 770 = 85.8 17.7 | emprise 19.6x11.5 mur 9.9 | homeworld/v81/council-hall-left.png | int 18.8x10.8 Conseil des Anciens · complexe public Vestibule des consultations/Réserve des registres locaux/Lieu de recueillement/Chambre des représentants 5
throne-audience | Palais des clans alliés | 4510 976 = 103.7 22.5 | emprise 25.3x16.1 mur 16.2 | homeworld/v81/royal-pyramid-front.png | int 24.6x15.4 Palais des clans · complexe public Vestibule des délégations/Galerie de la garde/Grande chambre d’audience/Galerie des marques de clans/Annexe des porte-parole 6
convoy-workshop | Atelier des convois | 1880 4191 = 43.2 96.4 | emprise 13.1x7.8 mur 5.6 | homeworld/v76/architecture/convoy-workshop.png | int 12.4x7.1 Convois · maintenance et préparation des pièces Maintenance, inspection et approche/Préparation des montages et approche/Stock des pièces de relève/Manutention et préparation des lots/Allée axiale de maintenance 
convoy-store | Dépôt des convois | 2610 4094 = 60.0 94.2 | emprise 13.1x7.8 mur 5.6 | homeworld/v76/architecture/convoy-store.png | int 12.4x7.1 Convois · tri, réserve et expédition Tri des retours et approche/Réserve scellée et approche/Expédition, préparation et approche/Galerie de manutention/Réception des lots fermés 
convoy-south-shelter | Abri des convois | 2390 4681 = 55.0 107.7 | emprise 13.1x7.8 mur 5.6 | homeworld/v75/architecture/convoy-south-shelter.png | int 12.4x7.1 Convois · halte de la cour sud Halte des voyageurs/Salle commune du relais 
rampart-north-lodge | Relais des remparts hauts | 5650 1829 = 129.9 42.1 | emprise 13.1x7.8 mur 5.6 | homeworld/v75/architecture/rampart-north-lodge.png | int 12.4x7.1 Remparts · relais de la patrouille haute Salle de la patrouille/Alcôve de repos 
rampart-watch | Vigie des remparts | 5840 2821 = 134.3 64.9 | emprise 13.1x7.8 mur 5.6 | homeworld/v76/architecture/rampart-watch.png | int 12.4x7.1 Remparts · salle d’observation Observation des remparts/Préparation de la relève 
rampart-south-lodge | Relais des remparts bas | 5610 3565 = 129.0 82.0 | emprise 13.1x7.8 mur 5.6 | homeworld/v75/architecture/rampart-south-lodge.png | int 12.4x7.1 Remparts · relais de la galerie basse Salle commune et repos/Halte de la galerie basse 
residence-port-1 | Maison du clan · 01 | 510 3300 = 11.7 75.9 | emprise 8.3x5.5 mur 5.9 | homeworld/v64/house-a-basalt.png | int 7.5x4.8 Quais · maison du relais Alcôve de repos/Préparation du relais 
residence-port-2 | Maison du clan · 02 | 1070 3340 = 24.6 76.8 | emprise 10.1x6.0 mur 6.9 | homeworld/v64/house-b-basalt.png | int 9.4x5.2 Quais · maison commune des convoyeurs Salle des convoyeurs/Réserve du foyer 
residence-market-1 | Maison du clan · 03 | 1830 3195 = 42.1 73.5 | emprise 6.9x5.1 mur 4.7 | homeworld/v64/house-c-ribbed.png | int 6.2x4.3 Marché · maison des réserves Réserve du foyer/Tri et entrée 
residence-market-2 | Maison des hôtes du clan | 2470 3045 = 56.8 70.0 | emprise 9.2x6.9 mur 10.3 | homeworld/v81/clan-residence-left.png | int 7.5x4.8 Marché · maison des échanges Petite salle commune/Alcôve de repos 
residence-forges-1 | Foyer des ateliers | 2740 2380 = 63.0 54.7 | emprise 11.0x7.8 mur 11.5 | homeworld/v81/industrial-residence-right.png | int 9.4x5.2 Forges · foyer de l’artisan Table et petit établi/Accueil du foyer 
residence-forges-2 | Maison du clan · 06 | 3430 2460 = 78.9 56.6 | emprise 6.9x5.1 mur 4.7 | homeworld/v64/house-c-ribbed.png | int 6.2x4.3 Forges · réserve de l’artisan Matériaux du foyer/Passage de préparation 
residence-undercity-1 | Maison du clan · 07 | 4550 3625 = 104.6 83.4 | emprise 8.3x5.5 mur 5.9 | homeworld/v64/house-a-basalt.png | int 7.5x4.8 Galeries · foyer abrité Retrait de repos/Entrée abritée 
residence-undercity-2 | Foyer des ateliers | 3750 3140 = 86.3 72.2 | emprise 11.0x7.8 mur 11.5 | homeworld/v81/industrial-residence-right.png | int 9.4x5.2 Galeries · salle commune du refuge Alcôve abritée/Salle commune du refuge 
residence-esplanade-1 | Maison du clan · 09 | 1030 2340 = 23.7 53.8 | emprise 6.9x5.1 mur 4.7 | homeworld/v64/house-c-ribbed.png | int 6.2x4.3 Esplanade · petite maison des hôtes Banc et dépôt arrière/Passage des hôtes 
residence-esplanade-2 | Maison des hôtes du clan | 1660 1675 = 38.2 38.5 | emprise 9.2x6.9 mur 10.3 | homeworld/v81/clan-residence-left.png | int 7.5x4.8 Esplanade · foyer des hôtes Travée de repos/Travée des hôtes 
residence-terraces-1 | Maison des hôtes du clan | 2290 2160 = 52.7 49.7 | emprise 10.1x7.6 mur 11.4 | homeworld/v81/clan-residence-left.png | int 9.4x5.2 Terrasses · maison de la promenade Salle de la table/Réserve et parures 
residence-terraces-2 | Maison du clan · 12 | 2270 1340 = 52.2 30.8 | emprise 6.9x5.1 mur 4.7 | homeworld/v64/house-c-ribbed.png | int 6.2x4.3 Terrasses · réserve de la promenade Dépôt du foyer/Réserve de la promenade 
residence-clans-1 | Maison des hôtes du clan | 3960 2385 = 91.1 54.9 | emprise 9.2x6.9 mur 10.3 | homeworld/v81/clan-residence-left.png | int 7.5x4.8 Clans · maison des visiteurs Repos et table/Accueil des visiteurs 
residence-enforcers-1 | Maison du clan · 14 | 4530 2355 = 104.2 54.2 | emprise 10.1x6.0 mur 6.9 | homeworld/v64/house-b-basalt.png | int 9.4x5.2 Veilleurs · maison de la déposition Salle commune des veilleurs/Vestibule du foyer 
residence-memory-1 | Maison du clan · 15 | 1210 1405 = 27.8 32.3 | emprise 6.9x5.1 mur 4.7 | homeworld/v64/house-c-ribbed.png | int 6.2x4.3 Mémoire · foyer des registres Petit poste de registre/Parures et rangement 
residence-arenas-1 | Maison du clan · 16 | 2755 1360 = 63.4 31.3 | emprise 8.3x5.5 mur 5.9 | homeworld/v64/house-a-basalt.png | int 7.5x4.8 Arènes · foyer de l’aspirant Préparation de l’aspirant/Alcôve protégée 
residence-temple-1 | Maison du clan · 17 | 3350 1340 = 77.0 30.8 | emprise 10.1x6.0 mur 6.9 | homeworld/v64/house-b-basalt.png | int 9.4x5.2 Rites · maison de l’accueil Réserve du foyer/Table de l’accueil 
residence-temple-2 | Maison du clan · 18 | 3870 1300 = 89.0 29.9 | emprise 6.9x5.1 mur 4.7 | homeworld/v64/house-c-ribbed.png | int 6.2x4.3 Rites · foyer des tentures Dépôt des tentures/Entrée du foyer 
residence-citadel-1 | Maison du clan · 19 | 4420 1405 = 101.7 32.3 | emprise 8.3x5.5 mur 5.9 | homeworld/v64/house-a-basalt.png | int 7.5x4.8 Citadelle · logement de l’intendance Repos et registre/Entrée de l’intendance 
residence-convoy-works-1 | Foyer des ateliers | 1640 4860 = 37.7 111.8 | emprise 11.0x7.8 mur 11.5 | homeworld/v81/industrial-residence-right.png | int 9.4x5.2 Convois · maison de la maintenance Table et maintenance du foyer/Préparation du départ 
residence-convoy-works-2 | Maison du clan · 21 | 3225 4265 = 74.2 98.1 | emprise 6.9x5.1 mur 4.7 | homeworld/v64/house-c-ribbed.png | int 6.2x4.3 Convois · petit dépôt du foyer Dépôt des pièces/Aire de tri/Contenants du foyer 
residence-rampart-walk-1 | Maison du clan · 22 | 5750 2380 = 132.3 54.7 | emprise 8.3x5.5 mur 5.9 | homeworld/v64/house-a-basalt.png | int 7.5x4.8 Remparts · foyer de la relève Repos de la relève/Salle du banc 
residence-terraces-3 | Maison du clan · 23 | 1670 2180 = 38.4 50.1 | emprise 10.1x6.0 mur 6.9 | homeworld/v64/house-b-basalt.png | int 9.4x5.2 Terrasses · maison de la grande table Travée du banc/Table centrale/Travée des contenants 
residence-terraces-4 | Maison du clan · 24 | 1790 1290 = 41.2 29.7 | emprise 6.9x5.1 mur 4.7 | homeworld/v64/house-c-ribbed.png | int 6.2x4.3 Terrasses · foyer du banc de pierre Alcôve du banc/Réserve et entrée 
```
