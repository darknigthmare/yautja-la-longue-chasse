# Chiens de chasse — laisse physique V1

La suite [Commandes de chaîne V3](hound-leash-controls-v3.md) expose maintenant
trois longueurs dans le panneau natif et documente leur vérification. La physique,
les identités des compagnons et le format de checkpoint décrits ici sont conservés.

## Fonction disponible

Le chien qui accompagne la chasse peut rester libre ou recevoir une laisse à
chaîne depuis son panneau d’ordres. La chaîne relie la **main réelle du rig du
chasseur** au collier du chien. Sa longueur limite leurs déplacements ; ses
segments prennent du mou et contournent les solides pris en compte par le jeu.
Le joueur peut lâcher la poignée à distance. Pour l’attacher de nouveau, il doit
revenir au collier par un passage dégagé.

Cette extension conserve l’identité, les PV, les blessures, les commandes, les
aptitudes et la progression des chiens V147. Le nouveau catalogue
`tracker-hound-2010` utilise l’aptitude `tracker`. L’entrée historique
`user-preddog-2018` reste un `guard` et les compagnons originaux gardent leurs
propres identités. Le choix de la laisse ne remplace aucun de ces animaux.

Les dimensions, seuils et règles ci-dessous sont des **paramètres de jeu**.
Le système est une contrainte physique 2D bornée, pas une mesure de la force
d’un animal, une simulation anatomique ou une certification de fidélité à une
représentation cinématographique.

Sources d’implémentation :

- [Moteur de la chaîne](../../app/game/systems/houndLeashV1.ts).
- [Commandes et simulation des chiens](../../app/game/systems/huntingHoundsV147.ts).
- [Raccord natif et panneau d’ordres](../../app/game/HuntCanvas.tsx).
- [Rendu des maillons](../../app/game/houndLeashRenderingV1.ts).

## Attacher, libérer et donner un ordre

Le bouton **Attacher la laisse** devient disponible lorsque le chien est vivant,
que la main se trouve à 86 pixels ou moins du collier et qu’aucun solide ne coupe
le segment entre ces deux points. La longueur standard affichée par le jeu est
220 pixels. Les distances sont exprimées dans le monde du jeu ; le zoom et la
taille du navigateur ne les changent pas.

La commande vérifie de nouveau ces conditions dans la simulation. Un ancien
état de l’interface ne peut donc pas autoriser une attache à travers un obstacle.
Le refus indique si le chien est trop loin, si le point d’accroche est bloqué,
si la longueur est invalide ou si l’animal est mort.

**Libérer la laisse** lâche la poignée, sans déplacement immédiat du chien ni
modification de son ordre. Le chien peut poursuivre son pistage ou son attaque
avec les règles de déplacement libre existantes. La chaîne n’est plus simulée
ni dessinée entre le joueur et le chien ; le collier reste visible sur l’animal
qui l’a reçu. Ce comportement ne simule pas une chaîne libre traînée au sol.

L’API accepte une longueur comprise entre 100 et 360 pixels. L’interface V1
utilisait seulement 220 pixels. La suite V3 expose 100, 220 et 360 pixels via
`resizeHoundLeashV1`, y compris pendant l’attache : le trajet réel autour des
obstacles doit tenir dans la longueur choisie. Sinon le réglage est refusé ;
réduire une valeur ne peut pas rembobiner instantanément le chien à travers le décor.

Les seuils d’ordres existants restent applicables :

| Ordre | Lien minimal | Effet avec la laisse |
| --- | ---: | --- |
| Revenir | 0 | Le chien rejoint le pied tant que le chemin de son collier reste autorisé. |
| Pister | 25 | Il suit une trace fraîche ; une trace au-delà de sa portée effective peut le maintenir en bout de laisse. |
| Rabattre | 50 | Il doit réellement atteindre son côté de rabattage et disposer d’un contact dégagé avec la proie. |
| Attaquer | 75 | Il doit réellement entrer dans la distance de morsure avant de produire un coup. |
| Signature d’aptitude | 100 | L’effet propre au rôle reste soumis à la même longueur ; une ancienne identité sans aptitude ne reçoit pas de signature inventée. |

La chaîne ne produit aucun dégât, soin, gain de lien, marqueur de proie ou crédit
d’ordre. Attacher et libérer ne donnent aucune progression. Un ordre bloqué par
la longueur ne se termine pas artificiellement. Le gain de lien existant reste
plafonné à cinq par chasse, d’après les ordres effectivement accomplis.

