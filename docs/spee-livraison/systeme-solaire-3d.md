# SPEE · Carte et inspection 3D du Système solaire

La vue solaire utilise le contexte WebGL du jeu. Elle présente le Soleil, les huit planètes, cinq planètes naines et 21 satellites naturels. Les [positions physiques et leurs limites](systeme-solaire.md) sont calculées pour le jour julien sélectionné.

## Navigation

- Faire glisser la carte pour tourner autour du centre. La molette ou le pincement change la distance de la caméra.
- Cliquer sur un point ou son nom pour centrer l’astre. Le zoom rapproche la caméra jusqu’au gros plan. Le sélecteur donne aussi accès aux objets masqués, superposés ou hors champ.
- Reculer autour d’une planète fait apparaître les courbes des satellites quand elles occupent assez de pixels. La vue générale recentre l’ensemble sur le Soleil.
- Choisir **Terre** pour afficher trois orbites de démonstration. Cliquer sur un repère visible ou utiliser les commandes du panneau terrestre pour inspecter l’engin. Un clic sur la maquette ou la commande **Terre** revient à la planète.

## Échelle et profondeur

Le repère héliocentrique est l’écliptique J2000. Les positions et les rayons moyens proviennent de `solar.ts`, en mètres. Pour limiter les erreurs d’arrondi, `SolarView.ts` soustrait d’abord le centre suivi en double précision, puis divise tous les vecteurs et les rayons par la même distance caméra–cible. Ainsi une lune, sa planète et leur séparation gardent leurs proportions physiques. Un changement de cible déplace le point de vue. La durée de ce mouvement de caméra ne représente aucun trajet de véhicule.

La perspective a un champ vertical de 43°. Pour une hauteur de H pixels CSS et une distance caméra–cible D en mètres, un pixel sur le plan passant par le centre suivi vaut `2 × D × tan(21,5°) / H` mètres. La perspective fait varier l’échelle avec la profondeur. L’interface donne une distance entre centres pour les astres du catalogue. En inspection d’une maquette, la caméra suit son centre.

Les disques physiques deviennent invisibles à l’œil nu sur la carte générale. Des repères colorés de taille écran et des étiquettes reliées à leur point projeté restent sélectionnables. Seuls ces symboles et les halos ont une taille graphique. Les tracés des orbites échantillonnent le modèle à 384 segments pour les planètes et à 128 pour les lunes. Les guides sont recalculés après 30 jours de simulation, ou six heures pour la Lune. Les positions sont calculées à chaque date. Les guides des satellites suivent la translation de leur planète.

Les sphères ont le rayon moyen des corps. Le globe terrestre jouable conserve séparément son [ellipsoïde WGS84](spee-planet-data.md). La forme irrégulière des petits satellites et l’aplatissement des géantes sont simplifiés. Le modèle d’éclairage utilise la direction du Soleil. L’obliquité et la rotation sidérale orientent les surfaces autour d’un axe de référence simplifié. Les ombres des anneaux sont approximatives et les éclipses entre astres ne sont pas simulées par le rendu.

## Repères terrestres de simulation

Les trois engins de `solarFleet.ts` sont des maquettes fictives. Les trajectoires, les phases initiales et les longitudes des nœuds ont été choisies pour le jeu. La station habitée n’indique aucune position réelle de l’ISS. Ces repères n’ajoutent aucun astre au catalogue et ne pilotent ni le vol jouable ni les sauvegardes.

| Objet | Altitude de référence | Inclinaison sur l’équateur | Largeur du modèle |
| --- | ---: | ---: | ---: |
| Station habitée | 420 km | 51,64° | 110 m |
| Clan Ship | 408 km | 28,5° | 600 m |
| Relais géostationnaire | 35 786 km | 0° | 30 m |

Le rayon orbital vaut 6 378 137 m plus l’altitude indiquée, avec une trajectoire circulaire. Les deux périodes basses sont calculées selon Kepler avec μ = 3,986004418 × 10¹⁴ m³/s². Le relais équatorial suit le jour sidéral de 86 164,0905 s. L’affichage de la Terre emploie son rayon moyen et peut donc laisser un écart apparent de quelques kilomètres par rapport au rayon équatorial de référence.

