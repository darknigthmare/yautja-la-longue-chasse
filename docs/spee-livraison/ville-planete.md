# SPEE 11 · Ville en vol libre

Le bâti et les voies apparaissent dans **Terre entière** au cours de la descente. Le pilote voit les mêmes murs depuis la coque et à pied. La collision utilise les contours géographiques dès que la source est active, même si les façades sont encore en cours de construction.

## Essayer depuis le plan de vol

1. Appuyer sur **P**, puis viser Monaco (43,735143° N, 7,422074° E), West Village à New York (40,737308° N, 74,005463° O) ou Vaduz (47,140129° N, 9,520317° E). Lancer le guidage puis utiliser **J** pour observer les rues à midi local.
2. Appuyer sur **N** pour descendre et de nouveau sur **N** vers 150 m pour observer les façades. Survoler un toit à basse altitude. Le vaisseau remonte pour maintenir sa garde. Si un bâtiment empiète sur le disque de la coque, le masque indique **Bâtiment sous la coque** et refuse la pose.
3. Choisir **Chercher une aire** sur la carte, ou **Trouver une rive** depuis l’eau. La pente, la sortie à pied et la place pour la coque restent à vérifier à l’arrivée. **E** engage la pose classique. **O** lance la [reconnaissance avec extraction](vol-planete.md).
4. Une fois au sol, suivre la chaussée et tenter de traverser une façade. Les murs arrêtent la marche. Une cour ouverte avec un dégagement suffisant reste praticable. Comparer les vitrages en lumière naturelle et en vision thermique avec **T** lorsque le masque est alimenté.

## Ce qui fonctionne hors ligne

Les sept repères livrés s’appuient sur cinq extraits. Les trois repères voisins de la [Riviera](riviera.md) utilisent le même relevé continu pour éviter les doubles murs aux frontières. La colonne des voies compte les lignes géographiques sources. Une ligne peut comporter de nombreux segments.

| Zone comprise dans la livraison | Emprises bâties | Voies |
|---|---:|---:|
| Cap-d’Ail, Monaco et Roquebrune-Cap-Martin | 12 335 | 2 102 |
| New York, West Village | 1 485 | 90 |
| Singapour, Marina Bay | 30 | 222 |
| Vaduz | 372 | 238 |
| Baltimore | 476 | 1 003 |
| **Ensemble** | **14 698** | **3 655** |

Le même rendu accepte les [extraits OSM importés](osm.md) et les [tuiles vectorielles](tuiles-osm.md) disponibles autour du vol. Les sept repères couvrent des secteurs de ces agglomérations. Hors source urbaine, la surface mondiale et le vol restent disponibles. La présence d’une grande ville sur la carte ne garantit donc pas que ses bâtiments soient installés.

## Du plan à l’obstacle

[planetObstacles.ts](../../app/game/spee/planetObstacles.ts) projette les coordonnées WGS84 dans le plan tangent de chaque extrait. Les distances y sont exprimées en mètres. Chaque contour ou tronçon appartient à une cellule de rendu de 224 m de côté. Toutes les cellules de collision traversées par sa boîte englobante le référencent également. Une façade peut donc arrêter le pilote même si le centre du bâtiment se trouve dans la cellule voisine.

La sonde de toiture utilise un disque horizontal de 9 m de rayon pour la coque, de 42 cm pour l’éclaireur. Elle vérifie les bords, les contours concaves et les cours intérieures et renvoie la plus haute toiture touchée. Le toit plat repose sur le point de terrain le plus élevé échantillonné aux sommets extérieurs, augmenté de la hauteur retenue par la source. Une révision du [relief HGT](dem-planete.md) invalide les hauteurs calculées. L’enregistrement qui utilise le relief permanent dispose aussi de toits recalculés pour ce relief.

Le couvert au sol évite les emprises et les chaussées. Les voies épousent le terrain à intervalles de 3 m au niveau proche et de 9 m au niveau intermédiaire. Les tronçons consécutifs d’une ligne partagent leurs bords dans les virages ordinaires. Les virages très fermés gardent des raccords courts. Le marquage, les bordures, les fenêtres, les matières et leur éclairage sont des interprétations visuelles. Les altitudes dépendent du modèle de terrain et les hauteurs manquantes sont estimées. Les bâtiments n’ont pas d’intérieurs. En vol libre, la voie suit le sol et ne crée pas de tablier physique indépendant comme dans la [mission du viaduc](viaduc-physique.md).