La morsure ordinaire conserve sa portée de 36 pixels, ses 12 dégâts et son
intervalle de 0,9 seconde. Le test de contact dégagé s’ajoute à ces conditions
pour le chien attaché : être numériquement proche de l’autre côté d’un mur ne
permet pas de mordre ou de rabattre à travers lui. Le pistage suit une odeur et
conserve sa propre règle de distance ; ce n’est pas une observation visuelle de
drone. Le rôle pisteur marque à 175 pixels, la valeur historique sans rôle est
140 pixels. Une marque reste temporaire selon le système V147.

## Paramètres et ancrages

| Paramètre | Valeur | Usage |
| --- | ---: | --- |
| Longueur standard | 220 px | Distance disponible le long du trajet de chaîne. |
| Longueurs acceptées par l’API | 100–360 px | Bornes validées à l’attache et à la reprise. |
| Distance d’attache | 86 px | Segment direct main–collier, libre de solide. |
| Nombre de segments | 24 | 25 nœuds, dont les deux ancrages. |
| Pas fixe de chaîne | 1/120 s | Intégration du mou et correction des longueurs. |
| Temps maximal consommé par appel | 0,1 s | Une suspension ne rattrape pas une longue absence. |
| Itérations de contrainte par pas | 12 | Compromis de coût et de stabilité. |
| Accélération verticale du mou | 480 px/s² | Gravité de jeu, axe Y orienté vers le bas. |
| Conservation de déplacement Verlet | 0,985 | Amortissement par sous-pas. |
| Marge autour des solides | 2 px | Évite les maillons passant sur le bord intérieur d’un mur. |
| Solides locaux maximum | 32 | Au-delà, le calcul refuse le déplacement concerné. |
| Collier des compagnons historiques | `(0, -34)` depuis les pieds | Point historique conservé. |
| Collier Tracker 2010 | `(26 × orientation, -30)` | Point du cou mesuré sur le corps livré à 54 pixels de haut. |
| Collier du chien 2018 | `(27 × orientation, -31)` | Point du cou mesuré sur le corps livré à 54 pixels de haut. |
| Réconciliations de pose maximum | 4 | Aligne corps, vitesse, pose et main du chasseur. |

La main vient de `solvePlayerRigFrame(...).anchors.handGrip`. Elle n’est pas
remplacée par le centre du joueur ou une position d’interface.
`houndCollarOffsetV1(catalogueId, facing)` fournit le même décalage de cou au
contrôleur, au renderer et à l’interface. L’orientation vaut +1 à droite et −1
à gauche : le point d’attache se retourne avec le corps, au lieu de rester sur
son ancien côté.

Le contrôleur limite le déplacement du collier **avant** de vérifier les
contacts de combat. Il calcule ensuite les nœuds de la chaîne. Le raccord natif
reprojette la correction de la main sur le corps entier du chasseur avec les
collisions habituelles de plateformes et de couverts.

L’arrêt d’une traction peut changer la pose de course en pose immobile et donc
déplacer la main. Le raccord recalcule cette pose, jusqu’à quatre passes bornées.
Lorsque le chasseur est au sol, la correction garde la hauteur réelle de sa
main et ajuste l’horizontale : elle ne tente pas d’enfoncer son corps dans le
plancher pour réduire la distance.

Une dernière réconciliation a lieu après les actions de gadgets, d’objectifs et
de soins qui peuvent changer la pose. Elle **n’avance ni le chien, ni le combat,
ni le temps de physique**. Réancrer une pose refuse un trajet plus long que la
chaîne disponible. Cette étape évite qu’un changement de pose ajoute de la
longueur image après image. Elle vérifie aussi le collier même lorsque la main
n’a pas bougé : un retournement du chien déplace son cou de 52 ou 54 pixels
suivant l’identité, sans déplacer ses pieds.

## Mou, tension et obstacles

Les nœuds libres utilisent une intégration Verlet, puis des corrections de
distance entre voisins et des projections hors des rectangles solides. Les
deux extrémités restent épinglées à la main et au collier. Chaque segment entier
est aussi testé : deux nœuds placés hors d’un mur mince ne suffisent pas à
garantir qu’un maillon ne le traverse pas.

Si une ligne directe rencontre un obstacle, un petit graphe de visibilité
recherche un trajet par ses coins. Chaque coin retenu reçoit explicitement un
nœud dans la chaîne. La longueur de ce détour consomme la longueur disponible :
le joueur ne gagne pas 220 pixels de portée directe supplémentaires derrière
un couvert.

