# SPEE 12 · Le vaisseau et son pilote sur Terre

Le vol libre reprend la même coque de reconnaissance et le même éclaireur masqué que le hangar. La séquence suit le pilote qui quitte son poste, traverse le sas et descend la rampe pour explorer le terrain. Le chasseur conserve sa tenue, ses instruments et ses articulations. Cette sortie n’ajoute ni rite de clan, ni personnage, ni récompense de campagne.

## La position du vaisseau

Le modèle regarde vers son axe local −Z. Le cap augmente dans le sens horaire depuis le nord. En vol, le pilote sert d’origine au repère tangent. Quand le pilote se déplace à pied, la coque conserve sa latitude, sa longitude et son cap de stationnement jusqu’au rappel. Sa hauteur vient de `surfaceHeight`, le même modèle de surface que la marche.

`parkedPose` applique à la coque la transformation entre les deux repères tangents WGS84. La translation et la rotation sont calculées en double précision avant le rendu. Le nez reste donc orienté correctement lorsqu’un déplacement traverse un pôle. Le passage entre les longitudes +180° et −180° ne déplace pas le vaisseau. Au-delà de 4 km du pilote, la coque et ses effets sont masqués. Ils retrouvent leur position quand le pilote revient dans ce rayon.

## Pilotage et débarquement

En vue subjective, le pivot se trouve à hauteur des yeux, à 2,67 m au-dessus des patins. Le cadran central représente l’assiette. Les segments de gauche se remplissent à l’approche du sol et ceux de droite accompagnent la poussée et le freinage. Les deux traits inférieurs suivent le déploiement du train entre 25 et 7 m. Les nombres et indications de navigation figurent sur le HUD.

En vue extérieure, le vaisseau s’incline avec le mouvement et les virages. Les jets, le souffle au sol et le train utilisent les effets déjà présents dans les missions. Le repère de pose suit la pente locale estimée à partir de quatre points autour du vaisseau. La poussée affichée est une indication visuelle déduite du déplacement. La simulation de vol conserve la maîtrise des vitesses et des positions.

Au passage à pied, la vue extérieure montre les trois derniers mètres de descente en 0,49 s puis le pilote en mouvement sur la rampe jusqu’à 9 m derrière le centre du vaisseau. Le plan complet dure 1,45 s. Marcher immédiatement ou passer à la première personne interrompt ce plan. Sur une reprise de partie déjà à pied, le pilote apparaît directement à sa position enregistrée. La caméra se rapproche si le fuselage ou une aile masque l’éclaireur. La remontée à bord est disponible à moins de 13 m.

## Poser le vaisseau en pente

Le cercle cyan apparaît sous 80 m au-dessus des surfaces où le vaisseau peut se poser. En terrain incliné, changer de cap peut répartir autrement le poids sur les quatre patins et rendre l’approche possible. Au-dessus d’un lac, le souffle des réacteurs soulève des embruns, y compris si le niveau de l’eau se trouve à plusieurs centaines de mètres d’altitude.

La simulation et le rendu utilisent le même plan de pose, calculé par `landingPad` sur les quatre appuis. Les patins se trouvent à 2,17 m de l’axe, 2,32 m en avant et 2,82 m en arrière du centre. La simulation vérifie notamment la pente, limitée à 8°, l’écart de hauteur entre les appuis, limité à 80 cm, et l’écart de chaque appui au plan moyen, limité à 15 cm.

À l’atterrissage, la coque rejoint progressivement l’inclinaison du plan. Chaque amortisseur ajuste ensuite son appui au relief local, dans une course de 20 cm de part et d’autre de sa position nominale. La rampe pivote sur le seuil du sas jusqu’à ce que le centre de son extrémité touche le terrain. Sa longueur reste fixe. Au décollage, la suspension se détend et la coque reprend son assiette de vol.

Pour chaque pas, le jeu distingue le plancher du sas, la rampe et le sol. Il ajuste la hauteur du bassin, la flexion du genou et l’orientation de la semelle en conservant la longueur des jambes et le mouvement du pied qui se lève. L’ombre suit la pente sous le marcheur.

