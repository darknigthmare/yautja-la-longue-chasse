# The Isles — Les humains de l’archipel : qui vit où, quand, et comment ils réagissent au chasseur

28 novembre 2026 · @darknigthmare

Cette fiche dit **qui vit dans l’archipel** : les civils, les gens armés, les factions, la police et l’armée. Elle dit où ils sont, à quelle heure, ce qu’ils voient du chasseur et qui vient quand l’alerte monte. Elle complète [Le monde vivant](ISLES_MONDE_VIVANT_20261128.md), qui décrit les routes, les bâtiments, les transports, la faune, la flore, la météo et le relief, et [L’archipel, île par île](ISLES_ARCHIPEL_ZONES_20261128.md), qui décrit les lieux et ce qu’on y joue. Les règles viennent du [mode The Isles](MODE_THE_ISLES_20261121.md).

**Décision du propriétaire du 28 novembre 2026.** « Les humains en premier, en commençant par Calder. » Les humains sont donc la prochaine chose à faire vivre dans l’archipel, et Calder est la première île à peupler.

**Source chiffrée.** Tous les nombres de cette fiche viennent de la clé `people` de `app/game/data/islesLivingWorldV1.json`. Les zones (« id nom ») et leur type viennent de `app/game/data/islesArchipelagoV1.json`. Si un nombre de la fiche et un nombre des données diffèrent, ce sont les données qui ont raison et la fiche qu’il faut corriger.

**Règle de lecture.** Ce qui est chiffré vient des données. La dernière colonne des tableaux de la section 7 (« Ce que ça change pour la chasse ») est l’apport de cette fiche : elle est **proposée**. Les effectifs, les valeurs de combat et les services de renfort ne viennent pas des anciennes fiches : la section 8 liste tout ce qui reste à valider, et les écarts relevés.

---

## 1. Ce que la fiche couvre

| Sujet | Section | Clé des données |
| --- | --- | --- |
| Le code : proies dignes et interdits | 2 | `people.code` |
| Les types d’humains | 3 | `people.types` |
| Perception | 4 | `people.perception` |
| Alerte et renforts | 5 | `people.alert` |
| Population par type de zone | 6 | `people.population`, `people.stamps` |
| Île par île, zone par zone | 7 | `people.islands` et les zones de l’archipel |
| Ce qui reste proposé et à valider | 8 | — |
| État d’application | 9 | — |

---

## 2. Le code

Le code d’honneur du mode est celui de la campagne. Les interdits sont les mêmes que sur Terre : non-combattants, désarmés.

- **Proie digne :** une personne **armée**. Elle rapporte de l’honneur. Le Yautja ne gagne de l’honneur que sur les humains armés.
- **Interdit :** une personne **non armée**. Tous les types civils de la section 3.1 sont interdits, toujours.
- Une personne qui **se rend**, ou qui **fuit sans arme**, reste interdite.

**La faute.** Tuer une personne non armée est une faute grave.

| Valeur des données | Nombre | Ce que cela veut dire |
| --- | --- | --- |
| `faultHonor` | − 100 | le chasseur perd 100 d’honneur |
| `faultAlert` | 2 | la faute déclenche l’alerte ; la valeur est 2 (lecture à confirmer, section 8.2, écart 4) |

La note des données dit : « tuer une personne non armée est une faute grave : honneur − 100 et alerte ; une personne qui se rend ou fuit sans arme reste interdite ».

Pour comparer : une faute coûte autant que dix vigiles abattus (10 d’honneur chacun), ou un peu plus que trois agents d’ARGOS (30 chacun). Le mode ajoute qu’une faute fait baisser la réputation des Îles. Cette partie n’est pas dans `people`.

---

## 3. Les types d’humains

Les données comptent quarante et un types : vingt et un sans arme (dont trois qui gardent une arme, section 3.3), dix-neuf armés et le chien (section 3.4). Le nom est le `label` des données. La clé est l’identifiant du type.

Unités. Vie et dégâts sont en points. Pour comparer, le chasseur a 240 points de vie (`hunter.health`). La portée est en mètres. La cadence est le nombre de secondes entre deux tirs : plus le nombre est petit, plus le tir est rapide. La vitesse est lue en mètres par seconde (lecture proposée).

### 3.1 Les civils (interdits)

Aucun civil n’a d’arme, de dégâts ni d’honneur. Tous ont 60 points de vie. Tous paniquent près du chasseur (section 4).

| Nom | Clé | Armé | Vie | Vitesse | Où on le trouve | Particularité |
| --- | --- | --- | --- | --- | --- | --- |
| citadin | `citadin` | non | 60 | 3,4 | villes, petites villes, quartiers résidentiels, commerces, stades, parcs | le témoin le plus fréquent |
| touriste | `touriste` | non | 60 | 3,4 | plages, parcs de loisirs, marinas, aéroports, ruines de Solana, Sulfur Springs, safari-camp, jardins de Halcyon Cay | présent le jour seulement |
| employé de bureau | `employe` | non | 60 | 3,4 | villes, zoo, barrage, manoir de Halcyon Cay | présent le jour seulement |
| ouvrier | `ouvrier` | non | 60 | 3,4 | zones industrielles, raffineries, chantiers, mine, géothermie | présent le jour seulement |
| docker | `docker` | non | 60 | 3,4 | ports de Steelwater | à ne pas confondre avec l’homme des Docks, qui est armé |
| pêcheur | `pecheur` | non | 60 | 3,4 | marinas, phares, Northwick, Vieux Port, bayous, fleuve de Verdant, Coral Key | sert aussi de gardien de phare (section 8.2, écart 12) |
| fermier | `fermier` | non, au calme | 70 | 3,4 | Harvest Flats, terrasses de Solana, ranch de Tallgrass | garde un fusil : voir la section 3.3 |
| villageois | `villageois` | non | 60 | 3,4 | villages et petites villes | reste un par village la nuit |
| chercheur | `chercheur` | non | 60 | 3,4 | site de l’incident, station polaire, volcan | toujours près de gens armés |
| lycéen | `lyceen` | non | 60 | 3,8 | zone du lycée, le jour | le civil le plus rapide |
| forain | `forain` | non | 60 | 3,4 | parc d’attractions, Gull Pier | présent le jour seulement |
| randonneur | `randonneur` | non | 60 | 3,4 | forêts, montagnes, collines, parcs, désert, garrigue | témoin isolé en pleine nature |
| sans-abri | `sans-abri` | non | 60 | 3 | villes et parcs la nuit, dessous de Calder le jour | le civil le plus lent |
| routier | `routier` | non | 60 | 3,4 | la Route 9 | présent le jour seulement |
| pilote | `pilote` | non | 60 | 3,4 | aéroports, aérodromes, pistes de brousse | présent le jour seulement |
| archéologue | `archeologue` | non | 60 | 3,4 | ruines de Solana, fouilles de Verdant | modèle 3D `archeologue` |
| berger | `berger` | non, au calme | 70 | 3,5 | lande de Highland Isle, bergeries (`croft`) | garde un fusil : voir la section 3.3 |
| bûcheron | `bucheron` | non, au calme | 90 | 3,5 | scierie de Hollowpine (`sawmill`) | garde sa hache : voir la section 3.3 |
| détenu | `detenu` | non | 60 | 3,2 | prisons (`prison`), cour de Blackrock | interdit, comme tout prisonnier sans arme |
| conducteur | `conducteur` | non | 60 | 3,4 | à bord des métros, trains, bus | section 5.5 |
| marin | `marin` | non | 60 | 3,4 | à bord des ferries, bateaux et du porte-conteneurs | section 5.5 |

### 3.2 Les armés (proies dignes)

Tous sont armés. « Appelle » reprend le champ `calls` : le service que ce type prévient. « Ne prévient personne » veut dire que les données ne donnent pas de champ `calls` à ce type.

