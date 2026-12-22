# SPEE · Surfaces des systèmes interstellaires

## Du vol orbital au sol

Après le [vol interstellaire](vol-interstellaire.md), sélectionner une planète ou une lune solide et rejoindre son référentiel. La descente est disponible quand la cible correspond au corps survolé et que la distance au centre est comprise entre un et trois rayons. Un transit, une station, une géante gazeuse ou un amarrage ne permettent pas cette manœuvre.

| Commande | Effet |
| --- | --- |
| N depuis l’orbite | Approche à la verticale du point survolé, arrêt à 16 m du sol |
| ZQSD ou WASD, Maj | Déplacement et accélération en vol ou à pied |
| Glisser sur la vue | Orientation de la caméra et du cap |
| Espace et C | Montée et descente manuelles, interruption du guidage vertical |
| N pendant le guidage | Reprise du pilotage libre |
| E à 40 m ou moins | Pose de la navette si le train est dégagé |
| E après la pose | Sortie par la rampe arrière |
| V | Alternance entre vue interne et caméra arrière |
| G à pied | Forage à 5 m dans l’axe du regard horizontal |
| E à moins de 12 m de la navette | Embarquement |
| N à bord | Remontée en orbite au-dessus du nouveau site |

Le déplacement et le cap restent libres pendant le guidage. La sortie du train et l’ouverture de la rampe accompagnent la pose. Même pour une arrivée en vaisseau-mère, l’excursion locale utilise le modèle de navette. Le temps et le trafic orbital avancent pendant l’excursion.

## Sol, faune et forage

Le rayon, la période de rotation, l’inclinaison, le biome et l’identifiant proviennent du catalogue du jeu. Les distances sont exprimées en mètres. Les coordonnées traversent l’antiméridien et les pôles. Le relief de fiction utilise un bruit tridimensionnel échantillonné sur la sphère, sans bord de carte. L’affichage orbital et le relief de proximité sont deux représentations qui se fondent en altitude. Les détails de couleur et de terrain ne coïncident pas exactement entre les deux échelles.

Le maillage concentrique possède 129 anneaux de 112 sommets et un centre. Le pas radial commence à 50 cm. Le repère local se recentre lors des déplacements. La marche prend en compte la pente du relief modifié. Le rendu interpole les sommets du même champ de hauteur avec une précision décroissante à distance.

Les cellules fixes de la biosphère sont sélectionnées dans toutes les directions dans un rayon de 166 m. La flore et les roches utilisent des instances, trois bandes de détail et le filtrage du champ de vision par lots, sur WebGPU quand il est disponible ou sur processeur. Les animaux à six pattes continuent leur déplacement hors champ, s’écartent à l’approche et fuient dans un rayon élargi pendant six secondes après un forage. Leurs positions sont locales à la visite. La végétation et les pierres sont décoratives.

Chaque forage creuse une cuvette arrondie de 4,2 m de rayon. Répéter G au même endroit pour passer de 2 à 4 puis à 6 m de profondeur. Le creux modifie la hauteur de marche et le maillage, retire les plantes touchées et interdit de poser le train à cet endroit. La navette possède une zone de protection. Les 128 emplacements de forage sont partagés entre les systèmes de la sauvegarde. Lorsque la mémoire est pleine, les anciens forages restent en place. Ce modèle de surface ne gère ni galeries souterraines ni surplombs.

## Vérification

Exécuter `node --test --test-isolation=none tests/spee-exo.test.mjs`. Le parcours couvre la planète Nivalis et le corps `sys-c0de2a7b104f-b00`, la continuité du cap aux pôles, le trafic, l’orbite de retour, les sauvegardes, la stabilité des cellules, la réaction des animaux et la modification des hauteurs affichées et physiques.
