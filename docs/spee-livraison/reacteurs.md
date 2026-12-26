# SPEE 16 · Réacteurs, freinage et dérive

Le pilote peut relâcher les commandes dans le vide, pivoter et regarder défiler les particules le long de la coque. **Les jets indiquent la poussée commandée. Les particules indiquent le déplacement relatif.** Le cadran de puissance peut donc revenir à zéro pendant que la vitesse reste élevée.

## Lecture en vol

| Manœuvre | Sortie active | Effet attendu en vue de poursuite |
| --- | --- | --- |
| Avance | Poupe | Gaz vers l’arrière et particules qui s’écartent du point de fuite |
| Recul | Évents avant | Jets ambrés vers la proue et particules qui convergent |
| Translation à droite | Bâbord | Gaz vers la gauche |
| Montée | Sorties ventrales ou tuyères orientables | Souffle vers le sol et poussière aux points d’impact |
| Descente accélérée | Évents dorsaux | Gaz vers le haut quand la poussée verticale devient négative |
| Freinage libre | Combinaison des axes de la coque | Jets dans le sens de la vitesse à annuler, même en travers ou en marche arrière |
| Saut | Poussée puis contre-poussée | Inversion des jets sur la seconde moitié du saut. Le tunnel suit la trajectoire |

Les commandes transversales suivent la coque en vol libre, le repère du pont dans le couloir d’amarrage et l’horizon dans l’atmosphère terrestre. En orbite locale, le tangage du pilote incline la commande de montée. Le roulis de la coque et les mouvements de la caméra ne changent pas le repère de pilotage. En surface, la sustentation ou le freinage assisté peuvent garder des tuyères actives une fois les touches relâchées.

## Coques et rendu

Les [fiches des quatre coques](../../app/game/data/flagshipHullsV1.json) donnent les positions des moteurs principaux. Le skiff classique dispose de deux réacteurs et Wolf d’un seul, au-dessus du sas. Les nacelles du Feral orientent leur souffle entre la poussée axiale et la sustentation. Les deux anneaux ventraux de Kwei tournent indépendamment de ses deux réacteurs arrière. Les évents auxiliaires sont des ajouts visuels placés sur le blindage SPEE. Leurs coordonnées ne figurent pas dans les fiches d’origine.

Le [vaisseau-mère](vaisseau-mere.md) combine six tuyères arrière et dix sorties de manœuvre. Un seul appel de dessin supplémentaire suffit pour les jets actifs. Au repos, le jeu masque leur lot. La navette réutilise le lot instancié du [déploiement](../../app/game/spee/Deployment.ts). Le calcul de la poussière prévoit jusqu’à 14 impacts simultanés pour une coque inclinée, la capsule et la combinaison. Les dommages réduisent la lumière et le panache du moteur atteint. Les turbines suivent le temps du jeu et conservent leur angle en pause.

Le [champ de particules](../../app/game/spee/SpaceTrails.ts) emploie la vitesse du même référentiel que le compteur. Le tunnel s’atténue quand la trajectoire devient latérale. La préférence système de réduction des animations coupe ces effets optiques. Dans le vide, les jets restent visibles sous poussée et les traînées de condensation disparaissent. Sur les exoplanètes, la terre soulevée reprend la teinte du sol et la gravité locale.

Les intensités de [Propulsion.ts](../../app/game/spee/Propulsion.ts) sont normalisées pour la lecture à l’écran. Elles ne mesurent ni un débit de carburant ni une force en newtons. La vitesse optique est comprimée pour conserver une dérive lisible à différentes échelles.

## Vérification

Depuis la racine, avec un navigateur Chromium disposant de WebGL 2, adapter le chemin si nécessaire.

```sh
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --experimental-strip-types --test tests/spee-propulsion.test.mjs
```

Le [test](../../tests/spee-propulsion.test.mjs) vérifie les six sens de poussée sur chaque coque inclinée, les dégâts et le freinage. Il compare ensuite les pixels de chaque modèle à son image au repos. Les 16 comparaisons des quatre coques jouables couvrent l’avance, le recul, la descente et la translation. La scène du vaisseau-mère à 720 × 420 passe de trois appels de dessin au repos à quatre en poussée, puis revient à trois avec une image identique au repos. Ces mesures concernent la scène isolée.

Pour contrôler le raccord en jeu, quitter le hangar en vue de poursuite, accélérer, relâcher, tourner de 90° puis freiner. Les évents latéraux doivent prendre le relais des moteurs arrière. Passer en vue subjective et vérifier la baisse de vitesse au cadran. À l’approche du sol, comparer ensuite la sustentation de Kwei et le pivotement des nacelles du Feral.