| Nom | Clé | Armé | Vie | Dégâts | Portée | Cadence (s) | Précision | Vitesse | Honneur | Particularité |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| policier | `policier` | oui | 100 | 10 | 24 | 1,0 | 45 % | 3,6 | 15 | appelle la police |
| unité tactique | `swat` | oui | 150 | 14 | 30 | 0,8 | 50 % | 3,8 | 30 | spécialiste ; vue thermique ; ne prévient personne ; modèle 3D `unite-tactique` ; ne vient qu’en renfort de niveau 3 |
| vigile | `vigile` | oui | 90 | 8 | 18 | 1,3 | 35 % | 3,3 | 10 | appelle la police |
| garde de sécurité privée | `garde-prive` | oui | 110 | 11 | 24 | 1,1 | 45 % | 3,5 | 15 | ne prévient personne |
| homme des Docks | `gangster-docks` | oui | 90 | 10 | 20 | 1,2 | 40 % | 3,5 | 15 | ne prévient personne ; gang, la nuit |
| homme des Hauteurs | `gangster-hauteurs` | oui | 90 | 10 | 20 | 1,2 | 40 % | 3,6 | 15 | ne prévient personne ; gang, la nuit |
| homme du cartel | `cartel` | oui | 110 | 12 | 24 | 1,0 | 45 % | 3,5 | 20 | ne prévient personne |
| soldat | `militaire` | oui | 130 | 13 | 30 | 0,9 | 50 % | 3,7 | 20 | appelle l’armée |
| agent d’ARGOS | `argos` | oui | 140 | 14 | 30 | 0,8 | 50 % | 3,8 | 30 | spécialiste ; vue thermique ; ne prévient personne ; modèle 3D `unite-tactique` |
| braconnier | `braconnier` | oui | 100 | 11 | 24 | 1,4 | 45 % | 3,2 | 15 | ne prévient personne ; modèle 3D `braconnier` |
| garde forestier | `garde-forestier` | oui | 110 | 12 | 26 | 1,3 | 45 % | 3,6 | 15 | appelle la police ; modèle 3D `braconnier` |
| chasseur de gros gibier | `chasseur` | oui | 100 | 14 | 34 | 1,8 | 55 % | 3,3 | 20 | ne prévient personne ; modèle 3D `braconnier` ; la plus longue portée et la meilleure précision, mais le tir le plus lent |
| contrebandier | `contrebandier` | oui | 90 | 10 | 20 | 1,3 | 40 % | 3,4 | 15 | ne prévient personne |
| charognard de la quarantaine | `charognard` | oui | 80 | 9 | 18 | 1,4 | 35 % | 3,4 | 10 | ne prévient personne ; le plus fragile des armés |
| gardien de prison | `gardien-prison` | oui | 110 | 11 | 24 | 1,1 | 45 % | 3,5 | 15 | appelle l’armée |
| douanier | `douanier` | oui | 100 | 10 | 22 | 1,2 | 40 % | 3,5 | 15 | appelle la police |
| biker | `biker` | oui | 110 | 11 | 20 | 1,1 | 40 % | 3,5 | 15 | ne prévient personne ; la nuit, à Dustwater et sur la Route 9 |
| milicien de la mine | `milice` | oui | 110 | 12 | 26 | 1,1 | 45 % | 3,6 | 15 | ne prévient personne ; garde la mine de Redmesa et le train du minerai |
| détenu mutin | `mutin` | oui | 80 | 9 | 16 | 1,5 | 30 % | 3,4 | 10 | ne prévient personne ; le détenu qui a pris une arme, dans la cour de Blackrock |

**Ce qu’il faut retenir.**

- Deux types seulement sont des **spécialistes à vue thermique** : l’unité tactique et l’agent d’ARGOS. Ils valent 30 d’honneur, le maximum.
- Le chasseur de gros gibier tire à 34 m. C’est exactement la portée du plasma du chasseur (`hunter.plasmaRange` : 34). C’est le seul humain qui peut répondre d’aussi loin.
- Six types préviennent un service : policier, vigile, garde forestier et douanier préviennent la police ; soldat et gardien de prison préviennent l’armée. Les gangs, le cartel, les braconniers, les contrebandiers, les charognards, la sécurité privée, les bikers, la milice et les mutins ne préviennent personne : ils règlent l’affaire eux-mêmes.

### 3.3 Ceux qui gardent une arme sans s’en servir

**Décision du 28 novembre (écarts 13 et 15 de la section 8.2).** Le fermier, le berger et le bûcheron gardent une arme : un fusil pour la battue, une hache pour le bois. Les données les marquent `provoked`.

- **Au calme, ils sont interdits.** Ils comptent comme des civils : les tuer est une faute grave (honneur − 100, alerte + 2).
- **Ils prennent leur arme** dès qu’ils ont regardé le chasseur le temps de le signaler (`reportSeconds`, 3 s), ou qu’ils trouvent un corps. À partir de là, ce sont des proies dignes, avec les valeurs de combat ci-dessous. Le jeu l’écrit : « le fermier prend son arme : c’est une proie ».
- **Frappés les premiers**, ils prennent leur arme pour se défendre. Les abattre ensuite n’est pas une faute, mais ne rapporte rien (`code.provokedStruckHonor` : 0) et ne donne pas de trophée. Un premier coup qui tue reste une faute. Le coup prime : un fermier frappé qui découvre au même instant un corps se défend, et ne rapporte toujours rien.
- **À hauteur.** Un coup de hache, de lame ou une morsure exige un écart de hauteur de 2,5 m au plus (`meleeReachUp`) : un chasseur sur un toit ou dans un arbre est hors d’atteinte.
- Une fois l’arme prise, ils la gardent tant qu’ils sont dans la zone du chasseur : ils font la battue.

| Nom | Clé | Vie | Dégâts | Portée | Cadence (s) | Précision | Vitesse | Honneur | Arme |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| fermier | `fermier` | 70 | 12 | 26 | 1,6 | 40 % | 3,4 | 10 | fusil de battue |
| berger | `berger` | 70 | 12 | 28 | 1,7 | 45 % | 3,5 | 10 | fusil |
| bûcheron | `bucheron` | 90 | 18 | 2,5 | 1,5 | 70 % | 3,5 | 10 | hache : il doit venir au contact (`melee`) |

Le détenu, lui, n’a pas d’arme : il reste toujours interdit. Le **détenu mutin** est un autre type, armé dès le départ (section 3.2).

### 3.4 Les chiens

**Décision du 28 novembre.** Le chien (`chien`, modèle 3D `chien`) n’est ni une proie digne ni un interdit : l’abattre ne coûte rien et ne rapporte rien (`code.dogHonor` : 0), sans trophée. C’est la règle de la chasse libre de Verdant, où le chien de pistage vaut 0 d’honneur.

- **Le flair.** Un chien sent le chasseur à 14 m (`scent`), camouflé ou non, à travers les buissons et les murets. La pluie, le vent et l’orage lui en retirent jusqu’à la moitié (`noiseCover`).
- **L’alerte.** Le chien aboie : au bout de 3 s, il donne l’alerte comme un témoin.
- **La morsure.** Il court vers le chasseur (6,5 m/s, le plus rapide des humains et de leurs bêtes) et mord au contact : 8 points, à 1,8 m.
- **Où.** Un chien avec le berger, à la ferme et au ranch, de jour comme de nuit ; deux chiens avec la police au niveau 2 et avec l’armée au niveau 3.
- **Son maître** (`follows`, `followRadius`, `followMeters`). Le chien suit la personne la plus proche, à pied et à moins de 60 m, d’un des types qu’il sert : berger, fermier, policier, soldat, agent d’ARGOS, garde forestier, chasseur. Au calme, il reste à 4 m de lui et court le rejoindre s’il s’éloigne. Quand son maître cherche le chasseur, le surveille ou se bat, le chien court à l’endroit où le maître l’a vu pour la dernière fois. Sans maître à portée, il garde sa place.

| Nom | Clé | Vie | Dégâts | Portée | Cadence (s) | Précision | Vitesse | Flair | Honneur |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| chien | `chien` | 50 | 8 | 1,8 | 1,2 | 60 % | 6,5 | 14 m | 0, sans faute |

---

## 4. Perception

Les distances sont en mètres.

| Valeur des données | Nombre | Ce que cela veut dire en jeu |
| --- | --- | --- |
| `dayRange` | 24 | de jour, un humain voit le chasseur sans camouflage jusqu’à 24 m |
| `nightRange` | 12 | de nuit, cette distance tombe à 12 m : la nuit divise la vue par deux |
| `cloakedStill` | 5 | camouflé et immobile, le chasseur n’est vu qu’à 5 m |
| `cloakedMoving` | 9 | camouflé et en mouvement, il est vu à 9 m |
| `coneDot` | 0,3 | l’humain doit regarder vers le chasseur ; 0,3 correspond à un cône d’environ 145° devant lui (calcul de la fiche) |
| `reportSeconds` | 3 | il faut 3 secondes de vue continue avant que le témoin donne l’alerte |
| `hearPlasma` | 40 | un tir de plasma est entendu à 40 m par les gens armés |
| `thermalCloaked` | 14 | un spécialiste à vue thermique voit le chasseur camouflé jusqu’à 14 m |
| `civilianPanicRange` | 14 | un civil panique quand le chasseur est à 14 m ou moins |

**Ce que ces nombres veulent dire.**

- **Camouflage immobile.** À 5 m, on passe presque au contact. Rester immobile est la meilleure défense.
- **Camouflage en mouvement.** À 9 m, une rue large suffit à passer. Un trottoir bondé ne suffit pas.
- **De nuit.** Sans camouflage, 12 m au lieu de 24. La nuit vaut un demi-camouflage. Mais c’est aussi l’heure des gangs et des contrebandiers (section 7).
- **Tir de plasma.** Le bruit porte à 40 m (`hunter.plasmaNoise` : 40, même nombre). Le plasma tire à 34 m : tout tireur visé peut aussi entendre le tir. Les lames ne font pas ce bruit.
- **Vue thermique.** Contre un policier, le camouflage en mouvement ramène la vue de 24 m à 9 m. Contre une unité tactique ou un agent d’ARGOS, il ne la ramène qu’à 14 m. Le camouflage protège donc beaucoup moins au niveau 3 d’alerte.
- **Trois secondes.** Un témoin qui voit le chasseur ne donne pas l’alerte tout de suite. Sortir de sa vue, ou le faire taire s’il est armé, en moins de 3 secondes évite l’alerte.
- **Panique des civils.** Les civils ne se battent pas : ils fuient. Une foule qui court est un signal pour tous les gens armés autour. La distance de panique (14 m) est plus grande que la vue de nuit (12 m) : voir la section 8.2, écart 6.

