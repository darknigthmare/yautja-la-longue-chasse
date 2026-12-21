# SPEE · Lire la carte de la Riviera

Dans la liste des missions terrestres, sélectionner **Riviera · Trois escales**. Le globe cadre automatiquement le même [extrait OpenStreetMap](riviera.md) que le terrain et le plan. Le cadre vert délimite les données disponibles, environ **6,4 km d’ouest en est et 5,3 km du nord au sud**. Cliquer sur un repère du globe ouvre la mission individuelle correspondante. Pour préparer la traversée des trois quartiers, garder la mission Riviera sélectionnée.

| Repère | Quartier | Rôle |
| --- | --- | --- |
| 1 | Port Hercule, Monaco | Entrée de la traversée et origine du repère métrique |
| 2 | Cap-d’Ail | Escale du sud-ouest |
| 3 | Roquebrune-Cap-Martin | Escale du nord-est |

Les **pointillés dorés** indiquent une direction à vol d’oiseau. Ils peuvent traverser l’eau ou le bâti. En marche guidée, le **trait vert continu** suit la série de points que la simulation fournit à partir de la prochaine étape. Le losange marque la direction du prochain point quand il sort du plan. Les itinéraires relèvent du jeu et d’un relevé historique.

## En vol et à pied

Le plan garde le nord en haut. La barre graduée indique les distances horizontales. En vol à plus de 300 m du but, les trois aires sont visibles et sélectionnables. À l’approche, le plan se centre sur la coque et conserve trois touches numérotées pour changer de cap. Le clavier permet la même sélection avec 1, 2 et 3 quand le plan a le focus. Les coches indiquent les relevés déjà effectués.

À pied, le triangle vert indique la position et l’orientation du joueur. La silhouette bleue représente la coque dans le même repère. Elle mesure environ 10 × 12 m à l’échelle du plan. Un halo de taille fixe signale le vaisseau quand il devient trop petit. Une flèche en bordure donne sa direction quand il sort du champ. L’anneau d’atterrissage local a un rayon de 9 m.

## Projection et vérification

Les coordonnées géographiques WGS84 des trois anciens repères alimentent la vue orbitale. La carte et les objets au sol utilisent le même plan tangent à Port Hercule, avec les axes horizontaux vers l’est et le sud. La vue d’ensemble est mise en cache. En déplacement, une seconde tuile redessine les vecteurs proches pour conserver les détails des quais et des voies sans recalculer la carte entière à chaque pas.

Les [tests de carte](../../tests/spee-riviera-map.test.mjs) exercent le cadrage, les trois missions indépendantes au toucher, la sélection des quartiers à la souris, au clavier et au toucher, le suivi des relevés, les positions métriques du joueur et de la coque et le changement de tracé à pied.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test tests/spee-riviera-map.test.mjs tests/spee-globe.test.mjs
```

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. La source et ses limites sont détaillées dans [Riviera](riviera.md).
