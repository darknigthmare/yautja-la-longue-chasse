# SPEE 13 · Survol libre de la Lune et de Mars

## Du vol orbital au site de pose

Dans le Système solaire, rejoindre l’orbite de la Lune ou de Mars en navette. Descendre en vue de poursuite ou dans le poste de pilotage. Au passage des 650 m au-dessus du relief, le pilotage local reprend le cap, le tangage, le roulis et les vitesses de la navette. La vitesse de survol peut atteindre **11 500 m/s**. Cette limite et les accélérations sont celles du jeu.

Maintenir la poussée et la commande de sprint pour traverser le paysage. En relâchant la commande, la navette ralentit. **X** freine immédiatement. À faible garde au sol, les propulseurs deviennent plus précis. **E** amorce la pose sur une zone dégagée. Les prélèvements, la marche, le rappel et le retour à bord restent attachés au site de pose. La marche garde son périmètre local. Le survol manuel couvre les deux corps entiers.

Maintenir **Espace** pour décoller et rejoindre l’orbite du même astre. Une sortie directe en altitude inscrit le bilan au journal. Si le pilote quitte le site à basse altitude, le changement de secteur inscrit le bilan du site quitté et libère les trois emplacements de prélèvement du site suivant. Le vaisseau-mère reste à sa propre position.

## Ce qui suit le mouvement

[La simulation locale](../../app/game/spee/remoteFlight.ts) déplace l’origine du repère tangent dès que le déplacement horizontal dépasse 192 m. À chaque changement, elle conserve le décalage entre les coordonnées exactes et l’origine arrondie du site. Le cap et la vitesse horizontale tournent du même angle avec le changement de méridien. Les commandes gardent ainsi leur sens lors d’un passage au pôle. La position voyage avec la sauvegarde.

La simulation examine le relief chaque 1/60 s, avec des sondes espacées de 4 m au plus sur la trajectoire. En croisière, le maintien de la hauteur suit les grandes formes du relief. Une enveloppe de sécurité relève la coque à la rencontre d’une crête. Les aires dégagées autour de la rampe et des dépôts sont des aménagements de jeu.

Le [rendu](../../app/game/spee/RemoteTerrain.ts) superpose progressivement le relief local à la sphère orbitale entre 85 et 35 km de hauteur. Le même maillage de 124 anneaux et 128 directions couvre les abords du pilote et le lointain. La caméra, le Soleil et l’orientation du terrain partagent le repère du corps. Le raccord de hauteur entre le rayon de référence et le relief mesuré s’effectue entre 110 et 25 km. Le poste de pilotage garde les mêmes instruments pendant la descente et la remontée.

Les altitudes proviennent des grilles lunaires et martiennes de [bodyDEM](../../app/game/spee/bodyDEM.ts). Les grains, les rochers, la poussière atmosphérique et les détails plus fins que les grilles sont synthétiques. La navigation s’appuie sur des sphères de rayon moyen. Le survol respecte les distances et vitesses à cette échelle, avec une commande de suivi du relief et sans modèle de rentrée balistique.

## Vérification

```sh
node --test --test-isolation=none tests/spee-remote-flight.test.mjs tests/spee-mapped-flight.test.mjs tests/spee-cockpit.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test --test-isolation=none tests/spee-mapped-view.test.mjs
```

Le test de survol franchit l’antiméridien à plus de 7 900 m/s puis vérifie la sauvegarde après chaque pas. Pour chaque monde, la distance cumulée dépasse 10,6 km et l’écart entre l’intégration des vitesses et le trajet équatorial reste inférieur à 3 m. Quatre parcours supplémentaires franchissent les deux pôles, freinent et rejoignent le vol orbital.

Le contrôle WebGL isolé couvre 16 vues de 640 × 360 pixels dans Chromium avec SwiftShader. À 650 m, quatre comparaisons entre le rendu spatial et le rendu local, à instant figé en cabine et en poursuite, donnent un écart angulaire de caméra nul et un écart moyen inférieur à 0,024 niveau sur 255 par composante RGBA. Ces mesures excluent le HUD et les performances d’un vol continu sur une machine de jeu.