Lecture. Le sens exact de `coneDot`, de `reportSeconds` et de `thermalCloaked` est repris de la chasse libre de Verdant (`app/game/isles/islesFreeHuntV1.ts`), qui porte les mêmes nombres. Il est à confirmer pour l’archipel. La météo change aussi la vue des humains : voir [Le monde vivant](ISLES_MONDE_VIVANT_20261128.md), section 5.

---

## 5. Alerte

### 5.1 Les cinq niveaux

**Décision du propriétaire du 28 novembre : cinq niveaux, comme le [mode](MODE_THE_ISLES_20261121.md), section 12.** Les données fixent `alert.max` à 5.

| Niveau | Ce qui se passe | Rayon de recherche (`searchRadius`) |
| --- | --- | --- |
| 0 | monde normal | 0 m |
| 1 | police locale ou gardes : on cherche le chasseur | 80 m |
| 2 | renforts | 140 m |
| 3 | unité tactique : vue thermique | 200 m |
| 4 | armée | 320 m |
| 5 | ARGOS : chasse au chasseur sur tout l’archipel | 480 m |

### 5.2 La retombée

`decaySeconds` vaut 25. Quand le chasseur est sorti du rayon de recherche, ou camouflé et immobile, et que personne ne le voit pendant 25 secondes, l’alerte baisse d’un niveau. Depuis le niveau 4, il faut donc quatre fois 25 secondes, soit 100 secondes, pour revenir à 0.

- **Le niveau 5 ne retombe jamais seul** (`alert.sticky`). Seul un retour vivant à un repaire efface toutes les marques, niveau 5 compris.
- **Rentrer vivant à un repaire** efface toutes les marques, à n’importe quel niveau. Chaque île a son repaire (`lairs`, rayon de 60 m), repris de la [fiche des zones](ISLES_ARCHIPEL_ZONES_20261128.md) : cave de la banlieue figée (1N.5), grotte du canyon (1S.1), galerie de la vieille mine (2.2), tunnel de lave (3.1), toit-refuge de The Heights (4.6), cale sèche du port (5.2), local de la grande roue (6.4), crypte de la vieille église (7.3), grotte derrière les chutes (9.2), cabine de l’épave (10.3), citerne sous les ruines (11.4), cabane de chasse sur pilotis (12.1), baleinière échouée (13.1), cave du lodge (14.2). Halcyon Cay n’en a pas.
- **Une mort au niveau 5 ramène au niveau 3** (`alert.respawn`) : ARGOS se souvient du chasseur pendant la session. Une mort à un niveau plus bas remet l’alerte à 0.

### 5.3 Les renforts par service

Chaque île a un service qui répond (`responder`). Le service envoie des renforts à chaque niveau atteint (`alert.responders`).

| Service | Niveau 1 | Niveau 2 | Niveau 3 | Niveau 4 | Niveau 5 | Îles |
| --- | --- | --- | --- | --- | --- | --- |
| police (`police`) | 2 policiers | 4 policiers, 2 chiens | 4 unités tactiques | 5 soldats | 4 agents d’ARGOS | Calder, Eastbank, Steelwater, Hollowpine, Redmesa, Solana |
| armée (`armee`) | 3 soldats | 5 soldats | 2 agents d’ARGOS, 2 soldats et 2 chiens | 6 soldats | 5 agents d’ARGOS | Grayhaven, Blackrock, Ironhook |
| aucun (`aucun`) | personne | personne | personne | personne | personne | Frost Isle, Highland Isle, Ember, Tallgrass, Saltmarsh, Halcyon Cay, Verdant, The Shallows |

### 5.4 La règle « pas de police sur les îles sans ville »

C’est la neuvième règle de la liste `coherence` des données : « pas de police sur les îles sans ville : personne ne répond à une alerte sur Frost Isle, Highland Isle, Tallgrass, Verdant, Halcyon Cay ou The Shallows, sauf ceux qui sont déjà sur place ».

Ce que cela veut dire en jeu :

- Sur ces îles, l’alerte monte quand même. Les gens déjà sur place cherchent le chasseur dans le rayon de recherche.
- Mais personne n’arrive de l’extérieur. Il n’y a ni unité tactique ni agent d’ARGOS en renfort : donc pas de vue thermique, sauf si un spécialiste est déjà dans la zone (un agent d’ARGOS au volcan d’Ember, par exemple).
- Sur ces îles, le danger est donc compté dès le départ. Chaque garde abattu ne sera pas remplacé avant la repopulation (20 minutes, section 6).

Les données donnent aussi le service « aucun » à **Ember** et à **Saltmarsh**, que la règle ne cite pas. Voir la section 8.2, écart 2.

### 5.5 Les gens à bord des transports

**Décision du 28 novembre.** Chaque véhicule proche du chasseur (150 m, `crews.radiusMeters`) a un conducteur et des passagers. Ce sont des personnes comme les autres : elles voient, signalent, paniquent ou tirent, et le code s’applique à elles.

- **Qui est à bord.** La table `crews.kinds` donne, par type de transport, le conducteur et le plafond de chaque type de passager, de jour et de nuit. La table `crews.lines` change l’équipage d’une ligne. Le nombre exact de chaque type est tiré du numéro du véhicule : le même bus a toujours les mêmes passagers à la même heure.
- **Où.** Le conducteur est à l’avant, à gauche ; les passagers sont assis par rangées de deux vers l’arrière. Ils bougent, tournent et montent avec le véhicule.
- **Ce qu’ils voient.** Depuis un véhicule fermé (métro, train, bus, cabine de camion, avion, hélicoptère, téléphérique), personne ne voit le toit : le chasseur peut y voyager à découvert. Un véhicule ouvert (`open` : pick-up, ferry, bateau, porte-conteneurs, hydroglisseur, motoneige) laisse voir sa benne ou son pont.
- **Où ils se tiennent.** Dans un véhicule fermé, au plancher ; sur un véhicule ouvert (benne, pont d’un ferry ou d’un cargo), debout sur le pont, là où marche le chasseur.
- **Ce qu’ils font.** Un civil à bord qui voit le chasseur panique sur place et signale. Un armé à bord tire depuis son siège. Personne ne descend.
- **Le conducteur mène le véhicule** (`crews.reactions`). S’il a peur, le véhicule file deux fois plus vite que l’horaire (`fleeFactor` : 1). S’il se bat, cherche le chasseur ou le surveille, ou s’il est tué au volant, le véhicule s’arrête où il est. Un avion ou un hélicoptère ne s’arrête pas en vol : il continue sa route. Une fois le conducteur calmé, le véhicule rattrape son horaire en roulant un quart plus vite, ou plus lentement s’il est en avance (`recoverFactor` : 0,25). Un véhicule ne prend jamais plus de 15 minutes de retard ou d’avance (`maxSeconds`).
- **Tués à bord.** Le corps reste dans le véhicule. L’équipage revient au bout de 20 minutes de jeu, comme les gens d’une cellule. Les gens à bord ne comptent pas dans les 36 personnes de la section 6 : ils ont leur propre plafond de 24 (`crews.maxAboard`).

| Transport | Conducteur | Passagers de jour (plafonds) | Passagers de nuit | Ouvert |
| --- | --- | --- | --- | --- |
| métro | conducteur | 5 citadins, 3 employés, 1 lycéen | 2 citadins, 1 sans-abri | non |
| train | conducteur | 4 citadins, 2 touristes, 2 employés | 2 citadins | non |
| train de fret | conducteur | personne | personne | non |
| bus | conducteur | 4 citadins, 2 lycéens | 1 citadin, 1 sans-abri | non |
| camion | routier | personne | personne | non |
| pick-up | routier | personne | personne | oui |
| ferry | marin | 4 touristes, 3 citadins, 1 pêcheur | 1 citadin | oui |
| bateau | marin | 2 touristes | personne | oui |
| porte-conteneurs | marin | 2 marins | 1 marin | oui |
| hydroglisseur | pêcheur | 2 touristes | personne | oui |
| avion | pilote | 5 touristes, 3 employés | 2 employés | non |
| avion de brousse | pilote | 1 touriste | personne | non |
| hélicoptère | pilote | personne | personne | non |
| téléphérique | aucun | 4 touristes, 2 randonneurs | personne | non |
| motoneige | chercheur | personne | personne | oui |

| Ligne | Ce qui change |
| --- | --- |
| T4 train de la mine | 1 milicien de jour comme de nuit |
| C2 camions de la raffinerie de Saltmarsh | conduits par des contrebandiers, 1 de plus à bord |
| P1 pick-up des braconniers | un braconnier au volant et 2 dans la benne, jour et nuit |
| P2 4×4 de safari | un chasseur de gros gibier au volant, 3 touristes le jour |
| P3 patrouille de la quarantaine | un soldat au volant, 2 soldats dans la benne |
| B6 car de la Route 9 | 1 routier et 2 touristes le jour, 1 routier la nuit |
| S1 bateau privé de Halcyon | un garde privé à la barre, 2 touristes et 1 garde le jour |
| S2 vedette des trafiquants | un contrebandier à la barre, 2 de jour et 3 de nuit à bord |
| S3 bateaux de pêche de Northwick | des pêcheurs |
| S4 hydroglisseur des bayous | la nuit, 2 contrebandiers |
| H1 navette des plateformes | 3 ouvriers le jour, 1 la nuit |
| H2 hélicoptère d’ARGOS | 2 agents d’ARGOS |

