# SPEE 10 · À la suite du troupeau

L’éclaireur yautja est sorti seul pour reconnaître une berge. Il cherche à établir si l’animal observé du ciel est passé près de la rampe. Il peut suivre une empreinte, reconnaître son auteur et consigner son observation, puis regagner la coque. Ce rôle appartient à l’exercice de reconnaissance du jeu. Le retour ne dépend ni d’une mise à mort ni d’une récompense de clan.

## Repérer un animal

Survole une terre à basse altitude, éloigne-toi des bâtiments et descends à pied. Regarde autour de toi. En vision thermique, suis les signatures chaudes. En optique, baisse le regard vers une trace. L’identifiant indique quel individu a posé le pied à cet endroit. Deux marques du même individu peuvent avoir des âges différents.

La visée s’appuie sur la direction du regard, la pente et la portée. Le relief et les bâtiments peuvent cacher l’animal. La coque interrompt aussi la vue quand elle est stationnée entre l’observateur et la cible. Un individu qui a disparu derrière une crête peut encore laisser une piste lisible au premier plan. La visée porte à **145 m** à l’horizontale pour un animal et à **14 m** pour une trace, uniquement à pied en optique dans ce dernier cas. Retirer le masque ou vider sa charge coupe l’identification.

| Point de pose | Cap de la coque | Observation à la sortie |
|---|---:|---|
| Rive sud du Léman, 46,41039° N, 6,53217° E | 115° | Deux cerfs vers 295°, le plus proche à 30 m |
| Sahara, 24,3° N, 9,5° E | 130° | Gazelles vers 310°, la plus proche à 27 m |
| Seine, 48,86° N, 2,35° E | 20° | Un cerf vers 200° à 21 m |

Ces trois poses ont été reproduites en simulation à partir de **12 m** au-dessus du sol, le **20 mars 2026 à 13 h UTC**, sans données régionales supplémentaires. Le pilote descend neuf mètres derrière le centre du vaisseau. Une autre date, un trajet plus long, un survol très bas ou un changement du terrain peuvent modifier la scène. Les animaux de la Seine occupent les zones rurales simulées par le fond mondial. Dès qu’un quartier OSM de cette zone est chargé, ses limites les excluent.

## Comment les groupes se déplacent

La [simulation de terrain](../../app/game/spee/planetEcology.ts) détermine les points d’attache par les tuiles géodésiques du niveau 17. Les tuiles voisines se rejoignent sur les arêtes du cube et autour du méridien de 180°. La position d’un groupe dépend de son adresse, de la date julienne et du relief. Une même tuile garde son identité au rechargement. Les deux à quatre adultes locaux ont chacun un numéro à la suite de l’adresse du groupe. Les huit rennes du Finnmark gardent les numéros 0 à 7. Le loup porte le numéro 8, le jeune le numéro 9 suivi de son année de naissance.

| Habitat simulé | Animal | Amplitude saisonnière maximale autour du centre |
|---|---|---:|
| Prairie et une partie des forêts | Cerf | 21 m |
| Zone humide et autres forêts | Sanglier | 14 m |
| Désert | Gazelle | 32 m |
| Montagne | Bouquetin | 25 m |
| Terres boréales hors glaciers | Renne | 43 m |
| Certains territoires de cerfs et de rennes au nord de 44° N | Loup | Suit le déplacement de sa proie |

La latitude, l’altitude, la couleur du sol et le voisinage de l’eau orientent la génération. Les océans, les lacs, les centres urbains détaillés, les glaces et les tuiles au-dessus de 4 300 m ne reçoivent aucun groupe. La carte mondiale est très générale. Les espèces et leur densité servent à la simulation. Elles ne constituent pas un inventaire zoologique de chaque région.

Le troupeau passe entre plusieurs zones où il se nourrit. Ses membres gardent des places distinctes. Le soleil local déplace la zone de pâture et règle la durée des pauses. Le sanglier privilégie la nuit. L’enveloppe saisonnière se déplace vers le nord en juin et vers le sud en décembre. Le recul disponible jusqu’à la rive réduit l’amplitude des déplacements sur une langue de terre étroite. Les déplacements locaux des troupeaux ordinaires se distinguent des deux migrations du Finnmark et de l’Alaska.

