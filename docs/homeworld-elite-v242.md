# Monde natal — Extensions extérieures élites V242

## Objectif et raccord

Les dix régions de la Traversée disposent chacune d'un territoire extérieur de
grande chasse. Le passage est implanté près du sixième quartier régional V231,
dans la même région, et rejoint un espace chargé séparément. Ces territoires
prolongent les noms, palettes, matériaux et clans du projet. Ce sont des créations
originales de ce jeu, sans revendication de reproduction d'un lieu de film.

Le catalogue historique conserve ses 21 entrées et 31 intérieurs. Une sortie
explicitement versionnée `huntsVersion:242` voit 31 entrées et 41 espaces locaux,
dont les dix nouvelles cartes extérieures. Les anciennes commandes enregistrées
ne reçoivent ni nouvel accès, ni nouveau combat. Le point, l'orientation et
l'altitude de retour restent ceux où le joueur a effectivement franchi le seuil.

L'accès exige trois éléments de progression vérifiés au départ de la sortie :
le rang Élite ou Elder, le rapport d'expédition de cette région et le contrat de
son gardien souterrain déjà rapporté au clan. Une simple visite de grotte ou une
prise encore transportée ne suffit pas. Le message du passage indique la condition
manquante. Les conditions sont propres à chaque région : débloquer la Couronne
Froide n'ouvre pas le Désert de Verre.

## Une extension plus grande que sa région d'origine

Le calcul part du monde V231 de 96 000 × 72 000 unités de simulation. Chaque
région est la cellule de Voronoï de sa porte, bornée par le rectangle du monde ;
le disque de la capitale est retiré. Le découpage utilise les demi-plans exacts
de proximité et l'aire d'intersection cercle/polygone. La somme des dix surfaces
retrouve celle du rectangle moins le disque de la capitale, à la précision des
nombres à virgule flottante. Les mesures ne sont pas exprimées en mètres.

L'extension est dimensionnée à partir de cette aire, avec un rapport largeur sur
hauteur proche de 1,35 et des bords multiples de 1 024. La borne praticable retire
les marges, tous les dangers rectangulaires, le passage réservé aux montures et
trois obstacles de taille maximale par cellule, même là où aucun obstacle n'est
généré. Le rayon du chasseur de 12 unités est inclus dans ces exclusions. La borne
est ainsi volontairement inférieure au terrain réellement accessible à pied.

| Région | Territoire élite | Dimensions, en unités | Aire de la région V231, arrondie | Borne praticable de l'extension, arrondie vers le bas | Rapport minimum |
| --- | --- | ---: | ---: | ---: | ---: |
| Marches de Cendre | Marches des Coulées Immémoriales | 37 888 × 27 648 | 538 503 679 | 937 493 806 | 1,741 |
| Désert de Verre | Mer de Verre des Anciens | 40 960 × 30 720 | 631 193 499 | 1 127 394 219 | 1,786 |
| Jungle des Piliers | Canopée des Piliers Primordiaux | 37 888 × 28 672 | 550 855 553 | 972 442 582 | 1,765 |
| Marais Luminescents | Grandes Tourbières Luminescentes | 37 888 × 27 648 | 540 620 885 | 937 493 806 | 1,734 |
| Chaîne des Orages | Massif des Tonnerres Anciens | 51 200 × 37 888 | 996 818 986 | 1 742 050 098 | 1,748 |
| Côte des Léviathans | Rivages des Léviathans Anciens | 40 960 × 30 720 | 647 395 987 | 1 127 394 219 | 1,741 |
| Grottes Thermiques | Plateaux du Cœur Chaud | 29 696 × 22 528 | 339 305 200 | 596 774 802 | 1,759 |
| Couronne Froide | Hautes Terres du Dernier Givre | 51 200 × 37 888 | 996 818 986 | 1 742 050 098 | 1,748 |
| Ruines de la Première Cité | Acropole des Premières Chasses | 48 128 × 35 840 | 898 994 237 | 1 548 125 557 | 1,722 |
| Réserve Interdite | Enclos Sauvages du Confinement | 45 056 × 33 792 | 765 335 467 | 1 365 607 720 | 1,784 |