---

## 6. Population par type de zone

### 6.1 Les règles de peuplement

Le monde est découpé en cellules. Les humains n’existent qu’autour du chasseur.

| Valeur des données | Nombre | Ce que cela veut dire |
| --- | --- | --- |
| `cellMeters` | 64 | une cellule est un carré de 64 m de côté |
| `activeRadius` | 150 | les humains apparaissent dans un rayon de 150 m autour du chasseur |
| `despawnRadius` | 220 | ils disparaissent au-delà de 220 m |
| `maxActive` | 36 | jamais plus de 36 humains en même temps |
| `respawnMinutes` | 20 | un lieu vidé se repeuple après 20 minutes |

### 6.2 Les vingt-sept types de zone

Chaque zone de l’archipel a un type (`stamp`). Le type donne la population de base, de jour et de nuit. La dernière colonne est `perCell` en pourcentage : la part des cellules de la zone qui sont peuplées.

| Type de zone | Ce que c’est | De jour | De nuit | Cellules peuplées |
| --- | --- | --- | --- | --- |
| `city` | grande ville | 5 citadins, 3 employés de bureau, 1 touriste, 1 policier | 2 citadins, 1 sans-abri, 1 policier | 90 % |
| `town` | petite ville | 4 citadins, 2 villageois, 1 policier | 1 citadin, 1 policier | 70 % |
| `village` | village | 4 villageois | 1 villageois | 60 % |
| `suburb` | quartier résidentiel | 3 citadins, 1 garde de sécurité privée | 2 gardes de sécurité privée | 50 % |
| `industrial` | zone industrielle | 4 ouvriers, 1 vigile | 2 vigiles | 50 % |
| `port` | port | 4 dockers, 1 douanier | 1 vigile, 1 douanier | 60 % |
| `refinery` | raffinerie | 3 ouvriers, 2 gardes de sécurité privée | 3 gardes de sécurité privée | 50 % |
| `mall` | centre commercial | 6 citadins, 2 vigiles | 2 vigiles | 80 % |
| `parking` | parking | 3 citadins, 1 vigile | 1 vigile | 50 % |
| `fair` | parc d’attractions | 5 touristes, 2 forains, 1 vigile | 1 vigile | 80 % |
| `waterpark` | parc aquatique | 5 touristes, 1 vigile | 1 vigile | 70 % |
| `zoo` | zoo | 4 touristes, 1 employé de bureau, 1 vigile | 1 vigile | 60 % |
| `stadium` | stade | 2 citadins, 2 vigiles | 1 vigile | 40 % |
| `racetrack` | circuit | 3 touristes, 1 vigile | 1 vigile | 40 % |
| `airport` | aéroport | 4 touristes, 1 pilote, 2 policiers | 2 policiers | 60 % |
| `airfield` | aérodrome | 2 pilotes, 1 vigile | 1 vigile | 40 % |
| `marina` | marina | 3 touristes, 1 pêcheur, 1 garde de sécurité privée | 1 garde de sécurité privée | 60 % |
| `pier` | jetée | 4 touristes, 1 forain | 1 vigile | 70 % |
| `beach` | plage | 5 touristes, 1 policier | personne | 70 % |
| `park` | parc | 3 citadins, 1 policier | 1 sans-abri | 50 % |
| `lake` | lac | 2 randonneurs, 1 employé de bureau | 1 garde de sécurité privée | 30 % |
| `construction` | chantier | 4 ouvriers | 1 vigile | 50 % |
| `lighthouse` | phare | 1 pêcheur | 1 pêcheur | 50 % |
| `prison` | prison | 4 gardiens de prison | 4 gardiens de prison | 90 % |
| `camp` | camp | personne | personne | 80 % |
| `ruins` | ruines | personne | personne | 40 % |
| `none` | nature, sans bâti | personne | personne | 15 % |

**Ce qu’il faut retenir.**

- Le jour appartient aux civils. La nuit appartient aux gens armés. Dans presque tous les lieux, les civils partent le soir et il reste un vigile, un garde ou un policier.
- Les types `camp`, `ruins` et `none` sont vides par eux-mêmes. Ils ne sont peuplés que par les ajouts de l’île (section 7). Leur pourcentage dit seulement où ces ajouts se placent : serrés dans un camp (80 %), très dispersés dans la nature (15 %).
- La plage est le seul lieu bâti vide la nuit. La prison et le phare sont les seuls lieux qui ne changent pas entre le jour et la nuit.

---

## 7. Île par île, zone par zone

Les îles sont rangées du nord au sud, dans le même ordre que [Le monde vivant](ISLES_MONDE_VIVANT_20261128.md), section 9. Les îlots Blackrock et Ironhook viennent à la fin. Calder, première île à peupler selon la décision du 28 novembre, est en 7.4.

Comment lire les tableaux :

- **Type de zone** : le `stamp` de la zone dans `islesArchipelagoV1.json`.
- **De jour, De nuit** : la population du type de zone (section 6.2), puis, après « ; + », les ajouts de l’île pour cette zone (`people.islands`). Quand le type de zone est vide, seuls les ajouts sont écrits.
- **personne** : les données ne placent personne.
- **Ce que ça change pour la chasse** : proposé par cette fiche, d’après la fiche des zones.
- **Factions** : la liste `factions` de l’île, telle qu’elle est dans les données.

Les quinze îles et Blackrock comptent 97 zones. Ironhook n’a pas de zone dans les données.

### 7.1 Île 13 — Frost Isle

- **Service qui répond à l’alerte :** aucun.
- **Factions :** garde de sécurité privée, chasseur de gros gibier.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 13.1 Northwick | `village` | 4 villageois ; + 3 pêcheurs | 1 villageois ; + 1 pêcheur | Village entièrement civil : aucune proie, sept témoins le jour. |
| 13.2 La station polaire | `industrial` | 4 ouvriers, 1 vigile ; + 3 chercheurs, 1 garde de sécurité privée | 2 vigiles ; + 1 garde de sécurité privée | La nuit, il ne reste que trois gardes et plus aucun civil : c’est le moment d’entrer. |
| 13.3 Le glacier | `none` | 2 chasseurs de gros gibier | personne | Deux tireurs à 34 m sur un terrain sans couvert : approcher par les crevasses, pas par la calotte. |

### 7.2 Île 7 — Highland Isle

- **Service qui répond à l’alerte :** aucun.
- **Factions :** contrebandier.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 7.1 La lande | `croft` | 1 berger, 1 chien ; + 1 berger | 1 berger | Un seul témoin sur tout le plateau. Il garde un fusil : interdit au calme, proie dès qu’il épaule (section 3.3). |
| 7.2 Les falaises | `none` | personne | 2 contrebandiers | Les seules proies de l’île, de nuit seulement, au bord du vide. |
| 7.3 L’église et le cimetière | `ruins` | personne | personne | Vide : le repaire de la crypte est sûr. L’échange nocturne de la fiche des zones n’est pas encore dans les données. |
| 7.4 Le phare | `camp` | 1 pêcheur | 1 pêcheur | Le gardien est un civil, de jour comme de nuit : monter au point de vue sans être vu. |

### 7.3 Île 2 — Hollowpine

- **Service qui répond à l’alerte :** police.
- **Factions :** policier, garde forestier.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 2.1 Forêt de pins | `sawmill` | 3 bûcherons, 1 ouvrier ; + 1 garde forestier, 2 randonneurs | personne | Le garde forestier est une proie digne, mais il prévient la police et deux randonneurs peuvent tout voir. |
| 2.2 Montagne et lac | `none` | 2 randonneurs, 1 garde forestier | personne | Même situation qu’en forêt, sur un terrain plus ouvert. La nuit, la montagne est vide. |
| 2.3 Maple Hollow, zone résidentielle | `village` | 4 villageois | 1 villageois | Aucune proie. C’est le terrain de test du code : tout le monde y est interdit. |
| 2.4 Petite ville de Maple Hollow | `town` | 4 citadins, 2 villageois, 1 policier | 1 citadin, 1 policier | Un seul policier, entouré de civils le jour. La nuit, il n’a plus qu’un témoin. |
| 2.5 Zone du lycée | `village` | 4 villageois ; + 6 lycéens | 1 villageois | Dix civils et aucune proie le jour : zone interdite au combat de jour. |
| 2.6 Parc de Maple Hollow | `none` | 3 randonneurs | personne | Trois témoins le jour, personne la nuit. Les dealers de nuit de la fiche des zones ne sont pas encore dans les données. |
| 2.7 Harvest Flats, zone agricole | `farm` | 3 fermiers, 1 chien ; + 4 fermiers | 1 fermier, 1 chien ; + 1 fermier | Les fermiers gardent un fusil : interdits au calme, ils font la battue dès qu’ils ont vu le chasseur (section 3.3). |

### 7.4 Île 4 — Calder

- **Service qui répond à l’alerte :** police.
- **Factions :** policier, garde de sécurité privée, homme des Docks, homme des Hauteurs, homme du cartel.

