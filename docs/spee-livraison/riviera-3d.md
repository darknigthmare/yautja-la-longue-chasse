# SPEE · Rendu continu de la Riviera

Cette fiche décrit la version 5. La version 6 conserve le tracé et ajoute le [chargement progressif des façades](facades-progressives.md).

La mission `riviera` relie Monaco, Cap-d’Ail et Roquebrune-Cap-Martin dans le même repère métrique. Les trois balises restent implantées aux points d’observation du modèle de terrain. Le repère actif est ambre, les escales vérifiées turquoise et les escales à venir bleu pâle. Les trois balises passent au turquoise après le dernier relevé.

Les 12 335 fragments de bâtiments et les 2 102 tronçons de voirie viennent de l’[extrait régional](riviera.md), © les contributeurs d’OpenStreetMap, sous ODbL 1.0. Les hauteurs dépendent des attributs disponibles et des estimations décrites dans le dossier. Les façades, corniches, éclairages, marques de traversée, bateaux et équipements nautiques sont des créations décoratives du jeu. Les coques sont implantées après vérification de leur emprise sur l’eau. Les autres cartes conservent leurs données et leur maillage urbain unique.

## Niveau de détail et mémoire

- Les bâtiments sont regroupés par cellules de 384 m. Une emprise et ses cours intérieures appartiennent à une seule cellule. La boîte englobante réelle sert au calcul de distance. La caméra retrouve les mêmes géométries après un aller-retour.
- Les sommets et les coordonnées de texture des façades restent en flottants. Les normales, couleurs et indices de style sont stockés sur un octet par composante. À partir de 850 m de la cellule, les murs et les toits gardent leur silhouette et passent à un matériau simplifié. Les cellules derrière la brume sont masquées.
- Les corniches et luminaires proches sont reconstruits par pas de 96 m, avec priorité aux bâtiments les plus proches. Le maillage précédent est libéré à chaque changement. Les reliefs décoratifs sont masqués à partir de 210 m au-dessus du sol.
- La carte générale des rues mesure 3 072 pixels de côté, ou 2 048 sur appareil à pointeur grossier. Une fenêtre de 256 m de côté ajoute le détail proche sur 1 280 ou 768 pixels. Ce second canevas est réutilisé après chaque recentrage. Le raccord entre les couches est progressif. Les deux textures sont libérées à la fermeture.
- Le sol central conserve les diagonales du modèle physique et son pas de 16 m. Une fenêtre de rendu recentrée par pas de 256 m sélectionne les triangles proches, puis rejoint des anneaux plus espacés en périphérie. Au-dessus de 720 m, le pas visuel devient 32 m dans le carré central. Les collisions restent à la résolution de la simulation.

## Contrôles

Le banc isolé de terrain sous Chromium avec SwiftShader a enchaîné les trois escales, des survols et le retour à Monaco. Les nombres de triangles et d’appels proviennent de Three.js pour les vues à 900 × 510 pixels, sans l’interface et le véhicule. Ce sont des mesures de charge de la scène, indépendantes d’une fréquence d’affichage cible.

| Vue | Appels de rendu | Triangles |
| --- | ---: | ---: |
| Monaco, à pied vers la balise | 38 | 276 042 |
| Cap-d’Ail, à pied vers la balise | 9 | 210 293 |
| Roquebrune, à pied vers la balise | 25 | 218 827 |
| Monaco à 210 m | 62 | 858 809 |
| Survol à 5 200 m | 97 | 500 335 |
| Retour à Monaco, même cadrage | 38 | 276 042 |

Une vue nocturne à Cap-d’Ail en format 400 × 720 complète le contrôle. Le nombre de textures actives reste à sept pendant les huit vues. Après fermeture et rendu d’une scène vide, le compteur de Three.js indique zéro géométrie et zéro texture. Les performances sur téléphone physique restent à mesurer. La couverture OSM s’arrête aux limites du fichier régional. La transition de couleur du sol vers le relief environnant est visuelle.

Les tests vérifient la conservation des sommets de toit, les hauteurs du sol par lancer de rayons, les balises, la fenêtre de voirie, le retour après survol et la libération des ressources.

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/spee-{riviera-view,osm-city,osm-view,terrain}.test.mjs
```