Le raccord natif utilise :

- les plateformes avec `collision === "solid"` ;
- les couverts dont `protection >= 0.5`, sauf les éléments déjà brisés ;
- le sol de la mission, représenté comme un rectangle sous `floorY`.

Les plateformes à sens unique ne bloquent pas la chaîne. Les obstacles éloignés
de toute zone atteignable avec cette longueur sont exclus du petit graphe. Une
géométrie invalide, plus de 32 solides locaux, un ancrage dans un solide ou
l’absence de route sûre provoquent un blocage ; aucun de ces cas n’autorise à
ignorer silencieusement les collisions.

Le chien conserve son déplacement direct existant. La chaîne sait se disposer
autour d’un coin ; elle ne fournit pas au chien un nouvel algorithme général de
navigation. Un chien retenu par un angle peut nécessiter un rappel, un déplacement
du chasseur ou une libération volontaire.

Si la résolution du corps et de la pose finale ne peut produire un ancrage sûr,
le jeu libère explicitement la poignée et annonce : **« Poignée libérée : le point
d’accroche est bloqué. »** Il ne téléporte pas le chien, ne traverse pas le mur et
ne réduit pas ses PV pour résoudre une incompatibilité géométrique.

La jauge de tension est un indicateur de jeu entre 0 et 1. Elle vaut 0 jusqu’à
70 % de la longueur du trajet, puis croît linéairement jusqu’à 1 à pleine
extension. Elle ne représente pas une force en newtons. La distance exposée à
l’interface est la distance droite main–collier ; elle peut être plus courte
que le trajet réel autour d’un obstacle.

Le solveur de nœuds est itératif. Sa longueur visuelle cumulée peut conserver une
petite erreur numérique ; une longueur dépassant `max(longueur × 1,15,
trajet + 1 px)` déclenche une reconstruction. Cette marge visuelle n’allonge pas
la contrainte de déplacement des acteurs. Les maillons se chevauchent légèrement
au dessin pour se rejoindre, sans modifier la longueur de jeu.

## Blessures, mort et persistance

À 40 % des PV maximum ou moins, le chien blessé abandonne son ordre actif et
revient au pied selon les règles existantes. La laisse reste attachée. Le choix
de l’attacher ou de la libérer ne soigne pas l’animal et ne lui rend pas ses
ordres de combat. La guérison de campagne reste celle du Chenil des Pisteurs.

À zéro PV, la mort reste définitive. La poignée est libérée automatiquement ;
l’identité et l’état mort ne sont ni remplacés ni réinitialisés. Le système de
laisse n’autorise pas une nouvelle adoption sous la même identité.

Le snapshot de terrain du chien passe à **V3**. Son champ facultatif `leashV1`
contient la version propre de chaîne, l’identifiant du chien, l’état d’attache,
la longueur, les ancrages, les 25 nœuds avec leurs positions précédentes, le
reliquat temporel, la tension et l’indicateur d’obstacle.

| Sauvegarde de terrain | Reprise |
| --- | --- |
| V1 historique | Les quatre commandes historiques restent lisibles ; aucune laisse n’est ajoutée. |
| V2 avec aptitude | L’aptitude et les valeurs existantes sont conservées ; le chien reste libre en l’absence de laisse. |
| V3 sans `leashV1` | État libre valide. |
| V3 avec chaîne valide | Même chien, même attache, mêmes nœuds et même reliquat de pas. |
| Chaîne malformée, identité étrangère ou version future | Reprise refusée par le validateur ; aucun assemblage partiel de chaîne. |

Les snapshots et reprises copient les ancrages et les nœuds en profondeur.
Modifier une partie reprise ne modifie pas le checkpoint conservé. Le format
du registre de chiens de campagne n’est pas transformé en stockage physique :
la chaîne appartient à la chasse en cours. Son choix n’est pas une préférence
automatiquement réappliquée à toutes les missions suivantes.

Le mode pause bloque l’avancement de la simulation et annule une commande
d’attache ou de libération restée dans la file d’entrées. Un delta nul, négatif
ou non fini ne produit ni mouvement, morsure, marque, cooldown écoulé ou crédit
d’ordre. Une reprise ne simule pas le temps passé hors de la partie.

## Rendu des maillons

`drawHoundLeashV1` reçoit le même `HuntSupportAssetBankV1` que les autres éléments
du lot. Il utilise les images transparentes `chain-link`, `chain-clasp` et
`hound-collar` par `drawHuntSupportSpriteV1`. Son cinquième argument transmet le
décalage de collier déjà choisi pour la physique. Sans cet argument, le rendu
historique conserve `(0, -34)`.