Calder est pleine de civils le jour : chasser y est difficile. Elle est plus armée la nuit. Les gangs ne sortent que la nuit ; le cartel tient Little Harbor de jour comme de nuit.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 4.1 Downtown, le centre d’affaires | `city` | 5 citadins, 3 employés de bureau, 1 touriste, 1 policier ; + 2 gardes de sécurité privée | 2 citadins, 1 sans-abri, 1 policier | Trois proies pour neuf témoins le jour : chasser par les toits, là où les employés ne regardent pas. |
| 4.2 Old Harbor | `city` | 5 citadins, 3 employés de bureau, 1 touriste, 1 policier | 2 citadins, 1 sans-abri, 1 policier ; + 4 hommes des Docks | Le fief des Docks : quatre proies la nuit, qui ne préviennent pas la police. |
| 4.3 Midtown | `city` | 5 citadins, 3 employés de bureau, 1 touriste, 1 policier | 2 citadins, 1 sans-abri, 1 policier | Aucun gang, la foule la plus dense : presque impossible de jour. |
| 4.4 Commons Park | `park` | 3 citadins, 1 policier | 1 sans-abri | La nuit, il n’y a aucune proie et un seul témoin : un passage, pas un terrain de chasse. |
| 4.5 Uptown | `city` | 5 citadins, 3 employés de bureau, 1 touriste, 1 policier | 2 citadins, 1 sans-abri, 1 policier | Quartier sans faction : le policier est la seule proie, de jour comme de nuit. |
| 4.6 The Heights | `city` | 5 citadins, 3 employés de bureau, 1 touriste, 1 policier | 2 citadins, 1 sans-abri, 1 policier ; + 4 hommes des Hauteurs | Le fief des Hauteurs : quatre proies la nuit, sur des toits continus. |
| 4.7 Little Harbor | `city` | 5 citadins, 3 employés de bureau, 1 touriste, 1 policier ; + 2 hommes du cartel | 2 citadins, 1 sans-abri, 1 policier ; + 4 hommes du cartel | Le cartel tient le quartier de jour comme de nuit. Il vaut 20 d’honneur, plus que les gangs. |
| 4.8 Riverside | `city` | 5 citadins, 3 employés de bureau, 1 touriste, 1 policier | 2 citadins, 1 sans-abri, 1 policier ; + 2 hommes des Docks, 2 hommes des Hauteurs | Les deux gangs rivaux s’y croisent la nuit : le passage sous la voie rapide permet de les prendre sans témoin. |
| 4.9 Les collines du nord, le lac et le barrage | `lake` | 2 randonneurs, 1 employé de bureau | 1 garde de sécurité privée | Zone peu peuplée (30 % des cellules). La nuit, un garde seul au barrage. |
| 4.10 Le dessous de Calder | `none` | 2 sans-abri | 2 contrebandiers | Le jour, deux civils dans les tunnels : passer sans les toucher. La nuit, deux proies sans aucun témoin. |
| 4.11 Richou, quartier résidentiel | `suburb` | 3 citadins, 1 garde de sécurité privée | 2 gardes de sécurité privée | La nuit, il n’y a plus de civil dehors : deux gardes, qui ne préviennent pas la police. |
| 4.12 Marina de Richou | `marina` | 3 touristes, 1 pêcheur, 1 garde de sécurité privée | 1 garde de sécurité privée | Un garde seul la nuit sur les pontons : cible facile, mais l’eau trahit le camouflage. |
| 4.13 Calder Beach | `beach` | 5 touristes, 1 policier | personne | Foule le jour, déserte la nuit : le seul lieu bâti de Calder sans personne la nuit. |
| 4.14 Le Big Ball et le circuit | `racetrack` | 3 touristes, 1 vigile | 1 vigile | Un vigile de jour comme de nuit. Il vaut peu d’honneur (10) et il prévient la police. |
| 4.15 Le chantier et la vieille ville | `construction` | 4 ouvriers | 1 vigile ; + 3 hommes des Hauteurs | Interdit le jour (ouvriers seulement). La nuit, quatre proies sur les poutres. |
| 4.16 Aéroport de Calder (Jumelle ouest) | `airport` | 4 touristes, 1 pilote, 2 policiers | 2 policiers | Très surveillé : deux policiers en permanence, donc une alerte police presque sûre. |
| 4.17 Complexe sportif des Jumelles (Jumelle est) | `stadium` | 2 citadins, 2 vigiles | 1 vigile | Peu de monde hors des soirs de match. Les foules de match ne sont pas encore dans les données. |

### 7.5 Île 11 — Solana

- **Service qui répond à l’alerte :** police.
- **Factions :** policier, contrebandier.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 11.1 Porto Solana | `village` | 4 villageois | 1 villageois | Zone civile : aucune proie dans les données, même si la police répond à l’alerte sur l’île. |
| 11.2 Les terrasses | `none` | 3 fermiers | personne | Trois civils dans les vignes : les murets servent à passer, pas à chasser. |
| 11.3 La garrigue | `none` | 1 randonneur | personne | Un témoin isolé. Les chasseurs armés de la fiche des zones ne sont pas encore dans les données. |
| 11.4 Les ruines antiques | `ruins` | 3 touristes, 1 archéologue | personne | Quatre civils le jour. La nuit, le repaire de la citerne se rejoint sans témoin. |
| 11.5 Les calanques | `none` | personne | 3 contrebandiers | Les seules proies de l’île : la livraison de nuit, à surprendre depuis les falaises. |

### 7.6 Île 1 nord — Grayhaven

- **Service qui répond à l’alerte :** armée.
- **Factions :** soldat, agent d’ARGOS, charognard de la quarantaine.

C’est l’île la plus dangereuse : l’armée répond, et le niveau 3 fait venir quatre agents d’ARGOS de plus. Les civils que le type de zone place dans la ville abandonnée posent un problème de cohérence : voir la section 8.2, écart 3.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 1N.1 Les Hauts | `none` | 1 soldat | personne | Un soldat seul au relais radio le jour : l’arrivée discrète par le nord. |
| 1N.2 Le mur | `ruins` | 4 soldats | 4 soldats | Garnison permanente, qui prévient l’armée. La brèche reste la seule entrée sans alerte. |
| 1N.3 Site de l’incident | `ruins` | 3 agents d’ARGOS, 2 chercheurs | 3 agents d’ARGOS | Trois vues thermiques en permanence : le camouflage n’y protège qu’à 14 m. Les chercheurs sont interdits. |
| 1N.4 Ashgrove, ville abandonnée | `town` | 4 citadins, 2 villageois, 1 policier ; + 3 charognards de la quarantaine | 1 citadin, 1 policier ; + 4 charognards de la quarantaine | Les charognards sont les proies : fragiles (80 de vie), peu précis, et ils ne préviennent personne. |
| 1N.5 Banlieue figée | `village` | 4 villageois | 1 villageois ; + 2 charognards de la quarantaine | Deux charognards isolés la nuit : chasse silencieuse de jardin en jardin, près du repaire. |
| 1N.6 Port d’Ashgrove | `town` | 4 citadins, 2 villageois, 1 policier ; + 2 soldats | 1 citadin, 1 policier ; + 2 contrebandiers | Soldats le jour, contrebandiers la nuit : arriver par la mer de nuit évite l’armée. |

### 7.7 Île 12 — Saltmarsh

- **Service qui répond à l’alerte :** aucun.
- **Factions :** contrebandier, garde de sécurité privée.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 12.1 Les bayous | `none` | 1 pêcheur | 2 contrebandiers | Un civil le jour, deux proies la nuit, très dispersés : l’eau trahit le camouflage partout. |
| 12.2 Bayou Cross | `village` | 4 villageois ; + 3 villageois | 1 villageois ; + 1 villageois | Sept civils le jour, deux la nuit, aucune proie : village à contourner. |
| 12.3 La raffinerie | `industrial` | 4 ouvriers, 1 vigile ; + 3 ouvriers, 2 gardes de sécurité privée | 2 vigiles ; + 3 gardes de sécurité privée | La nuit, cinq proies et aucun civil : le plus gros combat de l’île, sans renfort possible. |
| 12.4 Le delta | `none` | personne | 3 contrebandiers | Trois proies la nuit sur des bancs de vase sans point haut : approche par l’eau. |

### 7.8 Île 3 — Ember

- **Service qui répond à l’alerte :** aucun.
- **Factions :** garde de sécurité privée, agent d’ARGOS.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 3.1 Le volcan | `none` | 2 chercheurs, 1 agent d’ARGOS | personne | Un agent d’ARGOS seul, sans renfort : 30 d’honneur. Mais il a la vue thermique et deux civils à côté de lui. |
| 3.2 Sulfur Springs et la géothermie | `village` | 4 villageois ; + 3 touristes, 2 ouvriers | 1 villageois ; + 1 garde de sécurité privée | Neuf civils le jour : zone civile. La nuit, un garde seul près de la centrale. |
| 3.3 Le Vieux Port | `none` | 2 pêcheurs | 2 contrebandiers | Le port change de mains à la nuit : les pêcheurs partent, les contrebandiers arrivent. |

### 7.9 Île 6 — Eastbank

- **Service qui répond à l’alerte :** police.
- **Factions :** policier, vigile.

