# SPEE 6 · Façades de la Riviera

Depuis la côte, les immeubles gardent leur silhouette, y compris les puits de lumière et les cours. À l’approche du quartier, les fenêtres et les textures de façade apparaissent, puis les encadrements en relief. Les missions **Trois escales** et **Sous le viaduc** partagent le même [extrait OSM](riviera.md). Les rues, les murs qui arrêtent le joueur et les mesures de dégagement du treuil restent disponibles pendant le chargement du détail.

## Changer de distance

Le [moteur de rendu](../../app/game/spee/cityArchitecture.ts) répartit les bâtiments selon le premier sommet de leur emprise sur une grille de 384 m. Une construction reste entière, y compris si elle déborde de sa cellule. Le calcul de distance utilise les limites du volume bâti. Chaque cellule garde en mémoire un maillage simplifié, sans coordonnées de texture, avec des sommets partagés.

- À moins de 1 050 m, le moteur prépare les façades en commençant par les cellules les plus proches. Il en construit jusqu’à deux par image. Pendant ce temps, le volume simplifié reste en place.
- À moins de 820 m, le détail disponible remplace le volume simplifié. En s’éloignant, il reste visible jusqu’à 920 m. Cette différence évite un changement de matériau à chaque pas sur le seuil.
- Au-delà de 1 500 m, le moteur libère les façades détaillées de la cellule. Si leurs tableaux dépassent 8 Mio au total, il libère aussi les cellules les moins récemment utilisées à partir de 1 050 m. Cette cible peut être dépassée si tous les maillages sont proches.
- Sous 210 m de hauteur, un maillage distinct ajoute du relief à proximité du joueur. Les encadrements les plus proches sont prioritaires. Le centre de cette zone se déplace par multiples de 96 m.

## Mesurer un aller-retour

Dans Échap → Affichage et performances, le compteur permet de suivre le chargement. Le [test reproductible](../../tests/spee-riviera-view.test.mjs) place la caméra trois mètres au-dessus de chaque repère, attend la fin de la file, monte à 5 100 m puis revient à Monaco. Il déplace directement la caméra pour isoler le coût des maillages.

| Arrêt | Cellules détaillées sur 131 | Tableaux de façades en octets | Détails de proximité en octets | Cellules détaillées libérées depuis le départ |
|---|---:|---:|---:|---:|
| Port Hercule | 28 | 4 020 009 | 273 360 | 0 |
| Cap-d’Ail | 20 | 2 466 006 | 73 032 | 20 |
| Roquebrune | 15 | 1 940 874 | 704 004 | 40 |
| Retour au port | 28 | 4 020 009 | 273 360 | 55 |

Les tableaux de base occupent 6 587 754 octets pour les 131 cellules. Les compteurs additionnent les sommets, attributs et indices des maillages. Les textures, les objets JavaScript, les copies sur la carte graphique et la géométrie des autres éléments sont hors du calcul. Les données cartographiques de la région résident encore en mémoire. La continuité entre plusieurs extraits autonomes et le coût complet en mémoire restent à mesurer.

```sh
node --test tests/spee-riviera-view.test.mjs
```

## Suivre les 16,87 km du parcours côtier aller-retour

Le [second essai](../../scripts/qa-spee-facades.mjs) suit le tracé pédestre de Cap-d’Ail à Roquebrune et revient par Monaco. La caméra avance de 5 m au maximum par actualisation, à 1,70 m au-dessus du terrain. Le test effectue 3 612 actualisations, dont huit sur place pour préparer le départ. Une fois la première file terminée, toutes les cellules à moins de 820 m disposent de leur maillage détaillé à chaque point échantillonné.

Le maximum observé est de **39 cellules détaillées sur 131**. Le pic des tableaux de façades est de 5 336 571 octets. L’ensemble des tableaux mesurés, volumes de base et reliefs de proximité compris, atteint au maximum 13 261 716 octets, soit 12,65 Mio. Le moteur construit 155 maillages détaillés. Il en affecte 143 aux bâtiments et prépare les autres par anticipation. Les 143 maillages utilisés ont tous émis leur événement de libération à la fin de l’essai. Ce test contrôle les ressources Three.js sans lancer de rendu WebGL.

```sh
node --experimental-strip-types scripts/qa-spee-facades.mjs
```