## Traverser le Finnmark avec huit rennes

À l’est de Kautokeino, en Norvège, le troupeau **4-75596-88586** parcourt **28,19 km** au printemps et autant au retour. Chaque animal garde le numéro de sa zone d’hivernage, suivi de son numéro individuel de 0 à 7. Le trajet sur le plateau est inventé pour le jeu. Les coordonnées se rapportent au terrain WGS84. Il ne s’agit pas d’un relevé des déplacements de rennes réels.

Survole le secteur à environ **70 m** de garde au sol pour observer les passages sans provoquer de fuite. Le groupe voyage de **04 h à 06 h UTC** du 18 au 21 avril, puis du 21 au 24 septembre. Entre deux étapes, les animaux reprennent leurs activités de pâture et de repos. À l’arrivée, la dispersion des individus s’étend sur quelques dizaines de mètres autour des coordonnées indiquées.

| Halte | Latitude nord | Longitude est | Présence après 06 h UTC |
|---|---:|---:|---|
| Pâture d’hiver | 69,005° | 23,580° | Du 24 septembre au 17 avril |
| Première halte | 69,067° | 23,595° | 18 avril et 23 septembre |
| Deuxième halte | 69,135° | 23,574° | 19 avril et 22 septembre |
| Troisième halte | 69,200° | 23,598° | 20 avril et 21 septembre |
| Pâture d’été | 69,256° | 23,577° | Du 21 avril au 20 septembre |

Pour comparer les deux sens de marche, vise **69,03600° N, 23,58749° E**. Le 18 avril à 05 h UTC, les animaux se dirigent vers le nord au cap 005°. Le 24 septembre à la même heure, ils reviennent vers le sud au cap 185°. Au milieu de cette étape, leur vitesse est d’environ 1,45 m/s. La position des empreintes reste liée au sol du passage. Une fuite peut temporairement disperser le groupe.

L’itinéraire est défini par cinq camps dans le repère du camp d’hiver. Son centre est calculé directement à la date du jeu. Aucune simulation image par image des semaines d’absence n’est nécessaire. Les traces restent consultables après le départ des animaux tant que leur âge et la météo le permettent.

## Observer le loup en Alaska

Depuis **66,73076221° N, 145,9000° O**, garde la coque au nord à 12 m au-dessus du sol. Pose-toi, sors, puis reste immobile et regarde vers le sud. Les deux passages ci-dessous ont été vérifiés avec le modèle de vol et la visée du masque sur le fond terrestre fourni. Les secondes sont comptées depuis l’heure UTC indiquée, y compris le temps de pose.

| Date en 2026 | À 5 s, en approche | À 31 s, en poursuite | À 37 s, après la course |
|---|---|---|---|
| 19 mars à 22 h, de jour | 205° à 100 m | 178° à 77 m | 146° à 93 m, le jeune s’échappe |
| 20 mars à 13 h, de nuit | 209° à 84 m | 190° à 77 m | 154° à 84 m, le loup se nourrit |

Utilise la vision thermique de nuit. Les empreintes se lisent ensuite en optique. Le loup **4-49735-42198-8** cherche à isoler le jeune **4-49735-42198-9-2025**. Quand la poursuite commence, 24 m les séparent. Le loup parcourt 60 m en six secondes. Un jeune en bonne condition en parcourt 48 et garde 12 m d’avance. Dans la seconde scène, sa vitesse tombe à 6 m/s et le loup le rejoint. Si tu fais fuir le loup ou le jeune juste avant le contact, le jeune peut survivre. Il faut d’abord retrouver les mêmes individus et réussir à les approcher. La pause permet de les examiner sans provoquer leur fuite.

