# SPEE 9 · Le vaisseau et son pilote sur Terre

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

## Observer depuis la rive

Le pilote est l’éclaireur de reconnaissance déjà présent dans le hangar. À sa sortie, son rôle est de rapporter un relevé. La visière lui permet de lancer une mesure depuis son propre point de vue. Le geste de la main sur le brassard confirme la demande. Seul le résultat de la simulation permet d’identifier ce que le pilote a effectivement vu. Un balayage sans indice produit la même animation. Cette convention appartient au matériel de SPEE. Elle ne prescrit aucun geste rituel aux autres chasseurs de la campagne.

| Action | Réponse du pilote |
|---|---|
| **M** à pied | La main droite rejoint le pivot de la tempe. La plaque de détection se relève au-dessus du casque. L’écran interne reste fermé et le brassard s’éteint. Une seconde pression inverse le geste depuis son angle actuel. |
| **L** avec le masque en service | Le pilote oriente le lecteur gauche vers son regard, appuie avec l’index droit et dégage l’écran. Le cadran balaie pendant la lecture. Les dix segments indiquent la réserve du masque. |
| **V** à pied | Les avant-bras prennent place devant la caméra. Le cadran, ses matériaux et la géométrie des mains restent ceux du corps visible de l’extérieur. Le mouvement laisse l’axe de visée fixe. |
| **L** au poste de pilotage | Une onde lumineuse parcourt l’indicateur d’assiette et deux rangées de témoins reprennent la charge pendant le relevé. |
| Courir, reculer ou se décaler | L’éclaireur incline le buste à la course, inverse la foulée à reculons et tourne le bassin et les semelles dans le sens du pas latéral. La tête compense une partie de cette rotation. |

La demande de mesure vient de `Expedition.planetAction`. La fenêtre de lecture dure 1,5 s dans la simulation. Les bras du [pilote](../../app/game/spee/PlanetScout.ts) utilisent deux segments fixes et un coude orienté vers l’extérieur. La main droite quitte le hublot du brassard après le contact. Ce mouvement ne modifie ni le cap, ni le temps de trajet, ni la réserve. Le cadran reste lisible par son porteur pendant le camouflage et disparaît de la vue extérieure. La vue à hauteur des yeux utilise un placement adapté au champ de vision. Sur un très petit écran, les commandes tactiles peuvent recouvrir une partie du poignet.

La composition initiale de [`createHunter`](../../app/game/spee/models.ts) reste disponible aux missions locales et au hangar. L’équipement supplémentaire du vol libre isole deux pivots pour la nuque et la plaque. Les renforts de tibia, la semelle, les doigts, le harnais et le boîtier du lecteur sont regroupés par articulation. Les détails de métal brossé suivent les pièces rigides. Leur contraste décroît lorsqu’ils deviennent plus petits qu’un pixel.

## Vision et camouflage

La vision thermique représente le pilote en jaune et la coque en orange. L’équipement et les articulations suivent le même traitement que le corps. Le camouflage s’applique au pilote à pied ou à la coque vue de l’extérieur en vol. Le poste de pilotage reste lisible et le mode thermique laisse apparaître les signatures chaudes. Le shader anime les contours de la silhouette sans capture supplémentaire de l’écran. C’est une approximation optique, sans réfraction du paysage ni calcul physique de température.

## Rentrée et remontée

[`entryHeat`](../../app/game/spee/planetOperation.ts) fournit une intensité de jeu fonction de la vitesse totale et de l’altitude. Sous 250 m/s ou au-dessus de 120 km, la traînée disparaît. À forte vitesse, [`EntryWake`](../../app/game/spee/PlanetOptics.ts) oriente une enveloppe lumineuse à l’opposé du déplacement de la coque. Une descente verticale laisse ainsi le sillage au-dessus de l’appareil. Les bords de l’indicateur d’assiette rougissent et le métal de la coque réagit à cette même intensité. La lueur est un repère de pilotage. Elle ne modélise ni la température réelle de la coque, ni une ablation thermique.

[`PlanetView`](../../app/game/spee/PlanetView.ts) appelle [`PlanetActors.update`](../../app/game/spee/PlanetRig.ts) après avoir placé la caméra. Les positions sont en mètres, les angles en radians et le pas en secondes. Le corps et la vue subjective partagent leurs ressources. À la sortie, le moteur rétablit les matériaux d’origine, détache les copies de transformation des avant-bras puis libère une fois la géométrie, l’afficheur, les matériaux et la traînée. Aucun état de pose supplémentaire n’est sérialisé.

## Vérifications

```sh
node --test --test-isolation=none tests/spee-planet-rig.test.mjs
```

Les sept contrôles de départ vérifient les deux pôles et l’antiméridien, le poste de pilotage à 20 000 km, le train, la sortie, le retour après éloignement, la caméra, le camouflage et les contacts au sol. À 46,575° N et 8,05193° E, le scénario mesure une pente de 7,46° pour un cap de 1,04 rad. Le test exige moins de 1 mm d’écart entre le relief simulé et chaque centre d’appui ou le bout de la rampe. Pendant 65 pas de simulation à 60 Hz, au moins une semelle reste à moins de 3 mm du relief et chaque pied se lève à son tour.

Six contrôles supplémentaires portent sur le mouvement interrompu du masque, le contact de l’index avec le brassard, la lecture en portrait et en paysage, le sprint de côté, le sens de la traînée et la libération des ressources. Le test exige moins de 6 mm entre l’index et le centre du lecteur à l’instant du contact. Pendant 30 images de sprint latéral à 60 Hz, au moins une semelle reste à moins de 5 mm de la surface calculée.

Le contrôle visuel de SPEE 9 sous Chromium et SwiftShader couvre 17 états du rendu isolé en 960 × 540 et 390 × 600, dont les deux vues du brassard, la visière, le camouflage, la course et les deux directions de rentrée. Les prises de vue utilisent le terrain et le modèle du jeu avec un éclairage de contrôle, sans le HUD. Ces vérifications ne mesurent pas la cadence sur un GPU de jeu.