## Images et effets

Le [manifeste des 27 fichiers](../../public/game/spee/solar/manifest.json) donne la révision, le chemin original, le crédit et l’empreinte SHA-256 de chaque image. Les fichiers proviennent de [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources/tree/11ebb4ee043715aefbba6aeec8a61746fad67fa7/Images%20and%20Textures), lot du 20 décembre 2026. Le dépôt les déclare libres et renvoie aux [consignes d’usage de la NASA](https://www.nasa.gov/nasa-brand-center/images-and-media). Les images restent inchangées sur disque. Le rendu applique éclairage, teinte, occultation et effets graphiques.

- Vénus, Mars, Jupiter, Saturne, Neptune, Pluton et vingt satellites disposent d’images au format 2:1, en 720 × 360 ou 1 440 × 720 pixels. Elles incluent des reconstitutions et des composites historiques. Les couleurs, le relief apparent et les détails correspondent aux ressources publiées et peuvent différer des observations actuelles.
- L’image de la Lune représente un disque de face. Le matériau projette ce disque sur un hémisphère, avec un fondu vers un sol cratérisé procédural sur la face opposée.
- Les cartes diurne et nocturne de la Terre et les 8 874 étoiles viennent du [lot NASA Web WorldWind](spee-planet-data.md). Le catalogue équatorial est tourné de 23,43928° pour le repère écliptique. Les tailles et luminosités apparentes sont adaptées à l’écran.
- Le Soleil, Mercure, Uranus, Cérès, Éris, Hauméa et Makémaké utilisent des matériaux procéduraux. Les couleurs des nuages, les reliefs et les reflets sont illustratifs. Les 12 000 points de la ceinture principale forment une distribution visuelle déterministe entre 2,06 et 3,30 UA. Ils ne représentent aucun catalogue d’astéroïdes individuels.
- Les principaux anneaux sont synthétiques. Leurs limites radiales approchées sont de 66 900 à 140 220 km pour Saturne, 37 000 à 51 200 km pour Uranus, 41 900 à 62 900 km pour Neptune et 92 000 à 129 000 km pour Jupiter. Les contrastes sont renforcés pour la lisibilité. Ces bandes ne constituent pas des zones de collision.

## Vérification

Depuis la racine du dépôt, exécuter `SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test tests/spee-solar-view.test.mjs` en adaptant si nécessaire le chemin de Chromium. Sans navigateur disponible, le test WebGL est signalé comme ignoré.

Les trois contrôles ont réussi en local. Ils couvrent les 27 empreintes de fichier, les périodes et inclinaisons des trois maquettes, les clics et le tactile après redimensionnement, les rayons physiques des 35 astres en inspection, les commandes de zoom, la rotation et la libération des géométries et textures WebGL.

Le lot solaire occupe 14 734 708 octets avant encodage dans la version autonome. La version web charge une texture planétaire quand le rayon du disque dépasse dix pixels. Le cache conserve jusqu’à cinq textures récentes, ou davantage si elles sont encore nécessaires à l’image en cours. Les panneaux solaires répétés de la station sont regroupés par matériau.

### Mesures locales

Sur un banc isolé de 960 × 540 pixels, sous Chromium avec SwiftShader et anticrénelage, le temps médian de soumission JavaScript d’une carte en rotation se situe entre 1,9 et 2,2 ms sur deux séries de 32 et 40 images. Le premier affichage, mesuré jusqu’à la deuxième trame du navigateur, a pris entre 237 et 434 ms. Dans ces essais, le navigateur n’a demandé que le catalogue d’étoiles avant la première inspection. Le temps médian entre trames lors de la rotation a varié de 50 à 150 ms selon la charge de la machine partagée. La fluidité en rendu logiciel reste limitée. Les performances sur GPU physique et téléphone restent à mesurer.

Lorsque le temps de simulation est arrêté, la caméra fixe et les textures chargées, le rendu de la carte se met en attente. Le test Chromium a vérifié que 60 appels successifs dans cet état n’ont entraîné aucun dessin supplémentaire. La photosphère animée du Soleil conserve sa mise à jour pendant l’inspection.