Chaque maillon est posé au milieu de son segment, tourné selon ses deux nœuds,
avec une largeur de segment augmentée de 1,4 pixel pour le raccord. Les maillons
alternés réduisent leur échelle verticale à 0,48 et leur opacité à 0,92 ; ce
sont des transformations du bitmap, pas des frames dessinées supplémentaires.
Le collier fait 31 pixels de large et le fermoir 13 pixels.

Un asset absent est signalé dans `missingIds`. Le renderer de chaîne ne le
remplace pas par une ligne, une ellipse ou une silhouette procédurale. La
production et la vérification visuelle de chaque PNG restent décrites dans le
[registre de provenance du lot](hunt-support-art-provenance-v1.json). Les tests
du solveur ne certifient pas à eux seuls la transparence, l’esthétique ou la
fidélité des images.

## Vérification exécutée

Le 8 décembre 2026, sur le raccord natif présent dans cette branche :

```sh
node --experimental-strip-types --test \
  tests/hunt-support-native-v1.test.mjs \
  tests/hound-leash-v1.test.mjs \
  tests/hunting-hounds-v147.test.mjs
```

**47 tests réussis, aucun échec ni test ignoré** : 14 tests natifs, 17 tests de
laisse et 16 tests historiques des chiens. Les tests natifs exécutent le vrai
`HuntCanvas` compilé dans leur harnais, notamment `stepGame`, le rig, le système
de collisions, les commandes et les checkpoints.

Les cas de laisse couvrent l’attache de proximité, les refus à distance ou
derrière un mur, le lâcher, une attaque retenue puis autorisée après libération,
la retenue du chasseur, les obstacles minces et les coins, le mou, l’équivalence
des sous-pas à 60 et 120 Hz, la pause, les snapshots, les anciennes versions,
les blessures et la mort. La correction d’une main de personnage au sol est
testée séparément.

Le cas natif de marche dure 360 images dans chaque direction. Le cas opposant
marche du joueur et pistage dure 300 images dans chaque direction, avec plus de
60 images effectivement tendues. À chaque image, l’erreur entre main du rig et
ancrage de chaîne doit rester sous 0,1 pixel et la distance main–collier ne doit
pas dépasser la longueur de plus de 2 pixels. Ces tolérances de test n’ont pas
été augmentées pour corriger le changement de pose. La proie vivante du second
cas est immobilisée par son état natif de contention, afin que ses anciennes
bornes de patrouille ne changent pas la configuration du test.

Le test des deux identités de film contrôle leur ancrage de cou dans les deux
orientations. Il retourne d’abord le chien sans changer la main ni le temps,
puis exécute 180 images de marche opposée au pistage, avec plus de 60 images
tendues par cas. Deux retournements supplémentaires en bout de chaîne vérifient
que les pieds du chien, ses PV, ses crédits d’ordre et le reliquat de physique
restent inchangés pendant la réconciliation. Le collier rendu et le collier
physique restent sur le même côté du corps.

Ces résultats valident le comportement simulé couvert par les suites. Ils ne
remplacent pas une revue des pixels du navigateur, un essai de toutes les cartes
ou une mesure de performances du jeu complet.

## Limites présentes

La laisse n’ajoute pas de traction calculée par masse, de réaction élastique,
de chute du joueur sous une force réelle, de rupture de métal, de coupe de
chaîne, d’étranglement ou de dégâts de fouet. Elle ne transforme pas le chien
en grappin. Son rôle est de retenir les mouvements de manière visible et
cohérente avec les obstacles fournis.

Le déplacement du chien reste celui de V147, projeté au sol de la mission dans
le raccord natif. La contrainte suit son collier ; elle ne remplace pas ce
contrôleur par une collision anatomique complète du torse, des pattes et de la
tête. Les règles de déplacement libre historiques restent inchangées lorsque
la poignée est libérée. Les labyrinthes, portes mobiles et changements de
géométrie peuvent provoquer une attente ou une libération de sécurité, plutôt
qu’un itinéraire automatique garanti.

Le module ne prétend donc pas reproduire à l’échelle réelle toutes les poses
d’une créature de film. Il fournit une chaîne segmentée, des ancrages réels,
des commandes jouables, un comportement borné et une reprise vérifiable, avec
des valeurs de gameplay explicitement documentées.