Au bas de la rampe, un pied peut avoir le talon sur le métal et la pointe sur le terrain. Le jeu mesure alors les deux extrémités de la semelle et son milieu. Il incline la botte pour franchir la jonction puis retrouve le plan du sol. En marche et en course, la jambe d’appui compense le déplacement du bassin pendant que l’autre pied quitte le sol. La longueur du pas dépend de la vitesse et de la cadence. Un changement brusque de cap, de vitesse ou de pente peut encore faire glisser le pied.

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

## Rappel au treuil

À pied, **H** appelle le vaisseau si la zone permet l’extraction. En cas de repli, le pilote rejoint d’abord le point retenu. La coque quitte ensuite ses appuis et gagne la verticale du pilote. Pendant la manœuvre, **V** alterne entre les deux vues. **H** ou **X** interrompt le rappel. Si le pilote est déjà suspendu, le câble le raccompagne au sol avant que la coque reparte.

| Étape | Repère visible |
|---|---|
| Approche | Le pilote consulte son brassard. Avec le masque actif, la ligne et le crochet remplacent le balayage sur l’écran. |
| Descente du crochet | La caméra extérieure recule pour cadrer la navette et le pilote, puis se rapproche du harnais. Les deux mâchoires se ferment sur l’anneau dorsal et le témoin du brassard confirme la prise. |
| Remontée | Le pilote serre les deux sangles de poitrine et replie les jambes. Le corps s’incline autour de l’anneau dorsal. La visée reste libre jusqu’à l’alignement du chariot avec la soute. |
| Transfert | Le chariot recule sous la soute. Le pilote franchit la trappe sur une plate-forme, se libère du harnais, rejoint le siège et referme ses mains sur les deux manches. |

La [simulation du rappel](../../app/game/spee/planetRecall.ts) fournit la position du vaisseau, la longueur de câble et la hauteur du pilote. Le [rendu](../../app/game/spee/PlanetRig.ts) mesure ces distances en mètres dans le repère tangent. En stationnaire, les patins sont à 16 m du sol, le guide du câble à 0,64 m au-dessus des patins et l’anneau à 1,51 m au-dessus des pieds. À la verticale, la distance entre le guide et l’anneau est de 15,13 m. Le guide se décale de 40,1 cm vers le dos du pilote pour laisser passer son casque. Le galet de 11,3 cm de rayon tourne selon la longueur dévidée. La prise, les jambes et la caméra dépendent de la position courante, y compris pendant le retour inverse.

### Déport dans le vent

Le [calcul du pendule](../../app/game/spee/planetWinch.ts) sépare la hauteur dévidée du déplacement horizontal. Le [galet et le crochet](../../app/game/spee/RetrievalRig.ts) reprennent la longueur oblique du câble et le déplacement est–sud dans le repère tangent. Tant que le crochet est libre, le pilote garde ses pieds en place. Une fois suspendu, il suit le crochet et corrige son inclinaison avec le mouvement de la charge. L’anneau reste au point de prise pendant cette correction. Le brassard montre le déport latéral vu du pilote, la tension sur un arc gradué jusqu’à 2 500 N et l’alerte en rouge en cas de retour de sécurité.

Le câble est représenté par un segment tendu entre deux points mobiles. Le calcul du vent agit sur la charge. Il ne résout pas la déformation de chaque brin ni la turbulence des réacteurs. Le cadrage extérieur tient compte du relief. Une façade proche peut encore masquer le treuil.

### De la trappe au siège

Entre 10,38 m et 13,55 m de levée, le chariot parcourt 2,19 m vers l’arrière de la [coque](../../app/game/spee/models.ts). Les deux battants du plancher s’écartent et la plate-forme se déploie sous les bottes. Une fois le câble rentré, les 3,25 s de transfert commencent. La plate-forme rejoint le plancher situé à 1 m au-dessus des patins. Le crochet s’ouvre puis remonte sous le plafond. Dès que le pilote a dégagé le puits, la plate-forme redescend et les deux battants se referment. Une annulation reprend ce mouvement en sens inverse.

En vue extérieure, le cadre passe dans la soute à la fin de l’enroulement puis revient derrière le vaisseau pour l’ascension. La vue subjective accompagne l’élévateur et la marche jusqu’au poste. Le joueur peut changer de vue pendant ces mouvements.

