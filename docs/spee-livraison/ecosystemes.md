# SPEE 15 · Écosystèmes terrestres

## Observer la vie d’un troupeau

Dans la carte de survol, choisir **Finnmark**, **Yukon Flats**, **Bohême**, **Tarentaise** ou **Dornod**. Le repère indique la position prévue lors de l’ouverture de la carte. La date de simulation continue à évoluer pendant le voyage. Pour une observation discrète, viser une aire sèche à environ 55 m, se poser et approcher à pied sous camouflage.

Avec le masque alimenté, **L** affiche le comportement dominant et la proportion de couvert végétal restante. **K** ouvre le carnet. Déplier **Écosystème** pour lire le comptage local, la consommation de la pâture la plus proche et les signes de perturbation ou de décomposition. Les chiffres portent sur les individus matérialisés à moins de 100 m. En haute altitude, le relevé disparaît.

Les troupeaux, leurs effectifs et leurs itinéraires relèvent de la simulation. Les distances utilisent les coordonnées WGS84 du jeu et les hauteurs du terrain chargé. Aucun suivi animal réel ne sert à prédire les positions.

## Cinq couloirs saisonniers

| Repère | Troupeau | Départ aller UTC | Départ retour UTC | Aller mesuré | Points contrôlés |
| --- | --- | --- | --- | ---: | ---: |
| Finnmark | Rennes | 18 avril, 04 h | 21 septembre, 04 h | 28 188,58 m | 36 020 |
| Yukon Flats | Rennes suivis par un loup | 26 avril, 16 h | 14 septembre, 16 h | 25 458,26 m | 36 020 |
| Bohême | Cerfs suivis par un loup | 12 avril, 03 h | 22 septembre, 03 h | 20 000,50 m | 2 420 |
| Tarentaise | Bouquetins | 23 avril, 05 h | 13 septembre, 05 h | 20 000,06 m | 2 420 |
| Dornod | Gazelles | 16 avril, 01 h | 5 septembre, 01 h | 20 000,44 m | 2 420 |

Chaque groupe suit quatre étapes de deux heures, une par jour, puis revient en sens inverse. L’adresse de l’individu reste celle du camp d’hiver. Les 79 300 échantillons des tests couvrent les 113,65 km cumulés à l’aller, sur cinq lignes dans un couloir de 224 m de large. Les trois nouveaux parcours sont échantillonnés chaque minute. La plus forte pente mesurée y atteint 12,52 % en Tarentaise. Ces mesures reposent sur le relief embarqué sans import supplémentaire.

Quand les données de relief ou les emprises urbaines changent, le jeu réévalue le tracé à 65 positions par étape. Un passage trop raide, submergé, proche d’une rive ou devenu urbain limite la destination au dernier camp accessible. La carte et la simulation utilisent alors la même position. Ce contrôle par échantillonnage ne garantit pas chaque mètre du chemin. Une modification de terrain peut déplacer le point d’attente au recalcul. Le jeu ne cherche pas encore de détour hors du couloir.

## Reproduction, prédation et renouvellement

Le cycle solaire, la saison dans chaque hémisphère, le biome et la taille du groupe font varier la biomasse disponible. Le broutage reste limité au couvert présent. Une famille avec des jeunes en consomme davantage. Le passage répété du joueur fait fuir le groupe et réduit sa consommation. Les pousses piétinées se relèvent sur 18 heures simulées. Les insectes suivent la floraison et la lumière du jour. Leur pollinisation contribue au renouvellement. Ce budget normalisé est évalué à la date de simulation, sans gain ou perte répétés si le même instant est affiché plusieurs fois.

Les dates de naissance, les durées de gestation et le déroulement des poursuites s’appuient sur [l’écologie planétaire](ecologie-planete.md). Une nourriture insuffisante ou une perturbation forte lors de l’accouplement ou de la naissance peuvent empêcher le recrutement. Certains groupes gardent un jeune jusqu’à 496 jours. Lors de la naissance suivante, l’individu d’un an conserve son identité, sa mère et son historique. Il s’écarte pour laisser la place au nouveau-né. Les autres jeunes quittent leur groupe après 242 jours. La cohorte du Finnmark reste limitée aux huit adultes historiques.

Aux Yukon Flats, le 20 mars 2026 à 13 h UTC, le loup s’approche du jeune de 2025. En l’absence d’intervention, il le rejoint 36 secondes après 13 h. Les restes sont visibles au point de contact et se décomposent pendant huit jours. Le retour des nutriments s’étend sur 32 jours. Pour comparer les deux issues, interrompre la poursuite en s’approchant du loup ou du jeune avant le contact dans une autre session de test. L’individu sauvé peut accompagner la génération suivante après le 25 mai 2026. Aucune récompense de chasse n’est attribuée.

Les prairies, sous-bois, zones humides, reliefs et étendues arides ont des profils de végétation distincts. Trois lots instanciés supplémentaires couvrent les touffes, les fleurs ou restes et les pollinisateurs. Jusqu’à 24 parcelles proches restent disponibles à 360 degrés. Le rendu réduit le détail selon la distance et écarte les parcelles hors champ. Le calcul du vivant conserve ses propres limites de 24 animaux et 100 empreintes.

## Mémoire et limites

Une première fuite laisse une alerte brève. Si un même individu fuit de nouveau après au moins 15 secondes dans la fenêtre de 260 secondes, sa harde garde la mémoire de la perturbation. Les hausses de pression sont espacées d’au moins 68 secondes. Trois niveaux modifient la vigilance, la fuite, la vulnérabilité à la prédation et les conditions de reproduction. La pression retombe en 14 jours simulés. Le groupe voisin conserve sa propre mémoire.

La clé locale `spee.earth.ecology.v1` reste compatible avec SPEE 14. La sauvegarde contient jusqu’à 128 alertes, 48 sauvetages et 48 événements de perturbation. Au-delà de 32 768 caractères, les alertes les plus anciennes sont retirées en priorité. Une ancienne sauvegarde sans pression repart sans perturbation durable. La pause et le temps hors ligne sont sans effet. Une date lointaine reconstruit directement les deux cohortes pertinentes. Le jeu ne simule pas chaque animal terrestre en continu. Les conséquences antérieures aux événements encore conservés ne sont pas garanties.

Ces ajouts couvrent une partie des exigences SYS13-R2-05 à SYS13-R2-09. Les adultes fondateurs restent stables. La filiation après dispersion, les blessures persistantes et les populations sauvages réelles restent à développer. Le relief terrestre n’est pas modifié par cette simulation.

## Vérification

Depuis la racine du dépôt, lancer la suite ciblée suivante.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-planet-ecology.test.mjs tests/spee-planet-fauna.test.mjs tests/spee-planet-biosphere.test.mjs tests/spee-visibility.test.mjs
```

Elle vérifie notamment les allers et retours saisonniers, les passages refusés, les conséquences d’un sauvetage et d’une prédation, la stabilité des identifiants, les archives antérieures, les limites d’instances et la libération des ressources graphiques.
