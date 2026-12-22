# SPEE · Atlas orbitaux des mondes solides

L’atlas couvre les 29 mondes solides hors Terre de `worlds.ts`. On peut tourner autour du globe par glissement, zoomer à la molette ou par pincement et choisir une cible. Un clic sur un repère ou son nom restitue le site du catalogue. Un clic ailleurs sur la sphère donne la latitude et la longitude du point visé. Un clic dans le ciel conserve la cible.

## Coordonnées et échelle

Chaque corps utilise une sphère de rayon moyen tiré du [catalogue physique](systeme-solaire.md). Les petits satellites gardent donc une forme sphérique. Les axes fixes du corps placent X sur le méridien zéro à l’équateur, Y à 90° Est et Z au pôle nord. Les coordonnées sont planétocentriques, en degrés. La longitude croît vers l’est dans l’intervalle [−180°, 180°[. Elle vaut zéro aux pôles. L’altitude zéro désigne la surface de référence.

L’axe optique de la caméra vise le centre du globe. La hauteur de départ de la caméra vaut 2,35 fois le rayon. Le choix du cadrage dans l’atlas n’altère aucune altitude de vol. Le rendu convertit les distances en unités du rayon courant avant de les transmettre à WebGL. Le clic est calculé par intersection d’un rayon de caméra avec la sphère. Le matériau utilise cette même intersection pour les coordonnées de la texture. Les repères masqués par le globe disparaissent. Les noms et les poignées de sélection conservent une taille adaptée à l’écran.

## Éclairage et images

Le Soleil suit la date de simulation et le repère tournant du corps. Le planisphère reste lisible de nuit grâce à un éclairage cartographique froid. Le halo atmosphérique dépend du profil du monde et disparaît dans le vide. Sur les satellites, la planète hôte apparaît lorsque l’orientation et le champ de vision le permettent. Sa position relative, son rayon et l’orientation des étoiles sont transformés dans le même repère. La luminosité, la diffusion atmosphérique et l’intensité du halo solaire sont des approximations visuelles.

Les [images NASA et leurs limites](systeme-solaire-3d.md) sont partagées avec la carte du Système solaire. Parmi les 29 corps accessibles, 23 emploient une carte globale 2:1, un autre emploie la vue du disque lunaire et cinq utilisent des matériaux procéduraux. Le disque lunaire couvre un hémisphère avec un raccord vers une face opposée synthétique. Le point géométrique sélectionné sur le globe est indépendant des éventuelles erreurs de géoréférencement de l’image, particulièrement sur la Lune. Les repères indiquent des régions et des cibles de jeu. Ils ne constituent pas des positions d’atterrissage certifiées.

## Raccord vers le terrain

La simulation donne directement le point de survol, l’altitude en mètres et le jour julien. Pendant l’approche et la remontée, les commandes de la caméra orbitale sont verrouillées. Quand les pixels de l’image deviennent visibles, un grain et des petits reliefs procéduraux complètent les détails de surface. Ces effets n’ont aucune incidence sur les collisions.

La hauteur de raccord est le minimum de 20 000 m, de 80 % de l’altitude de départ du vol et de la hauteur d’interface du profil. La sphère orbitale reste dessinée au-dessus du terrain entre 98 % et 48 % de cette hauteur, avec une opacité décroissante à la descente. Un plafond d’opacité permet de dégager l’engin au largage d’une capsule. Ce fondu s’inverse lors de la remontée. Les corps dépourvus d’atmosphère n’ont aucune nappe de nuages de transition.

## Vérification

Depuis la racine du dépôt, exécuter `SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test tests/spee-body-orbit.test.mjs`, en adaptant si nécessaire le chemin du navigateur. Sans Chromium disponible, le test de projection reste exécutable et le test WebGL est indiqué comme ignoré.

Les essais locaux sous Chromium WebGL ont vérifié le clic sur la Mer de la Tranquillité, une position libre, le toucher sur Jezero après redimensionnement et le zoom à la molette. Pour les 29 corps, les images de l’orbite et de la surimpression au seuil de raccord sont identiques dans le test. Sous la zone de fondu, le tampon du terrain reste intact. Le test vérifie aussi la restauration du mode d’effacement et la libération des géométries et textures de la vue. L’égalité des images au seuil ne mesure ni la précision des reliefs ni les performances du jeu sur appareil physique.
