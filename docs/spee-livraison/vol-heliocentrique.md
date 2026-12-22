# SPEE 12 · Vue du pilote dans le Système solaire

## Lire le ciel

La commande **V** alterne la poursuite et le cockpit de la navette ou du [vaisseau-mère](vaisseau-mere.md). L’anneau turquoise désigne le centre apparent de la destination. Si elle sort du champ ou passe derrière la silhouette du véhicule, un double chevron ambré indique sa direction. Le poste de pilotage affiche la distance, la charge de saut et la vitesse. Une unité astronomique vaut 149 597 870 700 m.

En impulsion, le champ s’ouvre et des traînées convergent sur l’axe de poussée. En hypersaut, la densité lumineuse culmine à mi-parcours puis décroît jusqu’à la sortie. Le ciel et les astres restent visibles. Le pilote conserve le contrôle du cap, de l’assiette et du roulis. Une correction peut donc faire manquer la destination. Le temps et la position restent sous le contrôle de la [simulation de vol](../../app/game/spee/voyage.ts).

## Échelle et orientation

[VoyageSky](../../app/game/spee/VoyageSky.ts) évalue la position des **35 astres** à la date de mission. La caméra se situe à la position héliocentrique du poste actif, décalée de la longueur réelle du bras de poursuite ou de la position de l’œil. La proue correspond à −Z dans la cabine. Dans le repère écliptique J2000, le vecteur de droite est le produit vectoriel de la direction de vol et du haut du pont.

La différence entre le centre de l’astre et l’œil est calculée en double précision, puis divisée par le rayon de cet astre. Une sphère centrée dans le viseur à la distance *d* de son centre doit occuper un demi-angle de *arcsin(R/d)*. Le [matériau de vol](../../app/game/spee/solarMaterials.ts) calcule l’intersection du rayon de vue avec la surface. La Terre emploie les deux demi-axes WGS84. Les autres astres emploient leurs rayons moyens. Les anneaux de Jupiter, Saturne, Uranus et Neptune suivent le plan équatorial du corps.

Le catalogue local fournit les directions équatoriales et magnitudes de **8 874 étoiles**, converties dans le repère écliptique. La bande de la Voie lactée est une représentation procédurale orientée vers le centre galactique. Les disques planétaires sous un quart de pixel de rayon sont écartés. Le Soleil conserve sa couronne. Une occultation par un astre atténue l’éclairage direct du véhicule.

## Portée et limites

Le rendu partage les cartes terrestres de jour et de nuit avec l’orbite basse. Les [27 images du manifeste](../../public/game/spee/solar/manifest.json) se chargent localement à mesure que les corps deviennent visibles. La photographie de la face visible de la Lune se fond dans une face cachée synthétique. Les petites structures sous la résolution des cartes, les nuages, les halos, la couronne solaire et les [effets de vitesse](../../app/game/spee/SpaceTrails.ts) relèvent de la direction artistique. Les couleurs atmosphériques et hauteurs d’échelle sont indicatives. La simulation ne résout ni transfert radiatif complet ni aberration relativiste. Le relief de proximité de cette passe visuelle ne fournit aucune collision au sol.

## Vérification

Depuis la racine du dépôt, exécuter `SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test --test-isolation=none tests/spee-voyage-view.test.mjs tests/spee-carrier.test.mjs`.

Le banc vérifie les axes et décalages de caméra des 35 corps, le roulis aux pôles, les occultations, les marqueurs déportés, le partage des textures et la stabilité de la caméra en saut. Un contrôle WebGL mesure le disque du Soleil à trois puis six rayons solaires. Pour une image de 480 × 270 px et un angle vertical de 60°, les diamètres attendus sont d’environ 165 et 79 px, avec une tolérance de 4 px pour le bord lumineux. La revue visuelle hors réseau couvre les deux postes, la navette en portrait et le survol de la Terre, de Mars, de Saturne et de la Lune.
