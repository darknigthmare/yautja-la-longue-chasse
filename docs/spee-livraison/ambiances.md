# SPEE · Ambiances de surface

## Du ciel au sol

La caméra de terrain lit la date de mission, la direction du Soleil et la météo synthétique du site. La couverture nuageuse module la lumière directe, la couleur du ciel et les ombres d’ambiance. Les vents orientent les feuilles et les précipitations. Le champ de particules suit l’observateur dans un volume de 24 m de côté. La simulation réutilise jusqu’à 2 400 petites surfaces instanciées pour la pluie, la neige ou la poussière. L’enveloppe lumineuse de l’orage est lissée. La vision thermique masque les précipitations.

La pluie s’interrompt sous le toit de l’affût. Les gouttes devant les bâtiments sont occultées par la profondeur de la scène. Les effets ne simulent ni accumulation de neige, ni ruissellement, ni abri sous chaque arbre ou jetée. Le scintillement de la mer et les flaques des sols naturels sont des effets de matière. Ils laissent les surfaces de collision à leur altitude d’origine. Les étoiles du ciel terrestre local sont décoratives. Le ciel des autres astres utilise le [catalogue et les éphémérides](surfaces-geologiques.md).

## Décor et observation

Les ombres de contact des objets fixes viennent d’une couche d’occlusion calculée lors du chargement. Les textures de terre et d’écorce, les bouquets de feuilles, l’herbe, les fleurs et les cailloux sont générés localement. Les détails herbacés proches disparaissent à distance. Le chargement des arbres par cellules de caméra de 24 m permet de limiter les instances hors de vue. Les arbres, rochers, appuis et parois gardent les coordonnées du modèle physique. Les reflets de glace, stries de roche et éclats volcaniques hors Terre ajoutent du relief visuel sans modifier les triangles franchissables.

L’animal d’exercice est une créature originale inspirée du tapir. La position et le cap dérivent de sa trajectoire dans la simulation. Les sabots, articulations, oreilles, mandibule et trompe sont animés dans un seul ensemble instancié. Sa présence sur les sites d’entraînement relève du jeu et n’indique aucune répartition zoologique. Les traces historiques sont gérées séparément par `TrailView`. Les villes et les mondes extraterrestres gardent leurs propres objectifs.

## Vérification

Sur un banc isolé de terrain sous Chromium avec SwiftShader, les contrôles ont utilisé un affichage de 900 × 510 pixels et un format mobile de 400 × 720 pixels. Les essais ne mesurent pas la fluidité d’un téléphone physique.

| Situation | Date simulée en UTC | Contrôle |
| --- | --- | --- |
| Verdant | 20 mars 2026 à 13 h | Départ, pistes, abri, animal à pied et vue à 485 m |
| Verdant | 20 mars à 16 h 55 | Orage, pluie inclinée et sol humide en format mobile |
| Brooks Range | 21 mars à 5 h 15 | Neige et visibilité au crépuscule |
| Monaco | 20 mars à 13 h | Ciel, bâtiments, végétation et balise |
| Jezero | 20 mars à 13 h et 20 h 40 | Dépôt actif, poussière et contraste du relief |
| Belvédère d’Encelade | 20 mars à 13 h | Ciel sans air, Saturne et fractures de glace en format mobile |
| Plaine de Huygens | 20 mars à 19 h 45 | Pluie de méthane en format mobile |

Dans la vue de départ de Verdant à 900 × 510, caméra à 1,75 m et 8 m au sud de l’origine, le terrain et les traces au sol ont demandé 15 appels de rendu et environ 430 000 triangles. La même caméra avant cette passe demandait 54 appels et environ 445 000 triangles. Ces nombres excluent le vaisseau, l’avatar et l’interface. Les tests de scène et de simulation sont reproductibles depuis la racine du dépôt.

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/spee-{ambience,geology,osm-city,terrain,tracking,weather}.test.mjs
```
