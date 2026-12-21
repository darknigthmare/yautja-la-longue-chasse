# SPEE · Vol guidé hors de la Terre

Le module `app/game/spee/spaceflight.ts` couvre les 29 destinations solides du [catalogue](systeme-solaire.md) en dehors de la Terre. Le Soleil et les quatre planètes géantes restent inaccessibles à la pose. La Terre conserve les fonctions de `physics.ts`. Les paramètres de vol des véhicules et les seuils de l’équipement sont des choix de jeu.

## De l’orbite au vol vertical

Le profil du monde fixe deux hauteurs en mètres au-dessus de son rayon de référence. L’arc rejoint l’orbite circulaire à l’extrémité haute et s’immobilise au-dessus du site à l’extrémité basse. La vitesse orbitale de référence est √(GM/r). La vitesse affichée tient compte de la rotation signée du sol et de la latitude du site.

L’altitude suit la courbe `10u³ − 15u⁴ + 6u⁵` entre les deux hauteurs, avec vitesse et accélération verticales nulles aux raccords. La vitesse angulaire relative suit `3u² − 2u³`. Son intégrale donne une trace de grand cercle tangente à l’est au-dessus du site. Le calcul vectoriel reste défini aux pôles et lors du passage de l’antiméridien. Le sens de parcours inverse la vitesse verticale. La poussée par unité de masse est exprimée en m/s². Elle compense la gravité centrale et la traînée, avec une correction centrifuge dans le plan de vol.

La durée physique de l’arc dépend de la taille et de la masse du corps. Le profil limite la vitesse verticale à 80 % de la vitesse circulaire et à 1 800 m/s. Ainsi, sur Déimos, les 1 200 m entre l’orbite et le début du vol vertical demandent environ 802 s physiques pour respecter sa très faible vitesse orbitale.

## Descente et récupération

Chaque pas de 1/60 s utilise la gravité et la densité locales du [profil du monde](mondes.md). La traînée signée est `−ρ × CdA × v × |v| / 2` en newtons. La commande vise une vitesse qui permet encore le freinage jusqu’à la cible. Une marge couvre le temps de réponse de la propulsion. Sur Vénus et Titan, la distance de freinage est bornée en fonction de la hauteur d’échelle locale `P / (ρg)` pour ralentir avant d’entrer dans les couches les plus denses. En approche finale, la vitesse de consigne diminue jusqu’au contact.

- Le vaisseau rejoint le vol libre à 42 m de la zone, davantage si les obstacles imposent une hauteur supérieure.
- La capsule pressurisée et le harnais EVA emploient des propulseurs réversibles, y compris dans le vide. L’altitude de séparation dépend du plafond de vitesse près du sol et de la hauteur de l’interface. Le minimum est de 180 m.
- Le harnais reste verrouillé si la pression de surface dépasse 250 kPa ou si la température dépasse 600 K. Dans le catalogue actuel, seule Vénus nécessite la capsule ou le vaisseau. Une combinaison reste nécessaire au sol.
- Le mode temps réel exécute un pas physique par tick de jeu. L’assistance automatique en regroupe de 1 à 256. La commande rapide multiplie ce nombre par quatre. Le simulateur interrompt la boucle à la transition de phase.

## Vérification

Exécuter `node tests/spee-spaceflight.test.mjs`. Cinq tests couvrent les autorisations, les arcs dans les deux sens, les raccords aux pôles, les contacts, les vitesses, la pression dynamique, l’équivalence temporelle et l’annulation de descente. Les 144 trajets verticaux de référence couvrent la descente du vaisseau, la remontée, la pose, le largage de capsule sur 29 mondes et les 28 largages EVA autorisés.

| Mesure dans la simulation | Maximum observé |
| --- | ---: |
| Poussée par unité de masse sur les arcs échantillonnés | 16,75 m/s² |
| Pression dynamique des trajets verticaux | 18,4 kPa |
| Dernière vitesse verticale avant contact | 0,50 m/s |
| Durée de jeu estimée du plus long segment avec arc en mode automatique | 26,73 s |

Ces mesures concernent le modèle guidé, sur terrain de référence, au pas fixe. Le simulateur suppose une atmosphère au repos, des corps sphériques et des moteurs de puissance suffisante. Il omet les effets de marée, les perturbations du corps parent, les réserves de carburant et la résistance structurelle. En particulier, les approches de Phobos et Déimos sont des trajectoires propulsées de jeu. Le modèle ne démontre pas la stabilité d’une orbite libre à ces altitudes.

## Parcours en simulation

Exécuter `node tests/spee-world-trip.test.mjs`. Les 86 parcours complets couvrent un site de chacun des 29 mondes en vaisseau et en capsule, et les 28 sites autorisés en harnais EVA. Ils partent du hangar terrestre, passent par le transit et l’orbite, rejoignent les trois dépôts au guidage et reviennent déposer un seul rapport. Chaque changement de phase vérifie la validité de l’état avant et après sérialisation JSON. Deux tests supplémentaires couvrent le déroutement par X pour chaque destination et la récupération d’un rapport lunaire partiel après un retour interrompu.

La capsule peut atteindre 440 m/s en descente. Les premiers essais ont révélé un retard du vaisseau de plusieurs kilomètres sur 18 mondes. Le vaisseau suit désormais la capsule ou le harnais jusqu’au vol stationnaire à 90 m. Les tests contrôlent cette hauteur au contact et le délai avant treuillage après retour à la zone d’arrivée. Ces vérifications exercent la simulation au pas fixe, sans moteur de rendu.