## Rendu et mesures

[PlanetCity.ts](../../app/game/spee/PlanetCity.ts) adapte les géométries de [façades](facades-progressives.md) à la courbure terrestre. L’éclairage des vitrages suit le Soleil local. Le niveau proche est demandé à moins de 160 m de distance oblique et conservé jusqu’à 215 m. Les enveloppes texturées avec voirie sont demandées sous 900 m et conservées jusqu’à 1 050 m. Plus loin, il reste les volumes simples.

Le moteur examine un rayon horizontal de 1 370 à 3 800 m et privilégie les 90 cellules les plus proches. À partir de 8 500 m au-dessus du sol, il libère toutes leurs géométries. Le plafond de 20 Mio porte sur les attributs et indices des maillages résidents. Il exclut textures, index de collision et allocations temporaires. Une géométrie de route accepte jusqu’à 38 000 sommets. Les textures préparées servent aux quartiers suivants jusqu’à la fermeture du vol.

## SPEE 11 · Quais et raccordement au relief mondial

Depuis le plan de vol, viser 43,73481° N, 7,42188° E. Le quai du Port Hercule longe la droite du personnage lorsqu’il regarde au cap 030°. Une vue vers l’est montre le bassin et le couronnement opposé. En prenant de l’altitude, suivre le littoral de Cap-d’Ail à Roquebrune. Les limites des trois anciens extraits ne doivent plus dessiner des murs d’eau entre les quartiers.

[Le calcul des rives](../../app/game/spee/planetBanks.ts) utilise les polygones d’eau et les trous du même extrait continu de la Riviera que les bâtiments. Il couvre aussi les extraits de New York, Singapour et Baltimore. La rive du Rhin à Vaduz reste traitée par le modèle fluvial. Le bord rectiligne qui ferme un polygone découpé par le fichier ne devient pas un quai. La distance signée utilise les rayons de courbure WGS84 au milieu du secteur et reste plafonnée à 96 m. Dans les 360 m autour du relevé, [la surface](../../app/game/spee/planetSurface.ts) retrouve progressivement les hauteurs et le masque mondial. Ce traitement portuaire s’applique aux quatre relevés côtiers fournis. Une tuile contenant uniquement la voirie et le bâti ne fournit pas de relevé des quais.

Les hauteurs basses mesurées près de la rive peuvent inclure des mâts ou de l’eau dans un même échantillon de relief. Sur les bas quais, le jeu adopte une cote estimée de 2,20 m pour les cinq premiers mètres, puis rejoint la pente du relief. Les reliefs élevés conservent leur profil. Les hauteurs des toitures, la sonde de pose et les appuis de marche suivent cette même surface. Pour relire une sauvegarde précédente, le validateur dispose du calcul SPEE 10 pendant la vérification initiale. La reprise utilise ensuite les appuis et les obstacles actuels.

| Contrôle au Port Hercule | SPEE 10 | SPEE 11 |
|---|---:|---:|
| Distance du point à pied au premier bord d’eau | 30 m | 1,236 m |
| Hauteur du sol au même point | 3,713 m | 2,200 m |
| Hauteur à l’origine du repère de Monaco | 2,396 m | 2,361 m |

La distance au premier bord a été comparée à une projection indépendante de tous les segments de la Riviera dans le plan tangent du point à pied, avec un écart inférieur à 4 mm. Cette comparaison contrôle la cohérence du calcul sur les données du jeu. Elle ne mesure pas la précision du relevé sur place. À moins de 2 m de la rive, le rappel doit chercher un appui plus éloigné du bord.

### Eau, béton et végétation

[Les anneaux de terrain](../../app/game/spee/planetGrid.ts) transmettent au [matériau](../../app/game/spee/planetSoil.ts) la hauteur du terrain et la présence du relevé portuaire, avec la même interpolation que le relief. Le béton des quais bas, les joints et la ligne de sécurité suivent la distance à la rive. Les reflets restent au niveau de l’eau. Les touffes et les galets évitent cette bande minérale. Les triangles de chaussée qui touchent un sommet immergé dans le port sont omis pour éviter de dessiner du bitume sur le bassin.