La simulation prévoit deux occasions de chasse par jour dans les groupes suivis par un loup. Pour un groupe local, l’heure dépend de la longitude et de son rythme propre. En Alaska, les approches commencent à 13 h et 22 h UTC. Un jeune court un risque mortel une fois par année de naissance si les ressources disponibles à cette date tombent sous 58 %. En cas de capture, il disparaît du groupe, ses dernières empreintes vieillissent sur place et le loup reste au point de contact pendant 68 s. Les autres animaux peuvent se disperser puis reprendre leur trajet. La simulation ne gère ni carcasse persistante, ni chasse en meute, ni pathologies. La poursuite est calculée sur une trajectoire courte et déterministe. Une nouvelle couche géographique peut masquer les animaux ou leurs traces dans l’eau et le bâti.

## Deux saisons dans les Yukon Flats

Le groupe **4-49735-42198** compte cinq adultes. Son itinéraire fictif s’étend sur **25,46 km** en Alaska, entre la pâture d’hiver à **66,730° N, 145,900° O** et la pâture d’été à **66,956° N, 145,903° O**. Les trois haltes intermédiaires se trouvent à 66,786° N et 145,885° O, 66,839° N et 145,906° O, puis 66,899° N et 145,882° O. Le loup suit le troupeau pendant quatre étapes de 16 h à 18 h UTC, du 26 au 29 avril. Ils repartent en sens inverse du 14 au 17 septembre.

Observe le camp d’été le **25 mai 2026 à 00 h UTC** pour la naissance du jeune **4-49735-42198-9-2026**. Il suit sa mère, le numéro 0, à un peu plus de deux mètres au repos. Son gabarit passe de 51 à 89 % de la taille de référence en 245 jours. Le 10 octobre 2026 à 02 h UTC, au camp d’hiver, le numéro 1 adopte une posture de parade.

Le [cycle des ressources](../../app/game/spee/planetLife.ts) estime la quantité de nourriture disponible à partir de la latitude, de la saison, de l’heure solaire, du couvert, de la productivité locale et de la taille du groupe. La pâture s’appauvrit pendant l’alimentation et se reconstitue au cours de la journée. Les sangliers suivent le rythme inverse. Quand il reste moins de 18 %, un adulte peut remplacer la pâture par le repos.

La fenêtre de parade dure 24 jours autour de la date de reproduction. La gestation simulée est de 116 jours pour le sanglier, 165 pour la gazelle, 168 pour le bouquetin, 225 pour le renne et 230 pour le cerf. Le calendrier se décale de six mois dans l’hémisphère Sud. Il faut au moins trois adultes et des ressources suffisantes à la reproduction et à la naissance. Chaque groupe accueille au plus un jeune par année. Le jeune quitte le groupe à 242 jours, à 326 jours en Alaska. Les huit rennes du Finnmark restent un groupe fixe. Ce modèle simplifie la reproduction et la dispersion. Il ne maintient pas une généalogie après le départ des jeunes.

## Alerte, fuite et retour

Un observateur immobile à pied peut déclencher une alerte à 38 m et une fuite à 17 m. Le camouflage réduit ces distances à 10 m et 4 m. Courir augmente la portée de détection. À très courte distance, un bruit ou un mouvement suffit. La navette peut provoquer une alerte à 52 m et une fuite à 28 m, même camouflée.

Quand un individu prend peur, ses voisins s’écartent avec lui. Un membre à couvert suit la direction de fuite d’un voisin. Il n’a pas besoin de connaître la position du pilote. Le jeu évalue plusieurs directions de repli, avec des sondes espacées de deux mètres, sur une longueur maximale de 32 m. Il refuse un passage dans l’eau, dans un quartier chargé ou sur une pente trop forte. Après un temps d’arrêt, les animaux reviennent progressivement à leur itinéraire. Une nouvelle alerte peut prolonger leur absence.