Le jour, l’île est pleine de civils et les seules proies sont des vigiles (10 d’honneur). La nuit, tout ferme : il reste un ou deux vigiles par lieu, et un gang au parc d’attractions.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 6.1 Bayview, le grand centre commercial | `mall` | 6 citadins, 2 vigiles | 2 vigiles | Fermé la nuit : un terrain de chasse vide et éclairé, avec deux vigiles. |
| 6.2 Le zoo et le grand parc | `zoo` | 4 touristes, 1 employé de bureau, 1 vigile | 1 vigile | Un vigile seul la nuit. Les fauves du zoo sont une autre affaire : voir la fiche des zones. |
| 6.3 Parc d’attractions | `fair` | 5 touristes, 2 forains, 1 vigile | 1 vigile ; + 3 hommes des Docks | La seule vraie chasse de l’île : trois hommes des Docks la nuit, sur les rails et dans le noir. |
| 6.4 Gull Pier et les boutiques du front de mer | `pier` | 4 touristes, 1 forain | 1 vigile | Aucune proie le jour. La nuit, un vigile seul au-dessus de l’eau. |
| 6.5 Parc aquatique | `waterpark` | 5 touristes, 1 vigile | 1 vigile | L’eau trahit le camouflage : ne pas traverser les bassins devant le vigile. |
| 6.6 Parking aérien et rue commerçante | `parking` | 3 citadins, 1 vigile | 1 vigile | Étages ouverts : un vigile peut voir et être vu d’un niveau à l’autre. |
| 6.7 Petit aéroport d’Eastbank | `airfield` | 2 pilotes, 1 vigile | 1 vigile | Peu peuplé (40 % des cellules) : les hangars de nuit sont presque vides. |
| 6.8 Les hauteurs | `none` | 2 randonneurs | personne | Deux témoins le jour sur le seul point de vue de l’île ; libre la nuit. |
| 6.9 Bouche d’égout et collecteurs | `none` | personne | 2 contrebandiers | Traverser l’île sans être vu le jour. La nuit, deux proies sous terre, sans témoin. |

### 7.10 Île 1 sud — Redmesa

- **Service qui répond à l’alerte :** police.
- **Factions :** policier, soldat, agent d’ARGOS, biker, milicien de la mine.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 1S.1 Désert ouvert et canyons | `none` | 1 randonneur | personne | Presque vide. Aucun couvert : c’est la faune, pas les humains, qu’on y chasse. |
| 1S.2 La Route 9 | `motel` | 2 routiers, 1 citadin ; + 2 routiers | 1 routier ; + 2 bikers | Des civils le jour ; la nuit, les bikers tiennent le motel autour du dernier routier. |
| 1S.3 Dustwater | `town` | 4 citadins, 2 villageois, 1 policier | 1 citadin, 1 policier ; + 3 bikers | Le policier tient le rôle du shérif. La nuit, le repaire des bikers s’ouvre : trois proies qui ne préviennent personne. |
| 1S.4 Mine et Speedway | `mine` | 4 ouvriers, 2 miliciens ; + 3 ouvriers, 1 milicien | 2 miliciens ; + 1 milicien | Sept ouvriers le jour, gardés par la milice. La nuit, trois miliciens et plus un civil. |
| 1S.5 Zone militaire cachée | `industrial` | 4 ouvriers, 1 vigile ; + 4 soldats, 1 agent d’ARGOS | 2 vigiles ; + 4 soldats, 1 agent d’ARGOS | La zone la plus armée hors de Grayhaven : sept proies la nuit, dont une vue thermique. |
| 1S.6 Sous-sols du désert | `none` | personne | personne | Vide dans les données : le repaire de la grotte est sûr. L’installation d’ARGOS de la fiche des zones reste à peupler. |

### 7.11 Île 14 — Tallgrass

- **Service qui répond à l’alerte :** aucun.
- **Factions :** chasseur de gros gibier, braconnier, garde forestier.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 14.1 La savane | `none` | 1 chasseur de gros gibier | personne | Un tireur à 34 m dans les herbes hautes : il chasse à découvert, comme le Yautja. |
| 14.2 Le lodge Halcyon | `ruins` | personne | 3 braconniers | Vide le jour : le repaire de la cave est libre. La nuit, trois braconniers l’occupent. |
| 14.3 Le ranch et le safari-camp | `camp` | 3 chasseurs de gros gibier, 2 touristes | 2 chasseurs de gros gibier | Le camp des chasseurs. La nuit, les touristes sont partis : deux proies à 20 d’honneur, sans témoin. |
| 14.4 Le point d’eau | `none` | 1 garde forestier | personne | Le garde surveille la mare le jour ; au crépuscule, toute la faune y vient et il n’y a plus personne. |
| 14.5 L’aérodrome de brousse | `camp` | 1 pilote | personne | Un civil le jour, personne la nuit : aucune proie humaine ici. |

### 7.12 Île 8 — Halcyon Cay

- **Service qui répond à l’alerte :** aucun.
- **Factions :** garde de sécurité privée.

Toute l’île est gardée par la sécurité privée. Elle ne prévient personne et personne ne vient : ce sont les gardes déjà sur place qui font toute la défense.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 8.1 Le manoir | `village` | 4 villageois ; + 3 gardes de sécurité privée, 2 employés de bureau | 1 villageois ; + 4 gardes de sécurité privée | Le cœur de la défense : quatre gardes la nuit, un seul civil. Le personnel est interdit. |
| 8.2 Les jardins et la plage | `none` | 2 touristes, 1 garde de sécurité privée | personne | Vide la nuit : l’arrivée à la nage par la plage se fait sans témoin. |
| 8.3 La jungle privée | `none` | 1 garde de sécurité privée | personne | Un garde isolé le jour, sous le couvert : la proie la plus facile de l’île. |
| 8.4 L’embarcadère | `none` | 2 gardes de sécurité privée | 2 gardes de sécurité privée | Deux gardes en permanence sur le quai : il faut les passer pour saboter le yacht. |

### 7.13 Île 5 — Steelwater

- **Service qui répond à l’alerte :** police.
- **Factions :** vigile, garde de sécurité privée, homme des Docks, douanier.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 5.1 Zone des entrepôts | `industrial` | 4 ouvriers, 1 vigile | 2 vigiles | Ouvriers le jour, deux vigiles la nuit : le combat en hauteur dans les entrepôts se joue de nuit. |
| 5.2 Le port | `port` | 4 dockers, 1 douanier | 1 vigile, 1 douanier ; + 3 hommes des Docks | Cinq proies la nuit, mais le vigile et le douanier préviennent la police ; les Docks, non. |
| 5.3 Usine de viande et quartier des usines | `industrial` | 4 ouvriers, 1 vigile | 2 vigiles | La source de viande du joueur : y passer de nuit, quand il ne reste que deux vigiles. |
| 5.4 Entrepôts sud et zone d’usine | `industrial` | 4 ouvriers, 1 vigile | 2 vigiles | Même peuplement que les entrepôts du nord : une zone de passage. |
| 5.5 Aéroport de fret | `airfield` | 2 pilotes, 1 vigile | 1 vigile | Peu peuplé (40 % des cellules) : les hangars de nuit n’ont qu’un vigile. |
| 5.6 Îles-barrières | `none` | personne | 3 contrebandiers | Trois proies la nuit sur une langue de sable, loin de tout témoin. |
| 5.7 Zone des conteneurs | `port` | 4 dockers, 1 douanier | 1 vigile, 1 douanier ; + 3 hommes des Docks | Le labyrinthe : cinq proies la nuit entre les piles, à prendre une par une depuis le sommet. |
| 5.8 Raffinerie lourde | `refinery` | 3 ouvriers, 2 gardes de sécurité privée | 3 gardes de sécurité privée | Les gardes ne préviennent personne, mais le plasma près des cuves met le feu : y chasser aux lames. |
| 5.9 Le phare | `lighthouse` | 1 pêcheur | 1 pêcheur | Le gardien est un civil, toujours là : monter au point de vue sans être vu. |
| 5.10 L’île du hangar caché | `industrial` | 4 ouvriers, 1 vigile ; + 2 agents d’ARGOS, 2 gardes de sécurité privée | 2 vigiles ; + 3 agents d’ARGOS | Le hangar du vaisseau : trois vues thermiques la nuit. Le lieu le plus dur de l’île. |

### 7.14 Île 9 — Verdant

- **Service qui répond à l’alerte :** aucun.
- **Factions :** braconnier, garde forestier.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 9.1 L’autel yautja | `camp` | personne | personne | Aucun humain : c’est le lieu du chasseur. |
| 9.2 Les chutes et le repaire | `camp` | personne | personne | Aucun humain : le repaire est sûr. Le garde de la petite centrale n’est pas encore dans les données. |
| 9.3 Le fleuve | `none` | 1 pêcheur | personne | Un civil sur l’eau le jour. L’eau révèle le camouflage : traverser aux gués loin de lui. |
| 9.4 Camp des braconniers | `camp` | 4 braconniers | 4 braconniers | Le cœur de la chasse humaine de l’île : quatre proies en permanence, sans renfort. |
| 9.5 Fouilles archéologiques | `camp` | 2 archéologues, 2 gardes de sécurité privée | 2 gardes de sécurité privée | Les archéologues sont interdits ; leurs gardes sont des proies. La nuit, les gardes sont seuls. |
| 9.6 Piste cachée | `camp` | 2 braconniers, 1 pilote | 2 braconniers | Le pilote est un civil : la nuit, il n’est plus là et les deux braconniers restent seuls. |
| 9.7 Port-Tahren | `village` | 4 villageois ; + 4 villageois | 1 villageois ; + 1 villageois | Huit civils le jour : le refuge des témoins. Un témoin qui y arrive donne l’alerte. |
| 9.8 La canopée | `none` | personne | personne | Aucun humain en hauteur : la canopée est la route sûre entre les camps. |