Sous 105 m de garde au sol, [PlanetTerrain](../../app/game/spee/PlanetTerrain.ts) construit un maillage local de parois verticales, couronnements et défenses avec réflecteurs. Un second maillage utilise le matériau de l’océan pour combler les triangles coupés côté bassin dans un rayon de 62 m. La fenêtre se déplace par pas de 24 m. La montée et la sortie du secteur libèrent les deux géométries. Les défenses sont décoratives. Au loin, les anneaux simplifient les petits angles de la rive et peuvent encore gommer les jetées étroites. Les ponts n’ont pas de tablier physique indépendant en vol libre.

### Arrivée et changement de secteur

Le vol prépare les index à une distance supplémentaire allant jusqu’à 2 200 m selon sa vitesse. À la révision du relief, les obstacles utilisent immédiatement les nouvelles hauteurs. Les maillages déjà présents restent affichés pendant la préparation de leur remplacement cellule par cellule. Un écart visuel temporaire peut donc apparaître lors d’un changement important de relief. Un secteur retiré libère ses ressources et le travail en cours est annulé.

Le [chargement vectoriel](tuiles-osm.md) privilégie la tuile sous le vaisseau, puis les colonnes d’arrivée. La file conserve au plus neuf tuiles. Le passage de l’antiméridien à 480 m/s et la redirection du guidage vers Monaco ont été vérifiés avec des fichiers locaux en mémoire.