Les empreintes alternent entre les deux côtés de la piste. Chaque marque garde son emplacement et le cap du passage. Sa lisibilité diminue progressivement. Les maxima sont de **48 s** à proximité d’une rive, **60 s** en zone humide, **95 s** dans le désert et **180 s** ailleurs. Les pluies et poussières du [modèle météo](meteo.md) au moment du passage accélèrent l’effacement. Le ciel qui s’éclaircit ne restitue pas une empreinte effacée. Chaque position est contrôlée sur la surface courante avant affichage. Une marque submergée ou recouverte par un quartier téléchargé disparaît. Il n’y a pas de marée ni de crue dynamique dans ce modèle.

## Temps de jeu et sauvegarde

La boucle de [l’expédition](../../app/game/spee/Expedition.ts) transmet la date et la position après le déplacement du pilote. Le rendu reçoit au maximum **24 animaux et 100 empreintes** sous 240 m de hauteur. Les empreintes sont calculées au sol autour du pilote. Les changements de zone et de date reconstituent les déplacements et les signes récents du passage, y compris si le joueur se trouvait ailleurs.

La date du vol commande l’écoulement du temps. La fermeture du navigateur conserve cette date. Elle ne fait pas avancer le monde selon l’heure de la machine. La reprise d’un vol puis l’avance de l’heure de jeu permettent de retrouver les individus à leur nouvelle position. Un animal en fuite retrouve son mouvement au point exact du signet si sa dernière alerte est toujours dans l’archive.

Seuls les écarts dus aux alertes nécessitent un enregistrement supplémentaire. La clé locale `spee.earth.ecology.v1` conserve au plus 128 alertes et 48 interventions qui ont épargné un jeune, indépendamment du signet de vol et de la campagne. Chaque intervention porte l’identité du jeune et la date du changement. Les anciennes archives avec alertes seules restent lisibles. Une nouvelle fuite retire les entrées de plus de 260 secondes simulées et celles qui appartiennent à une autre date future. La lecture contrôle le format, la version, les nombres, les distances et la limite de 32 768 caractères. Si le navigateur refuse l’écriture, la simulation reste active dans la session. Une nouvelle ouverture peut alors perdre une fuite ou une intervention récente. Si l’espace manque, les enregistrements les plus anciens sortent de l’archive.

## Contrôles

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-planet-ecology.test.mjs
```

Les [quatorze scénarios](../../tests/spee-planet-ecology.test.mjs) couvrent cinq poses, six espèces, deux migrations, la prédation, la naissance et la croissance des jeunes, les quatre saisons, la ligne de date, l’occultation, le camouflage, les traces sous la pluie, le chargement d’un quartier, la reprise en pleine fuite et le refus d’écriture. Sur la Seine, une marque du même individu se conserve jusqu’à 180 s par temps calme et environ 76 s sous le front pluvieux contrôlé trente-six heures plus tard.

Le contrôle du Finnmark échantillonne chaque étape toutes les quatre secondes sur l’axe et à 56 et 112 m de part et d’autre. Sur le fond mondial fourni, les **36 020 points** contrôlés sont secs, sans quartier urbain. Les altitudes observées vont de 394 à 500 m. La plus forte pente longitudinale mesurée sur ces lignes est de 8,78 %. Le programme retrouve les huit individus à 484 instants du trajet aller ainsi qu’aux camps après rechargement. En Alaska, le même contrôle porte sur **36 020 points** secs et 484 instants du trajet aller. La pente longitudinale maximale mesurée atteint 7,98 %. Ces échantillons ne garantissent pas la praticabilité d’un itinéraire réel. L’ajout d’un relief local ou de quartiers peut changer le résultat.

Mesure indicative sous Node.js 24 dans l’environnement de développement, pour la simulation et la visée seules. Sur sept points géographiques, 600 mises à jour mesurées après 40 passages de préchauffage, pas de 1/30 s, à pied immobile et camouflé, le 95e centile varie de 0,14 à 2,03 ms. Au point de pose en Alaska, il atteint 1,24 ms, avec une médiane de 0,82 ms. Le pic observé sur les sept sites atteint 37,14 ms à 55,2° N, 85° O. Ces chiffres excluent le chargement initial, le rendu des modèles et l’affichage du navigateur.