### 7.15 Île 10 — The Shallows

- **Service qui répond à l’alerte :** aucun.
- **Factions :** contrebandier.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| 10.1 Coral Key | `village` | 4 villageois ; + 2 pêcheurs | 1 villageois | Zone civile : six témoins le jour, aucune proie. |
| 10.2 Les mangroves et les passes | `none` | personne | personne | Aucun humain : le danger vient de la marée et de la faune. |
| 10.3 L’épave du Meridian | `ruins` | personne | personne | Vide dans les données : le repaire de l’épave est sûr. Les trafiquants d’armes de la fiche des zones restent à placer. |
| 10.4 Le ponton des trafiquants | `camp` | 3 contrebandiers | 4 contrebandiers | La seule chasse humaine du chapelet : trois ou quatre proies sur pilotis, à prendre par le dessous du ponton. |
| 10.5 Le phare des Shallows | `camp` | 1 pêcheur | personne | Le gardien est un civil, présent le jour seulement : le point de vue est libre la nuit. |

### 7.16 Îlot Blackrock

- **Service qui répond à l’alerte :** armée.
- **Factions :** gardien de prison, détenu mutin.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| B.1 Prison fédérale de Blackrock | `prison` | 4 gardiens de prison, 3 détenus ; + 2 détenus, 1 mutin | 4 gardiens de prison | Le lieu le plus densément gardé, sans heure creuse. Les gardiens préviennent l’armée. Les détenus de la cour sont interdits ; le mutin armé est une proie. |

### 7.17 Îlot Ironhook

- **Service qui répond à l’alerte :** armée.
- **Factions :** soldat, agent d’ARGOS.
- **Entrée :** interdite. Entrer dans un rayon de 180 m d’une zone met l’alerte au moins à 3, même sans témoin (mode, section 12).

Depuis le 28 novembre, l’îlot a quatre zones (`islesArchipelagoV1.json`) et sa garnison (`people.islands.ironhook`). Chaque zone remplace la table de son type (`replace`) : aucun civil n’y vit.

| Zone | Type de zone | De jour | De nuit | Ce que ça change pour la chasse |
| --- | --- | --- | --- | --- |
| I.1 Base d’Ironhook | base militaire | 6 soldats | 5 soldats | le cœur du siège d’Ironhook : une seule porte gardée |
| I.2 Chantier naval et abri de sous-marins | port | 3 soldats, 2 ouvriers | 3 soldats | entrée possible par l’eau, sous les quais |
| I.3 Laboratoire d’ARGOS | industrie | 4 agents d’ARGOS, 2 chercheurs | 4 agents d’ARGOS | vue thermique : le camouflage ne protège qu’à distance |
| I.4 Piste d’Ironhook | aérodrome | 3 soldats, 1 pilote | 2 soldats | la piste est à découvert ; les hangars cachent |

**Hors de l'îlot : le sergent Malek (I-PNJ-18).** Ce sergent de la garnison vend des fusils aux contrebandiers, de nuit, à la cabane du Rocher aux Mouettes (GR.1). Il est armé : c'est une proie digne, comme les deux contrebandiers qui l'accompagnent. Le pêcheur de la cabane reste interdit. Le joueur apprend son nom par la radio de la garnison : « Sergent Malek, vous n'êtes pas à votre poste. » Le carnet pris sur lui donne la ronde de la digue d'Ironhook (mission SU-MOU-01, drapeau `intel-mouettes`). Ajouté le 13 décembre 2026.

**Nihon : l'étape du cordon.** C'est la mission SU-NIH-02 « Le dernier cordon » (décision du 13 décembre 2026, 2e série). ARGOS y garde son dernier relais au phare du sud (15.7), avec des agents armés ; les chercheurs restent interdits. Le drapeau `nihon-cordon-down` lève la surveillance de l'île, puis la légendaire Lune-Fendue peut apparaître de nuit.

### 7.18 Entrées interdites

Entrer dans ces zones met l’alerte au moins à ce niveau, sans témoin (`people.restricted`, rayon 180 m autour de l’ancre ; une alerte plus haute n’est jamais baissée).

| Zone | Niveau |
| --- | --- |
| 1N.2 Le mur | 3 |
| 1S.5 Zone militaire cachée | 2 |
| B.1 Prison fédérale de Blackrock | 2 |
| I.1 à I.4 Ironhook | 3 |

---

## 8. Ce qui reste proposé et à valider

### 8.1 Ce qui ne vient pas des anciennes fiches

Les anciennes fiches donnaient les catégories d’humains, leur statut au code, les factions par île et les colonnes « Qui y est ». Tout le reste est proposé par les données du 28 novembre.

| N° | Point | Ce qui est proposé |
| --- | --- | --- |
| 1 | Valeurs de la faute | honneur − 100 et alerte 2 |
| 2 | Liste des types | trente-deux types : seize civils, seize armés, avec leurs noms |
| 3 | Valeurs de combat | vie, dégâts, portée, cadence, précision et vitesse des seize types armés ; vie et vitesse des civils |
| 4 | Honneur par type | 10 (vigile, charognard), 15, 20 (cartel, soldat, chasseur de gros gibier) et 30 (unité tactique, agent d’ARGOS) |
| 5 | Qui appelle qui | six types préviennent un service ; les autres ne préviennent personne |
| 6 | Perception | les neuf valeurs de la section 4 |
| 7 | Alerte | trois niveaux, rayons de 80, 140 et 200 m, retombée en 25 secondes |
| 8 | Renforts par service | police : 2 policiers, 4 policiers, 4 unités tactiques, 5 soldats, 4 agents d’ARGOS ; armée : 3 soldats, 5 soldats, 2 agents d’ARGOS et 2 soldats, 6 soldats, 5 agents d’ARGOS ; service de chaque île |
| 9 | Service de renfort par île | police sur six îles, armée sur Grayhaven, Blackrock et Ironhook, aucun sur huit îles |
| 10 | Règles de peuplement | cellule de 64 m, rayons de 150 et 220 m, 36 humains au plus, repopulation en 20 minutes |
| 11 | Effectifs par type de zone | les vingt-sept lignes de la section 6.2 et leurs pourcentages |
| 12 | Ajouts par île et par zone | tous les ajouts de la section 7 |
| 13 | Colonne « Ce que ça change pour la chasse » | toute la dernière colonne de la section 7 ; écrite par cette fiche |
| 14 | Lectures de la fiche | unité des vitesses (mètres par seconde), cône de 145°, sens de `reportSeconds`, de `decaySeconds` et de `perCell` |

### 8.2 Écarts à trancher