Le [siège](../../app/game/spee/PilotSeat.ts) s’efface dans le plancher avant le passage du pilote. L’assise se relève, le dossier se déploie, les jambes fléchissent et les mains gagnent les manches. Les yeux se stabilisent à 2,67 m au-dessus des patins. Le manche gauche suit la puissance, les deux commandes s’inclinent en virage. Les gantelets fermés prennent la place des mains de lecture en vue subjective. Sur un écran étroit, l’écartement des commandes diminue pour conserver les deux mains dans le champ.

Dans le [hangar](../../app/game/spee/Cockpit.ts), **E** près du siège lance une installation de 1,55 s depuis la position réelle du joueur dans le couloir. L’installation emploie la même assise et les mêmes commandes que le vol terrestre. Elle ne bloque pas un ordre de départ anticipé. La trappe ventrale et le treuil de récupération décrits ici sont réservés au vol terrestre.

## Vision et camouflage

La vision thermique représente le pilote en jaune et la coque en orange. L’équipement et les articulations suivent le même traitement que le corps. Le camouflage s’applique au pilote à pied ou à la coque vue de l’extérieur en vol. Le poste de pilotage reste lisible et le mode thermique laisse apparaître les signatures chaudes. Le shader anime les contours de la silhouette sans capture supplémentaire de l’écran. C’est une approximation optique, sans réfraction du paysage ni calcul physique de température.

## Rentrée et remontée

Au voisinage de la Terre, la navette spatiale passe à la caméra terrestre dès 230 km d’altitude. [`ShuttleView`](../../app/game/spee/ShuttleView.ts) convertit les vitesses vers l’est, le nord et le haut en une route et deux vitesses, horizontale et verticale. La caméra suit le cap du nez, même lorsque la navette dérive. Un roulis positif abaisse l’aile droite. En altitude, la poursuite accompagne toute l’inclinaison du pilote. Dans les basses couches, elle en conserve une partie pour garder l’horizon lisible. Le champ de vision s’élargit avec la vitesse et l’impulsion.

Entre 226 et 160 km, le ciel orbital, le globe et l’éclairage de la coque cèdent progressivement la place au rendu terrestre. Les deux caméras visent dans la même direction géographique. Les nuages procéduraux de la couche située à 4,5 km projettent une ombre sur la partie éclairée de la surface. Le rendu utilise les cartes déjà présentes dans le jeu. La nébulosité est synthétique.

En cabine, un balayage remplace les données orbitales par l’horizon artificiel et les indicateurs atmosphériques entre 219 et 161 km. Le même poste de pilotage reste visible. À 120 km au-dessus du niveau moyen de la mer, le modèle de vol change. La caméra, la coque et les animations gardent leur repère et leur horloge. La remontée emprunte le même parcours en sens inverse.

[`entryHeat`](../../app/game/spee/planetOperation.ts) fournit une intensité de jeu fonction de la vitesse totale et de l’altitude. Sous 250 m/s ou au-dessus de 120 km, la traînée disparaît. À forte vitesse, [`EntryWake`](../../app/game/spee/PlanetOptics.ts) oriente une enveloppe lumineuse à l’opposé du déplacement de la coque. Une descente verticale laisse ainsi le sillage au-dessus de l’appareil. Les bords de l’indicateur d’assiette rougissent et le métal de la coque réagit à cette même intensité. La lueur est un repère de pilotage. Elle ne modélise ni la température réelle de la coque, ni une ablation thermique.

Les 104 filaments du sillage suivent la vitesse réelle sur les trois axes. Ils indiquent le sens de la dérive au pilote qui traverse l’atmosphère de biais. L’horizon artificiel, lui, indique le tangage et le roulis de la coque.

[`PlanetView`](../../app/game/spee/PlanetView.ts) appelle [`PlanetActors.update`](../../app/game/spee/PlanetRig.ts) après avoir placé la caméra. Les positions sont en mètres, les angles en radians et le pas en secondes. Le corps et la vue subjective partagent leurs ressources. À la sortie, le moteur rétablit les matériaux d’origine, détache les copies de transformation des avant-bras puis libère une fois la géométrie, l’afficheur, les matériaux et la traînée. Aucun état de pose supplémentaire n’est sérialisé.

## Vérifications

