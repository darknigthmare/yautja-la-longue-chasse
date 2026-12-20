# SPEE 8 · Le vaisseau et son pilote sur Terre

Le vol libre reprend la même coque de reconnaissance et le même éclaireur masqué que le hangar. La séquence suit le pilote qui quitte son poste, traverse le sas et descend la rampe pour explorer le terrain. Le chasseur conserve sa tenue, ses instruments et ses articulations. Cette sortie n’ajoute ni rite de clan, ni personnage, ni récompense de campagne.

## La position du vaisseau

Le modèle regarde vers son axe local −Z. Le cap augmente dans le sens horaire depuis le nord. En vol, le pilote sert d’origine au repère tangent. À pied, la coque conserve sa latitude, sa longitude et son cap de stationnement. Sa hauteur vient de `surfaceHeight`, le même modèle de surface que la marche.

`parkedPose` applique à la coque la transformation entre les deux repères tangents WGS84. La translation et la rotation sont calculées en double précision avant le rendu. Le nez reste donc orienté correctement lorsqu’un déplacement traverse un pôle. Le passage entre les longitudes +180° et −180° ne déplace pas le vaisseau. Au-delà de 4 km du pilote, la coque et ses effets sont masqués. Ils retrouvent leur position quand le pilote revient dans ce rayon.

## Pilotage et débarquement

En vue subjective, le pivot se trouve à hauteur des yeux, à 2,67 m au-dessus des patins. Le cadran central représente l’assiette. Les segments de gauche se remplissent à l’approche du sol et ceux de droite accompagnent la poussée et le freinage. Les deux traits inférieurs suivent le déploiement du train entre 25 et 7 m. Les nombres et indications de navigation figurent sur le HUD.

En vue extérieure, le vaisseau s’incline avec le mouvement et les virages. Les jets, le souffle au sol et le train utilisent les effets déjà présents dans les missions. Le repère de pose suit la pente locale estimée à partir de quatre points autour du vaisseau. La poussée affichée est une indication visuelle déduite du déplacement. La simulation de vol conserve la maîtrise des vitesses et des positions.

Au passage à pied, la vue extérieure montre les trois derniers mètres de descente en 0,49 s puis le pilote en mouvement sur la rampe jusqu’à 9 m derrière le centre du vaisseau. Le plan complet dure 1,45 s. Marcher immédiatement ou passer à la première personne interrompt ce plan. Sur une reprise de partie déjà à pied, le pilote apparaît directement à sa position enregistrée. La caméra se rapproche si le fuselage ou une aile masque l’éclaireur. La remontée à bord est disponible à moins de 13 m.

## Poser le vaisseau en pente

Le cercle cyan apparaît sous 80 m au-dessus des surfaces où le vaisseau peut se poser. En terrain incliné, changer de cap peut répartir autrement le poids sur les quatre patins et rendre l’approche possible. Au-dessus d’un lac, le souffle des réacteurs soulève des embruns, y compris si le niveau de l’eau se trouve à plusieurs centaines de mètres d’altitude.

La simulation et le rendu utilisent le même plan de pose, calculé par `landingPad` sur les quatre appuis. Les patins se trouvent à 2,17 m de l’axe, 2,32 m en avant et 2,82 m en arrière du centre. La simulation vérifie notamment la pente, limitée à 8°, l’écart de hauteur entre les appuis, limité à 80 cm, et l’écart de chaque appui au plan moyen, limité à 15 cm.

À l’atterrissage, la coque rejoint progressivement l’inclinaison du plan. Chaque amortisseur ajuste ensuite son appui au relief local, dans une course de 20 cm de part et d’autre de sa position nominale. La rampe pivote sur le seuil du sas jusqu’à ce que le centre de son extrémité touche le terrain. Sa longueur reste fixe. Au décollage, la suspension se détend et la coque reprend son assiette de vol.

Le pilote garde le torse droit. Pour chaque pas, le jeu distingue le plancher du sas, la rampe et le sol. Il ajuste la hauteur du bassin, la flexion du genou et l’orientation de la semelle en conservant la longueur des jambes et le mouvement du pied qui se lève. L’ombre suit la pente sous le marcheur.

Le plan des pieds est estimé sur 70 cm. Le contrôle porte sur le centre des appuis et de l’extrémité de la rampe. Un bord de patin ou de rampe peut donc traverser légèrement une bosse entre les points mesurés. Les mesures décrivent le relief du jeu, dont la résolution varie avec les données disponibles sur Terre.

## Vision et camouflage

La vision thermique représente le pilote en jaune et la coque en orange. L’équipement et les articulations suivent le même traitement que le corps. Le camouflage s’applique au pilote à pied ou à la coque vue de l’extérieur en vol. Le poste de pilotage reste lisible et le mode thermique laisse apparaître les signatures chaudes. Le shader anime les contours de la silhouette sans capture supplémentaire de l’écran. C’est une approximation optique, sans réfraction du paysage ni calcul physique de température.

## Vérifications

```sh
node --test --test-isolation=none tests/spee-planet-rig.test.mjs
```

Les sept tests vérifient les deux pôles et l’antiméridien, le poste de pilotage à 20 000 km, le train, la sortie, le retour après éloignement, la caméra, le camouflage et les contacts au sol. À 46,575° N et 8,05193° E, le scénario mesure une pente de 7,46° pour un cap de 1,04 rad. Le test exige moins de 1 mm d’écart entre le relief simulé et chaque centre d’appui ou le bout de la rampe. Pendant 65 pas de simulation à 60 Hz, au moins une semelle reste à moins de 3 mm du relief et chaque pied se lève à son tour.

Le contrôle de `PlanetView` dans Chromium avec SwiftShader en 960 × 540 couvre six vues, de l’approche alpine au survol du Léman à 372 m d’altitude. Aucune erreur WebGL n’a été relevée. Les captures locales sont dans `work/spee-v8-*.png`. Elles montrent la scène 3D sans l’interface de navigation.
