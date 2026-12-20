# SPEE 9 · Ville en vol libre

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

Le moteur examine un rayon horizontal de 1 370 à 3 800 m et privilégie les 90 cellules les plus proches. À partir de 8 500 m au-dessus du sol, il libère toutes leurs géométries. Le plafond de 20 Mio porte sur les attributs et indices des maillages résidents. Il exclut textures, index de collision et allocations temporaires. Une géométrie de route accepte jusqu’à 38 000 sommets. Le moteur construit au plus trois cellules par mise à jour. Après la première, il suspend le travail si plus de 4 ms se sont écoulées. L’indexation initiale et une seule cellule dense peuvent dépasser largement cette durée.

Mesures de développement dans Chromium avec WebGL 2 logiciel, en 928 × 536. Pour chaque position, 100 mises à jour successives de la ville à caméra fixe précèdent un rendu de la scène complète. Le 95ᵉ percentile porte sur ces mises à jour, hors dessin et décodage de la source. Les vues partagent les matériaux chargés précédemment, sauf Berlin qui démarre dans un nouveau navigateur. Ces mesures n’indiquent pas la cadence du jeu en mouvement.

| Vue | Cellules résidentes | Emprises visibles dans les cellules | Première mise à jour | 95ᵉ percentile |
|---|---:|---:|---:|---:|
| Monaco, 145 m | 90 | 4 066 | 237 ms | 12,4 ms |
| Monaco, à pied | 90 | 4 066 | 26,2 ms | 0,2 ms |
| New York, 63 m | 20 | 1 485 | 33,6 ms | 7,9 ms |
| Vaduz, 86 m | 48 | 372 | 9,9 ms | 2,5 ms |
| Singapour | 19 | 30 | 5,4 ms | 2,6 ms |
| Berlin, tuile locale | 61 | 929 | 379,9 ms | 14,2 ms |

Les vues de nuit à New York et thermiques à Vaduz ont également été rendues sans erreur WebGL. Le premier affichage à froid peut encore provoquer un à-coup. Une amélioration prioritaire est de préparer la texture des façades et les index pendant l’approche.

Les [tests de ville](../../tests/spee-planet-city.test.mjs) vérifient les sept repères, la projection métrique, les cours, les rayons de contact, les changements de source, les niveaux de détail et la libération des maillages.

```sh
node --experimental-strip-types --test --test-isolation=none tests/spee-{planet-city,planet-vector,planet-terrain,planet-flight,osm-city,osm-view}.test.mjs
```

Données © OpenStreetMap contributors, [ODbL 1.0 et conditions d’attribution](https://www.openstreetmap.org/copyright).