```sh
node --test --test-isolation=none tests/spee-planet-rig.test.mjs tests/spee-cockpit.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test --test-isolation=none tests/spee-planet-view.test.mjs tests/spee-shuttle-view.test.mjs
```

Les sept contrôles de départ vérifient les deux pôles et l’antiméridien, le poste de pilotage à 20 000 km, le train, la sortie, le retour après éloignement, la caméra, le camouflage et les contacts au sol. À 46,575° N et 8,05193° E, le scénario mesure une pente de 7,46° pour un cap de 1,04 rad. Le test exige moins de 1 mm d’écart entre le relief simulé et chaque centre d’appui ou le bout de la rampe. Pendant 65 pas de simulation à 60 Hz, au moins une semelle reste à moins de 3 mm du relief et chaque pied se lève à son tour.

Six contrôles supplémentaires portent sur le mouvement interrompu du masque, le contact de l’index avec le brassard, la lecture en portrait et en paysage, le sprint de côté, le sens de la traînée et la libération des ressources. Le test exige moins de 6 mm entre l’index et le centre du lecteur à l’instant du contact. Pendant 30 images de sprint latéral à 60 Hz, au moins une semelle reste à moins de 5 mm de la surface calculée.

Le contrôle visuel de SPEE 9 sous Chromium et SwiftShader couvre 17 états du rendu isolé en 960 × 540 et 390 × 600, dont les deux vues du brassard, la visière, le camouflage, la course et les deux directions de rentrée. Les prises de vue utilisent le terrain et le modèle du jeu avec un éclairage de contrôle, sans le HUD. Ces vérifications ne mesurent pas la cadence sur un GPU de jeu.

SPEE 10 ajoute six contrôles au fichier, soit 19 au total. À 60 Hz en ligne droite, à 4,2 puis 7,2 m/s, le test avant et arrière limite le déplacement longitudinal d’une semelle en appui à 2 mm entre deux images. Un autre scénario suit les deux extrémités des bottes au débouché de la rampe à 120 Hz. Les autres contrôles suivent le galet, les mâchoires et la prise dorsale en montée et en descente, l’afficheur et le regard en vue subjective, l’approche d’une coque de l’autre côté de l’antiméridien et le cadrage vertical.

Le contrôle visuel du rappel sous Chromium et SwiftShader couvre 21 vues isolées en 960 × 540 et 390 × 600. Il utilise des positions calculées par la simulation de vol à Paris et un éclairage de contrôle. Les gros plans du harnais et le retour inverse servent à contrôler les articulations. Ces images ne vérifient ni l’affichage du HUD ni la présence du bâti réel autour du pilote.

SPEE 11 porte ces deux fichiers à 25 contrôles. Les mesures suivent le crochet libre sous une rafale puis l’anneau dorsal après la prise, avec moins de 0,01 mm d’écart dans le cas simulé. Des rayons vérifient l’ouverture du plancher et le dégagement de la caméra dans les deux sens. La prise des deux manches tolère 3 mm d’écart en fin de transfert. Le test du hangar part de trois points distincts du couloir. Ces tolérances portent sur les positions numériques des articulations dans la scène.

Le contrôle visuel de SPEE 11 couvre 32 vues isolées dans Chromium avec SwiftShader. Il suit l’installation dans le hangar, la montée, le passage par la soute, la prise des commandes et une interruption sous rafale. Les formats vérifiés sont 960 × 540 et 390 × 600, sans le HUD.

SPEE 12 ajoute deux contrôles dans [`spee-shuttle-view.test.mjs`](../../tests/spee-shuttle-view.test.mjs). Le premier compare les images de l’orbite et de l’atmosphère à trajectoire et instant identiques. Les six passages à 120 km, dans les deux sens, en poursuite et en cabine, ont donné un écart moyen de zéro sur les pixels lus dans Chromium avec SwiftShader, hors HUD. Le test couvre les formats 640 × 360 et 390 × 600. À 230 km, l’écart mesuré entre les caméras reste inférieur à 0,001 mm en position, à 10⁻⁶ radian en orientation et à 10⁻⁶ degré en champ de vision. Le second contrôle vérifie le sens du roulis, le champ de vision et la direction du sillage en dérive. Ces comparaisons à temps figé ne mesurent pas les à-coups éventuels en vol continu.