Chaque extension offre donc une borne praticable supérieure à 1,7 fois la surface
totale de sa région V231. Ce rapport ne désigne ni un temps de jeu, ni une densité
de quêtes, ni une nouvelle précision graphique. Les régions utilisent une
organisation commune de six secteurs, adaptée par le biome et ses lieux.

## Six secteurs, une boucle et des raccourcis

Chaque territoire comporte six secteurs nommés, dix liaisons, huit points de
patrouille, une arène de boss, une arène de géant et une arène de world boss. Le
camp de retour se trouve près du seuil, à l'écart de la première patrouille. Un
bivouac avancé se trouve sur la boucle des chasseurs, avant la dernière portion.
Six stèles de relevé rattachent l'exploration aux lieux traversés.

Le réseau offre plusieurs choix réels :

- Les grandes pistes de 280 unités reçoivent marche, monture et véhicule.
- Le sentier de 76 unités est une corniche piétonne. Sa limite est vérifiée par
  le déplacement et signalée par des marches visibles.
- Le passage de 150 unités réservé aux montures est dessiné comme une succession
  d'appuis séparés. Une grande piste permet aux autres voyageurs de le contourner.
- Deux corridors naturels de 220 unités restent praticables sans bande de route
  dessinée au sol. Leur présence sur la carte ne change pas cette présentation.

Les grandes pistes forment une boucle entre les secteurs ; elles rejoignent le
dernier bassin sans imposer le raccourci de monture. Les raccords ont priorité sur
les restrictions de raccourcis, afin de laisser les croisements franchissables.
Le guidage prend le mode actuel et le rayon du corps en compte. Il utilise un
petit graphe de voies écrites, des raccords vérifiés par collision balayée et un
contrôle final de chaque segment. Il ne construit pas une grille de navigation à
80 unités couvrant la totalité du continent local.

## Terrain, dangers et transport

Les sols et props réutilisent les ressources régionales V231 et V232 : neige,
basalte, rivage, forêt, marais, sable vitrifié, soufre et ruines. Les quatre zones
de danger de chaque territoire correspondent à son biome : crevasses, eau
profonde, lave, spores ou fumerolles. Eau, lave et crevasses sont infranchissables
hors des passages. Les fumerolles et spores alternent phases actives et accalmies
et produisent des dégâts réels pendant leur phase active.

Les véhicules et montures peuvent franchir le seuil élite. Leur mouvement local
utilise les statistiques du catalogue de mobilité. La descente et la remontée
gardent la priorité de F, exigent l'arrêt et conservent les réserves sur le corps
du transport. Si le transport est entré, il faut le reprendre avant de quitter
la zone par le passage ordinaire. Le retour de sécurité demeure la solution de
récupération d'un transport immobilisé.

Un transport laissé dans la région de départ demeure à sa position extérieure ;
F ne le fait pas apparaître dans la nouvelle carte. Sa position et ses réserves
restent indépendantes de la marche du chasseur. Les relevés et le repos demandent
de descendre. Chacun des deux camps offre sa propre halte, une fois pendant la
sortie ; consommer le repos du camp de retour ne consomme pas celui du bivouac
avancé. Les attaques locales doivent être écartées avant les interactions
ou le passage de retour.

## Rencontres et progression de la grande chasse

Le raccord de combat crée trois gardes par point de patrouille, soit 24 gardes,
puis un boss, un géant et un world boss par région. Ces 27 adversaires ne sont pas
tous simulés comme des menaces actives au seuil : perception, poursuite et retour
au territoire sont portés par le système de chasse. Les grandes empreintes sont
vérifiées dans leurs arènes, notamment le rayon de 150 unités du world boss.

Le world boss est un grand événement régional de la campagne locale. Il n'implique
pas de serveur multijoueur ou de calendrier partagé. Il reste scellé jusqu'à la
défaite du boss et du géant du territoire pendant la sortie. Les données de
combat, contrats et récompenses sont définies dans
[`homeworldHuntsV242.ts`](../app/game/systems/homeworldHuntsV242.ts), puis raccordées
à la traversée par
[`homeworldHuntIntegrationV242.ts`](../app/game/systems/homeworldHuntIntegrationV242.ts).

Les rencontres ne remplacent pas les découvertes régionales ou les routes V237.
Les anciennes zones restent les approches et les lieux de retour au clan ; la
grande chasse ajoute une destination tardive à ces territoires.

## Rendu et allocation