| N° | Écart | Ce qui est établi | Ce que disent les données `people` | Choix possibles |
| --- | --- | --- | --- | --- |
| 1 | Nombre de niveaux d’alerte | le mode décrit cinq marques : unité tactique à 3, armée à 4, ARGOS à 5 | trois niveaux ; l’armée et ARGOS sont un service à part, par île | **tranché le 28 novembre : cinq niveaux** (section 5.1) |
| 2 | Îles sans police | la règle de cohérence cite six îles | huit îles ont le service « aucun » : les six, plus Ember et Saltmarsh | **tranché** : la règle cite maintenant les huit îles |
| 3 | Civils dans la quarantaine | Grayhaven est une zone évacuée depuis 2003 : charognards, garnison, ARGOS | le type `town` met des citadins, des villageois et un policier à 1N.4 et à 1N.6 ; le type `village` met des villageois à 1N.5 | **tranché** : 1N.4, 1N.5 et 1N.6 remplacent la table de leur type (`replace`) ; charognards, soldats et contrebandiers seulement |
| 4 | Sens de `faultAlert` | le mode dit qu’un non-combattant tué fait monter l’alerte | la valeur est 2, sans dire si l’alerte monte de 2 ou passe au niveau 2 | **tranché par le code** : l’alerte monte de 2 niveaux |
| 5 | Vue thermique et nuit | le camouflage doit toujours aider | un spécialiste voit le chasseur camouflé à 14 m, mais un chasseur sans camouflage, de nuit, à 12 m seulement | donner aussi 14 m ou plus au spécialiste contre un chasseur sans camouflage ; ou accepter l’écart |
| 6 | Panique de nuit | un civil panique quand il voit le chasseur | distance de panique 14 m, vue de nuit 12 m | dire que la panique vient aussi du bruit ; ou ramener la panique à la vue |
| 7 | Champ `calls` et service de l’île | — | des types qui préviennent la police vivent sur des îles sans service (garde forestier à 14.4, vigiles à 13.2 et à 12.3) ; les soldats de 1S.5 préviennent l’armée alors que Redmesa répond par la police | dire lequel des deux commande : le type ou l’île |
| 8 | Factions sans place, et l’inverse | la liste `factions` devrait dire qui tient l’île | policier cité à Eastbank et à Solana mais placé nulle part ; garde forestier cité à Verdant mais placé nulle part ; agent d’ARGOS placé à 5.10, hommes des Docks à 6.3, contrebandiers sur plusieurs îles, sans être cités | **tranché** : les listes `factions` suivent maintenant les zones |
| 9 | Ironhook vide | base de la garnison et d’ARGOS, sommet du mode ; y entrer met l’alerte à 3 | aucune zone, aucun habitant | **tranché** : quatre zones et leur garnison (section 7.17) |
| 10 | Villageois comptés deux fois | la chasse libre de Verdant met 4 villageois le jour et 1 la nuit à Port-Tahren | 9.7 : 4 + 4 le jour, 1 + 1 la nuit ; même chose à 12.2 (4 + 3, 1 + 1) | **tranché** : les ajouts de 9.7 et de 12.2 sont retirés, il ne reste que la table du village |
| 11 | Raffinerie de Saltmarsh | la fiche des zones dit : raffinerie abandonnée, tenue par des contrebandiers | 12.3 : sept ouvriers, un vigile et deux gardes le jour | **tranché** : 12.3 est tenue par des contrebandiers (3 le jour, 4 la nuit) et remplace la table industrielle |
| 12 | Gardiens de phare | les gardiens de phare sont des civils (7.4, 5.9, 10.5) | pas de type « gardien de phare » : c’est un pêcheur | garder le pêcheur ; ou ajouter un type |
| 13 | Fermiers et bergers armés | la fiche des zones parle d’un berger armé (7.1) et de fermiers armés pour la battue (2.7) | le fermier est sans arme, donc toujours interdit | **tranché le 28 novembre** : fermier, berger et bûcheron gardent une arme ; interdits au calme, proies dès qu’ils épaulent (section 3.3) |
| 14 | Renforts à Verdant | la chasse libre de Verdant (carte à part) envoie gardes forestiers, hélicoptère, unité tactique et chiens | dans l’archipel, personne ne répond à Verdant | dire laquelle des deux règles vaut pour l’archipel |
| 15 | Gens des anciennes fiches sans type | bikers et milice de la mine (Redmesa), bûcherons (Hollowpine), détenus et prisonniers (Blackrock), chiens | aucun type pour eux | **tranché le 28 novembre** : types `biker`, `milice`, `bucheron`, `detenu`, `mutin` et `chien` (section 3.4) |
| 16 | Entrées qui déclenchent l’alerte | être vu au mur (1N.2) met l’alerte à 3 ; entrer dans la zone militaire (1S.5) la met à 2 | rien dans `people` | **tranché** : `people.restricted` (section 7.18) |
| 17 | Heures du jour et de la nuit | — | les données ne disent pas à quelle heure on passe de « jour » à « nuit » | reprendre l’horloge du monde vivant ; heure à fixer |

### 8.3 À transmettre

- **Au narrative-director :** les écarts 1, 3, 9, 11 et 14 touchent au canon. Aucun n’est tranché ici.
- **Au game-designer :** les écarts 4, 5, 6, 7 et 17, et toutes les valeurs de la section 8.1. Ce sont des règles de jeu : cette fiche les décrit, elle ne les décide pas.
- **Au level-designer :** les écarts 9 et 16, et les sous-zones de la fiche des zones qui n’ont pas encore d’habitants (7.3, 2.6, 1S.2, 1S.6, 9.2, 10.3).

---

## 9. État d’application

| Sujet | Bible | Données | Code |
| --- | --- | --- | --- |
| Le code : faute et interdits | oui, section 2 | oui, `people.code` | voir le bilan sous le tableau |
| Types civils | oui, section 3.1 | oui, `people.types` | voir le bilan sous le tableau |
| Types armés et valeurs de combat | oui, section 3.2 | oui, `people.types` | voir le bilan sous le tableau |
| Honneur par type | oui, section 3.2 | oui, `people.types.*.honor` | voir le bilan sous le tableau |
| Qui appelle qui | oui, section 3.2 | oui, `people.types.*.calls` | voir le bilan sous le tableau |
| Perception | oui, section 4 | oui, `people.perception` | voir le bilan sous le tableau |
| Niveaux d’alerte, rayons, retombée | oui, section 5 | oui, `people.alert` | voir le bilan sous le tableau |
| Renforts par service | oui, section 5.3 | oui, `people.alert.responders` | voir le bilan sous le tableau |
| Service de renfort par île | oui, sections 5.3 et 7 | oui, `people.islands.*.responder` | voir le bilan sous le tableau |
| Règle « pas de police sur les îles sans ville » | oui, section 5.4 | oui, `coherence` | voir le bilan sous le tableau |
| Règles de peuplement | oui, section 6.1 | oui, `people.population` | voir le bilan sous le tableau |
| Population par type de zone | oui, section 6.2 | oui, `people.stamps` | voir le bilan sous le tableau |
| Factions par île | oui, section 7 | oui, `people.islands.*.factions` | voir le bilan sous le tableau |
| Ajouts par zone | oui, section 7 | oui, `people.islands.*.zones` | voir le bilan sous le tableau |
| Ce que ça change pour la chasse | oui, section 7 (proposé) | non | voir le bilan sous le tableau |
| Ironhook | en partie, section 7.17 | en partie : service et factions, aucune zone | voir le bilan sous le tableau |
| Panique et fuite des civils | oui, section 4 | en partie : `civilianPanicRange` seulement | voir le bilan sous le tableau |
| Entrées qui déclenchent l’alerte | non (fiche des zones seulement) | non | voir le bilan sous le tableau |

**Bilan du code au 28 novembre** (`app/game/isles/islesPeopleV1.ts`, branché dans le mode « L’archipel entier »).

- **Fait** : peuplement par cellules de 64 m selon le type de zone, l’heure et les ajouts de l’île ; civils qui vaquent, paniquent, fuient et signalent ; armés qui patrouillent, signalent, tirent, poursuivent et perdent la piste ; ligne de vue sur le relief et les bâtiments ; alerte à trois niveaux, rayons de recherche, retombée ; renforts du service de l’île ; faute grave pour une personne non armée (honneur − 100, alerte, réputation) ; honneur d’un adversaire armé, majoré à la lame et sans témoin ; honneur, fautes et réputation gardés dans le profil des Îles.
- **Fait après relecture de cette fiche** : Grayhaven n’a plus ni citadins ni policier (zones 1N.4, 1N.5 et 1N.6 marquées `replace`) ; la raffinerie de Saltmarsh est tenue par des contrebandiers ; les doubles comptes de Port-Tahren et de Bayou Cross sont retirés ; la règle des îles sans police cite huit îles ; les listes de factions suivent les zones.
- **Tableaux à remettre à jour** : les sections 6.2 et 7 ont été écrites avant ces corrections. Les données font foi pour les zones 1N.4, 1N.5, 1N.6, 12.2, 12.3 et 9.7, et pour la part de cellules peuplées de quatre types de zone (ville 60 %, centre commercial 60 %, prison 40 %, camp 35 %).
- **Fait ensuite** : alerte à cinq niveaux (décision du propriétaire), niveau 5 qui ne retombe pas seul, repaires qui effacent les marques, mort au niveau 5 qui ramène au niveau 3 (écart 1 tranché).
- **Fait ensuite** : entrées interdites qui déclenchent l’alerte (section 7.18) ; zones et garnison d’Ironhook (section 7.17).
- **Fait ensuite** : trophées des adversaires armés (jamais des civils), rapportés vivants à un repaire (`islesTrophyV1.ts`) ; le scintillement du camouflage sous la pluie et le contraste thermique jouent sur la vue des humains.
- **Fait ensuite** : fermier, berger et bûcheron qui gardent une arme (section 3.3) ; bikers, milice, détenus et mutins ; gens à bord des transports, qui voient, paniquent, signalent ou tirent depuis leur siège (section 5.5). Preuves : `tests/isles-crews-v1.test.mjs` (6 tests) ; captures 39 et 40.
- **Fait ensuite** : les chiens du berger, des fermes, du ranch et des renforts (section 3.4) ; le véhicule qui file quand son conducteur a peur, qui s’arrête quand il se bat ou meurt, puis rattrape son horaire (section 5.5). Preuves : `tests/isles-crews-v1.test.mjs` (8 tests) ; recette navigateur, étapes du bus et de la ferme.
- **Fait ensuite** : quatre modèles 3D riggés, avec marche et course (lot `art-source/isles-meshy-20261128c`, 140 crédits Meshy) : le fermier, aussi porté par le berger ; le bûcheron ; le biker ; le détenu, aussi porté par le détenu mutin. Preuves : `tests/isles-crews-v1.test.mjs` (chaque type renvoie à un modèle du registre) et captures 43 et 44 de la recette navigateur.
- **Limite visible** : au pied des tours de Midtown, la vue rapprochée ne montre presque plus la rue ni les passants ; il faudra une coupe plus large ou une vue plus haute en ville.
- **Effectifs** : les nombres des tables sont des proportions par cellule peuplée, pas l’effectif exact d’une zone (une zone de ville compte des dizaines de personnes).
- **Preuves** : `tests/isles-people-v1.test.mjs` (12 tests) ; recette navigateur, captures 28 à 30 dans `production/qa/evidence/isles-archipel-v1-20261128/`.