Les contrôles visuels sous Chromium en WebGL 2 logiciel, en 928 × 536, couvrent le quai à pied sous deux angles, le port à 130 m et Baltimore à 86 m. Après stabilisation, la vue à pied contenait 4 076 emprises bâties dans 90 cellules, pour 6 922 122 octets d’attributs et indices urbains hors couronnement et eau. Aucune erreur WebGL n’a été observée sur ces quatre rendus. Les [tests des quais](../../tests/spee-planet-quays.test.mjs) contrôlent les distances, le retour au relief mondial, la lecture historique, les ressources graphiques et la priorité des tuiles.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-planet-{surface,terrain,city,quays,rivers,vector,operation,flight,recall,survey}.test.mjs
```

## SPEE 10 · Arrivée progressive

L’index des contours, les deux textures de façade, les toits, les murs, la correction de courbure et les bandes de chaussée se construisent par étapes. Le moteur vérifie une cible de **4 ms** entre ces étapes et s’arrête après **64 étapes** ou **trois nouvelles cellules** dans une même mise à jour. Ces plafonds continuent de fonctionner lorsque l’horloge du navigateur manque de précision. La triangulation d’un grand contour, la finalisation d’un tampon ou les premières lectures du relief peuvent dépasser à elles seules la cible de durée.

Le moteur conserve une seule cellule inachevée. Pendant un changement de niveau de détail, la version précédente reste visible jusqu’au remplacement complet. Un saut, une nouvelle tuile ou une révision du relief annule le travail devenu inutile. Les bâtiments proches utilisent d’abord leurs couleurs propres si les vitrages sont encore en préparation. Quand les deux textures sont prêtes, un matériau partagé active les fenêtres et les lumières. Les pixels de jour et de nuit sont comparés aux deux textures produites par le moteur des missions dans un test automatisé.

À l’arrivée directe sur un site, la première sonde de coque peut précéder le premier maillage. Sur un extrait de moins d’un quart de degré de largeur et de hauteur, sous 84° de latitude absolue, une sonde de 32 m de rayon ou moins sélectionne les contours candidats dans une fenêtre de 256 m de part et d’autre du centre. Le moteur conserve ces candidats pendant les 96 premiers mètres de déplacement. Il teste les mêmes polygones projetés et les mêmes cours que dans l’index achevé. Les sondes plus larges, les grands extraits et les hautes latitudes attendent la fin de l’index des murs. Les routes restent indépendantes de la sonde de toiture.

### Couvert mondial au sol

[planetCover.ts](../../app/game/spee/planetCover.ts) introduit des plantes basses à huit feuilles avec nervure centrale. Elles sont plus fréquentes en forêt et en zone humide. La même rafale traverse les touffes et les rosettes malgré leurs orientations différentes. Les feuilles partagent le matériau du gazon et utilisent au plus 640 instances dans le disque de 24 m. La recherche d’extraits urbains se fait une fois pour toute cette zone, puis chaque pied est vérifié contre les routes et les murs. Le couvert évite aussi l’eau et le bord immédiat des rives. Les plantes sont décoratives et leur disposition est simulée.

### Comparaison des chargements à froid

Dans Chromium, trois pages neuves par position exécutent chacune 200 mises à jour successives de la ville à caméra fixe, à 145 m au-dessus du sol. Le point de terrain initial est calculé avant le chronométrage. La tuile de Berlin est déjà décodée. Le tableau donne les médianes de ces trois passages. Le 95ᵉ percentile est calculé sur les 200 mises à jour de chaque passage. Le premier maillage est la première cellule contenant un bâtiment. La stabilisation correspond à une file vide.

| Lieu et version | Première mise à jour | 95ᵉ percentile | Maximum du passage | Premier maillage | File vide |
|---|---:|---:|---:|---:|---:|
| Monaco, SPEE 9 | 176,5 ms | 9,6 ms | 420,6 ms | 1 | 53 |
| Monaco, SPEE 10 | 5,5 ms | 5,9 ms | 384,6 ms | 32 | 115 |
| Berlin, SPEE 9 | 185,1 ms | 5,0 ms | 185,1 ms | 1 | 27 |
| Berlin, SPEE 10 | 5,3 ms | 5,1 ms | 13,3 ms | 9 | 53 |

Les totaux après stabilisation sont identiques dans les deux versions. Monaco compte 4 066 emprises et 6 863 segments dans 90 cellules pour 6 317 421 octets. Berlin compte 929 emprises et 1 525 segments dans 61 cellules pour 2 727 528 octets. Les mesures portent sur le calcul JavaScript de la ville. La cadence en vol dépend aussi du dessin, de la simulation et des autres tâches du navigateur.

La première mise à jour raccourcit au prix d’une apparition plus progressive. Lors d’un départ direct à Monaco, la première lecture du terrain mondial hors de la zone littorale spéciale peut encore provoquer un à-coup. Le plus long des trois passages SPEE 10 a présenté une mise à jour de 418,4 ms. Dans un essai complémentaire avec le relief mondial sollicité au préalable et une sonde physique avant le rendu, la plus longue mise à jour des trois passages monégasques a pris 67,7 ms. La toute première sonde de 9 m, chronométrée séparément dans ce dernier protocole, a pris en médiane 29 ms à Monaco et 5,2 ms à Berlin. Une arrivée directe dans une ville dense reste plus exigeante qu’une descente laissant le moteur préparer les volumes à distance.

Une vérification complémentaire dans Chromium avec WebGL 2 logiciel, en 928 × 536, a affiché Berlin, Monaco, une rue à pied et un sol forestier près de 48° N, 2° E. Le dernier point présente 305 rosettes et toutes les cellules urbaines précédentes sont libérées. Aucune erreur WebGL n’a été relevée sur ces quatre rendus.

### Mesures historiques de SPEE 9

Mesures de développement dans Chromium avec WebGL 2 logiciel, en 928 × 536. Pour chaque position, 100 mises à jour successives de la ville à caméra fixe précèdent un rendu de la scène complète. Le 95ᵉ percentile porte sur ces mises à jour, hors dessin et décodage de la source. Les vues partagent les matériaux chargés précédemment, sauf Berlin qui démarre dans un nouveau navigateur. Ces mesures n’indiquent pas la cadence du jeu en mouvement.

| Vue | Cellules résidentes | Emprises visibles dans les cellules | Première mise à jour | 95ᵉ percentile |
|---|---:|---:|---:|---:|
| Monaco, 145 m | 90 | 4 066 | 237 ms | 12,4 ms |
| Monaco, à pied | 90 | 4 066 | 26,2 ms | 0,2 ms |
| New York, 63 m | 20 | 1 485 | 33,6 ms | 7,9 ms |
| Vaduz, 86 m | 48 | 372 | 9,9 ms | 2,5 ms |
| Singapour | 19 | 30 | 5,4 ms | 2,6 ms |
| Berlin, tuile locale | 61 | 929 | 379,9 ms | 14,2 ms |

Les vues de nuit à New York et thermiques à Vaduz ont également été rendues sans erreur WebGL. Ces mesures historiques utilisent un protocole différent de la comparaison directe ci-dessus.

Les [tests de ville](../../tests/spee-planet-city.test.mjs) vérifient les sept repères, la projection métrique, les cours, les rayons de contact, les changements de source, les niveaux de détail, la préparation des textures, le couvert végétal, l’arrivée pendant la construction de l’index et la libération des maillages.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-{planet-city,planet-vector,planet-terrain,planet-flight,osm-city,osm-view}.test.mjs
```

Données © OpenStreetMap contributors, [ODbL 1.0 et conditions d’attribution](https://www.openstreetmap.org/copyright).
