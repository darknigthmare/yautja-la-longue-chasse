# Réserves — habitat des vingt-huit secteurs

Cette tranche étend les interactions de couvert et de canopée aux douze
secteurs isométriques et aux huit passages latéraux des quatre mondes.
Les huit arènes en profondeur conservent leur catalogue. Elle suit le lot
[secours et commandes](reserve-hunt-rescue-controls-v3.md) publié dans la
[PR 295](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/295).

## Contrat de départ et sauvegardes

Le bureau de préparation engage explicitement `terrainRules: 'habitat-v4'`.
Cette commande fige `hybrid.habitat.version = 3` et `canopy.version = 1`, avec
les options de secours et de récupération médicale déjà proposées par la
console. Le domaine conserve ces deux dernières options indépendantes : leur
absence dans une commande ne les ajoute pas implicitement.

| Commande de départ | Habitat enregistré | Catalogue et comportement |
| --- | --- | --- |
| Sans terrain versionné | Aucun | Contrat historique correspondant |
| `habitat-v1` | 1 | Huit arènes ; règles historiques de couvert et d’arbre |
| `habitat-v2` | 1, avec canopée 1 | Même catalogue ; plongées et déplacements des rivaux |
| `habitat-v3` | 2, avec canopée 1 | Même catalogue ; exposition lors des mouvements lents |
| `habitat-v4` | 3, avec canopée 1 | Vingt-huit secteurs ; géométrie des appuis et projections étendues |

Reprendre une ancienne sortie garde sa version, ses arbres, ses trajectoires
et ses reçus. Une sauvegarde ancienne n’acquiert pas les vingt habitats en
ouvrant l’interface. Le writer rejoue la dernière commande avant de valider
une succession ; modifier seulement le numéro de version est refusé.

## Territoires ajoutés

Les scènes, noms et tracés sont ceux du projet. Les points de couvert et les
arbres de cette extension sont des choix de level design du jeu, sans
revendication de cartographie canonique d’un film.

| Monde | Trois secteurs isométriques | Deux passages latéraux | Habitat |
| --- | --- | --- | --- |
| Vharuun | Aiguade de dépose ; Confluence des pierres ; Bassin de la balise | Galerie des racines ; Traverse des figuiers | Fougères, fourrés, roseaux, arbres et feuillage élevé |
| Avar’Kesh | Perchoir de retour ; Couronnes jointes ; Nid du grand arbre | Ramure fendue ; Ponts de lianes | Fougères, fourrés, roseaux et liaisons de canopée |
| Khar-Duun | Fosse des nacelles ; Carrefour du monolithe ; Cirque de l’antenne | Corniche du vent ; Galerie des scories | Éboulis et creux rocheux au sol ou sur les paliers |
| Iskhel | Delta des balises ; Lac de verre noir ; Col du dernier feu | Faille du givre ; Conduit des mineurs | Débris gelés et abris minéraux au niveau de leurs appuis |

Chaque nouveau secteur forestier comporte quatre arbres et deux liaisons
entre branches, en plus de ses couverts au sol. Les secteurs minéraux
emploient trois zones de couvert chacun. Aucune forêt n’est ajoutée aux
mondes désertique et glaciaire. Les accès entre secteurs restent ceux des
mondes hybrides existants.

## Appuis, branches et commandes

La nouvelle géométrie distingue une position libre d’obstacle et une
position réellement soutenue. Une crevasse latérale n’est pas un sol. Un
palier possède sa propre altitude ; descendre d’une branche peut se terminer
sur ce palier au lieu de ramener artificiellement le chasseur à zéro.

En isométrique, l’axe physique des nouvelles branches suit `(1, -1) / √2`.
Ses deux extrémités se projettent horizontalement. Le moteur, le bord visible
et la marche du personnage utilisent ce même segment. Droite déplace donc
le chasseur vers la droite de l’écran, même si les deux coordonnées du monde
changent. Les indications de bond utilisent également les directions écran.

L’ascension part de la hauteur réellement occupée, y compris depuis un
palier. La trajectoire vérifie les volumes d’obstacles. Un bond suit sa
liaison et une descente recherche l’appui le plus haut sous la destination.
Une trajectoire descendante ne traverse pas un palier intermédiaire pour
atteindre un sol situé plus bas. Si une descente n’est pas disponible depuis
le bord d’une branche, le relevé demande de rejoindre le tronc.

