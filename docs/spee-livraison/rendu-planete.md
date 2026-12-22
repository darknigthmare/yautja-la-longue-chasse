# Vol terrestre continu

Le mode de vol terrestre garde la même position géographique en passant de la marche à l’orbite. Dans [PlanetView](../../app/game/spee/PlanetView.ts), l’axe X pointe à l’est, Y vers le haut et Z au sud. La caméra à pied est à 1,86 m au-dessus du sol. Le siège du pilote est à 2,67 m au-dessus de la base du vaisseau. En vue extérieure, le bras de caméra s’allonge en orbite pour laisser la Terre visible devant la coque.

## De la surface à l’espace

[Expedition](../../app/game/spee/Expedition.ts) transmet à chaque image un `PlanetFrame` issu de la simulation. Les angles de vue sont en radians, la latitude et la longitude en degrés, les distances en mètres. Le cap tourne du nord vers l’est. La même date julienne détermine la position du Soleil, la phase de la Lune et l’orientation du catalogue d’étoiles.

Le fond est calculé par intersection de chaque rayon de vue avec l’ellipsoïde WGS84. La position et le terme constant de l’intersection sont calculés en double précision avant passage au GPU. Deux corrections le long du rayon rapprochent le point échantillonné du relief distant. L’horizon géométrique lointain est celui de l’ellipsoïde. Les montagnes proches ont leur propre silhouette.

| Plage | Rendu |
| --- | --- |
| À toute hauteur | Globe texturé, alternance jour et nuit, reflets marins, ciel et astres |
| Sous 1 500 km d’altitude | Apparition progressive des lacs et réservoirs dans une fenêtre mobile de 16° traversant l’antiméridien |
| Sous 450 km d’altitude | Détail progressif du littoral marin dans cette même fenêtre |
| Sous 110 km au-dessus du sol | Maillages [PlanetGround](../../app/game/spee/PlanetTerrain.ts) dans le repère tangent, avec raccord progressif au globe entre 55 et 110 km |
| Au-dessus de 750 m de garde au sol | Seconde plage de profondeur pour la coque et les instruments |
| À proximité du sol | Profondeur commune au terrain et aux [acteurs](coque-planete.md), avec contrôle du bras de caméra près du sol |

Le moteur réutilise les textures de l’atlas avec `new PlanetView(renderer, world.orbit.bayMaps)`. L’atlas reste propriétaire de ces textures. La vue libère ses propres ressources à la fermeture avec `dispose()`.

## Lacs, côtes et lumière

La carte de rivage de 1 024 × 1 024 pixels couvre 16° de côté. Le globe et les [maillages proches](sol-planete.md) partagent cette texture. Le moteur la recalcule après un déplacement de 3° en latitude ou longitude. À cette occasion il dessine les seuls polygones de lacs qui croisent la fenêtre. Les anneaux intérieurs conservent les îles. Le rouge donne la couverture terrestre, le bleu supplémentaire identifie l’eau intérieure, et le vert code le niveau du bassin par pas de 32 m dans le rendu lointain.

Le calcul du dégagement et les maillages proches utilisent directement le niveau de jeu de [chaque bassin](hydrographie.md). Pour une garde de 625 m au-dessus du Léman, le vaisseau se trouve à 997 m d’altitude. À la même garde au-dessus du Titicaca, il se trouve à 4 437 m. Un pixel représente environ 1,74 km dans le sens nord-sud. Le rendu rapproché prend le relais pour les chenaux plus étroits. Les petits îlots ou méandres peuvent disparaître pendant la montée.

Le reflet dépend de l’angle du soleil et de la pente apparente de l’eau. La géométrie de WGS84 détermine si la Terre masque le Soleil au vaisseau, même à 20 000 km. Le disque solaire tient compte de la distance Terre–Soleil. Au crépuscule, sa teinte dépend de la longueur du trajet dans l’atmosphère. La nuit, le masque d’eau atténue les lumières VIIRS sur les bassins. Le grain de la glace s’appuie sur une projection polaire pour éviter des traînées à la convergence des méridiens.

## Sources et limites

- Le [manifeste NASA WorldWind](../../public/game/spee/earth/manifest.json) référence Blue Marble de mai 2004, les lumières VIIRS de 2012 et le catalogue d’étoiles. Les deux images ont une définition de 2 048 × 1 024 pixels.
- [NOAA ETOPO5](relief-planete.md) fournit le relief et la bathymétrie. La vue distante condense les hauteurs, profondeurs et pentes dans quatre canaux. Une carte graphique limitée à 4 096 pixels réduit cette texture à 2 160 × 1 081 nœuds. Le maillage proche et la simulation gardent la grille complète.
- Les [côtes](surface-planete.md) et les [lacs et réservoirs](lacs-planete.md) proviennent de Natural Earth à l’échelle 1/10 000 000. La fiche des lacs détaille les sources des niveaux, dont MONDIAL et les valeurs estimées. L’altitude au-dessus du niveau moyen de la mer est appliquée selon la normale de WGS84, sans correction régionale du géoïde. Les cartes régionales des missions restent indépendantes.
- Les nuages dérivent sur une couche simulée à 4,5 km. La diffusion atmosphérique, le grain des sols, les reflets, la banquise flottante, l’aspect de la Lune et la palette thermique sont des effets visuels. Le jeu ne reproduit ni la météo en direct ni la température mesurée. La banquise reste une surface maritime.

## Vérification visuelle

Depuis la racine du dépôt, le test suivant exerce vingt-cinq cadrages sous Chromium, dont les deux caméras, les deux pôles, les fjords, le Léman, le Titicaca, l’antiméridien, le coucher de soleil et le vol à 20 000 km. Pour conserver les images, définir aussi `SPEE_QA_CAPTURE` avec un dossier de sortie.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test tests/spee-planet-view.test.mjs
```

Le test vérifie les paramètres de caméra, les niveaux des lacs, la réutilisation de la tuile, le passage à 110 km, l’ombre de la Terre, les erreurs WebGL et la libération des textures. En mode capture, les durées en millisecondes indiquent le dessin du littoral, la soumission de l’image et le délai total incluant la lecture des pixels du GPU. Ces mesures sur une page isolée ne donnent pas la cadence en jeu. Les entrées et les sauvegardes ont leurs propres tests.