Le rendu extérieur de l'extension est distinct du rendu de galerie. Il réutilise
la projection au sol du jeu et trie les props, acteurs et créatures par leur
profondeur. Les télégraphes de combat partagent la projection et les coordonnées
des collisions. Le joueur voit des pistes à ciel ouvert et les sols du biome,
avec la carte locale et les destinations du territoire.

Les détails sont déterministes par cellules de 1 024 unités ; seules les cellules
visibles sont demandées. Leur cache est limité à 384 cellules. Une demande de
plus de 400 cellules par le rendu est refusée pour empêcher une carte générale
de provoquer la construction de tout le décor. Le lot régional contient neuf
ressources existantes, en complément des ressources de combat. Aucune mesure de
FPS n'est déduite de cette limite d'allocation.

Les dix seuils extérieurs sont composés de deux pierres de passage et d'un
brasero indépendants. Leur centre est l'emplacement réel d'interaction, sans mur
invisible ajouté. Les références et le statut artistique des assets réutilisés
restent ceux de leur catalogue d'origine.

## Contrôles

Les tests de géométrie se trouvent dans
[`homeworld-elite-zones-v242.test.mjs`](../tests/homeworld-elite-zones-v242.test.mjs).
Ils vérifient la partition du monde, les surfaces, les dix seuils, les 162 routes
historiques, les restrictions de déplacement, 120 destinations parcourables dans
les deux sens, les arènes et la reproductibilité du cache.

Les tests de raccord à la simulation sont dans
[`homeworld-elite-traversal-v242.test.mjs`](../tests/homeworld-elite-traversal-v242.test.mjs).
Ils exercent les verrous, les dix passages selon trois modes, le retour exact,
les touches maintenues, les réserves du transport laissé dehors, le stationnement
local, le refus de sortie sans transport et les dégâts du terrain. Les positions
de départ sont explicitement préparées par ces tests de simulation ; ils ne
prétendent pas constituer un parcours visuel intégral de chaque territoire.

Les observations du navigateur et les contrôles de publication relèvent du
dossier de recette V242. Les surfaces, noms, ressources et paramètres ci-dessus
proviennent directement de
[`homeworldEliteZonesV242.ts`](../app/game/systems/homeworldEliteZonesV242.ts) ; leur
présentation est portée par
[`homeworldEliteRendererV242.ts`](../app/game/homeworldEliteRendererV242.ts).

Le panneau local propose les six secteurs, les trois grandes proies, les huit
territoires de patrouille et le transport effectivement garé dans l'extension.
Le clic sur la carte utilise le même cadre et la même échelle que son dessin ;
les boutons offrent les mêmes destinations au clavier. Le transport garé dans
la région de départ n'est jamais présenté comme présent sur cette carte locale.
Ces correspondances et les deux haltes indépendantes sont vérifiées dans
[`homeworld-elite-presentation-v242.test.mjs`](../tests/homeworld-elite-presentation-v242.test.mjs),
avec les limites propres au rendu serveur et aux callbacks du composant.

## Guidage extérieur au voisinage des bâtiments

La façade
[`homeworldInstanceAwareNavigationV242.ts`](../app/game/systems/homeworldInstanceAwareNavigationV242.ts)
réutilise le planificateur V239 sans modifier les contrats historiques V237 et
V239. Près d'un seuil, elle quitte le bâtiment par son approche réservée ; une
destination correspondant à une entrée est rejointe par cette même approche.
Chaque raccord et chaque segment final sont confrontés aux collisions des
bâtiments et du transport garé. Un raccord impossible reste explicitement refusé.
Le suivi vérifie aussi le segment entre la position actuelle et le prochain
repère : après un écart latéral, il demande un recalcul si ce nouveau raccourci
coupe un piédroit, même lorsque tous les segments du trajet initial étaient sûrs.

Pour une grotte ou un hall rejoint en véhicule ou en monture, le guidage propose
une dépose devant l'accès, puis un second trajet à pied contournant le corps du
transport. Il ne fait pas descendre le joueur : l'arrêt et l'appui sur F sont
toujours des actions réelles. Le trajet extérieur reste séparé de l'objectif
local après l'entrée. Les tests de cette façade se trouvent dans
[`homeworld-instance-aware-navigation-v242.test.mjs`](../tests/homeworld-instance-aware-navigation-v242.test.mjs).