Le dernier point de retour après une chute doit lui aussi être un sol réel,
avec la marge du corps et la ligne latérale correcte. Un import qui place ce
point dans le vide est refusé. Les frames normales au bord d’une plateforme
restent acceptées selon le critère de support du moteur de marche.

Les passages latéraux gardent une seule ligne de déplacement. Les couverts
et leur art se placent à leur altitude réelle. Les libellés « Palier » et
« Appui stable » distinguent ces surfaces de la canopée. Les mentions de
plans avant, milieu et arrière restent propres aux arènes en profondeur.

## Couvert, rivaux et plongées

Les nouvelles zones emploient les mêmes règles de dissimulation pour les
acteurs. L’immobilité dans le couvert réduit la détection optique ; le
mouvement expose momentanément le corps. Le couvert ne supprime ni bruit,
ni traces, ni proximité, ni hauteur favorable à un observateur. Les règles
de la version 2 sur les petits déplacements sont conservées en version 3.

Les rivaux Yautja utilisent le catalogue de leur sortie et les mêmes
trajectoires d’arbre. Leurs changements de branche restent guidés par les
perceptions ou la dernière position connue. Un nom de branche cachée ne
devient pas une source de connaissance de la position actuelle du chasseur.

Une plongée depuis les nouveaux arbres exige un point de réception soutenu,
au moins trente-deux unités sous le départ. La hauteur du palier cible est
conservée pendant le vol, dans le marqueur, à l’impact et dans le reçu.
Le point est fixé à l’engagement ; une proie qui s’écarte peut faire manquer
l’attaque. Une fuite latérale proposée à la proie doit elle-même rester sur
un trajet soutenu.

Les anciennes sorties gardent leurs conditions de plongée et leurs calculs
d’origine. Les vérifications supplémentaires de volume et de plateforme
sont réservées à l’habitat version 3.

## Cadrage et interface

Pendant une ascension, un bond ou une descente, la caméra version 3 prend en
compte le personnage entier et les extrémités du mouvement engagé. L’espace
réel du panneau de contact, du relevé tactique et de l’aide contextuelle est
mesuré pour placer le terrain. Le marqueur de réception suit la projection
du plan : empreinte isométrique ou segment latéral à la bonne altitude.

Lorsqu’un tronc et un accès partagent une zone d’interaction, un portail déjà
utilisable au sol garde la priorité dans les nouvelles sorties. Le bouton
et le message affichent alors « Entrer ». Cette règle évite une alternance
montée/descente qui empêchait de traverser le sous-bois d’Avar’Kesh. Les
interactions de capture, de secours et de retour gardent leur priorité.

Le préchargement emploie la version enregistrée de la sortie. Les éléments
décoratifs restent les ressources natives du projet, sans génération ni
retouche d’images. Le contrôle d’entrée d’un portail respecte désormais le
sol et la hauteur exigés par l’action réelle.

## Vérification et limites

Les [preuves de cette tranche](reserve-hunt-habitat-v4-evidence/README.md)
séparent les suites de simulation, les transactions de campagne, les
contrôles de rendu et les recettes navigateur.

La nouvelle recette navigateur parcourt huit secteurs représentatifs :
un secteur isométrique et un passage latéral par monde. Elle commence par
des achats, des configurations, des départs et des déplacements joués par
le writer. Aucun acteur n’est déplacé par injection pendant la partie.
Les scènes forestières vérifient l’ascension, un rechargement en cours de
montée, la marche, le bond, l’alignement des pieds et la descente. Les scènes
minérales vérifient l’entrée dans le couvert et l’exposition au mouvement.

Les captures sont brutes et les empreintes des sources, du writer, du parser,
des dépendances verrouillées et des ressources servies sont consignées.
Ces recettes isolent les vrais composants Réserve ; elles ne qualifient
pas le GameClient complet, une manette physique ou les performances d’une
machine cible. Les anciennes preuves conservent leurs propres références.

L’admission en stase depuis d’autres modes reste documentée séparément dans
l’[audit des captures](reserve-hunt-intake-audit-20261209.md). Cette extension
n’ajoute aucun transfert automatique d’un compteur de captifs, d’un trophée
ou d’une personne secourue.
