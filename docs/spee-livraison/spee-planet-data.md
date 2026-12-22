# SPEE · Données de la vue orbitale

L’écran de sélection du site utilise les données de [NASA Web WorldWind](https://github.com/NASAWorldWind/WebWorldWind/tree/5ffe2dfc54ab4d744fc9e587af9639c9910db228/images). Les trois fichiers ont été copiés le 20 décembre 2026 sans rééchantillonnage. Le navigateur les lit depuis `/game/spee/earth/`. Il ne contacte aucun service de tuiles externe.

| Fichier | Crédit et date | Usage |
| --- | --- | --- |
| `blue-marble-200405.jpg` | NASA Earth Observatory, Blue Marble Next Generation, mai 2004 | Couleur diurne, ombrage du relief et teinte des fonds océaniques |
| `night-2012.png` | NASA Earth Observatory, Suomi NPP VIIRS, 2012 | Lumières visibles sur la face nocturne |
| `stars.json` | NASA Web WorldWind, époque J1991.25 | 8 874 positions équatoriales ICRS avec magnitude apparente Johnson V |

Le [manifeste](../../public/game/spee/earth/manifest.json) associe chaque fichier à sa révision, son chemin d’origine, son empreinte SHA-256, sa couverture, son référentiel et son attribution. La licence consignée est celle [déclarée par Web WorldWind](https://github.com/NASAWorldWind/WebWorldWind/blob/5ffe2dfc54ab4d744fc9e587af9639c9910db228/README.md#license). Conserver le manifeste avec la [licence Apache 2.0](../../public/game/spee/earth/Apache-2.0.pdf) lors de la redistribution. Ces mentions décrivent le lot embarqué. La validation de publication par ressource prévue dans G00 et GEOETL-01 reste à mener.

## Géométrie et précision

Les clics et le rendu utilisent la même intersection entre un rayon de caméra et l’ellipsoïde WGS84. Le demi-grand axe vaut 6 378 137 m et l’aplatissement vaut 1/298,257223563. Les positions ECEF et les altitudes ellipsoïdales sont exprimées en mètres. Le shader divise les positions par le demi-grand axe pour limiter les erreurs d’arrondi. L’altitude zéro désigne la surface de référence.

Chaque image terrestre couvre 360° de longitude et 180° de latitude sur 2 048 × 1 024 pixels en projection équirectangulaire. Un pixel couvre 0,17578125° et environ 19,57 km à l’équateur. Cette résolution reste plus grossière que la cible de 1 à 10 km de la [spécification V52](../spee/SPEE_Pipeline_Geographique_V52.md). Les couleurs ne fournissent aucune hauteur mesurée, profondeur, collision ou géométrie de bâtiment. Les cartes de jour et de nuit illustrent des périodes distinctes. Les sites de jeu, dont Verdant dans l’Atlantique, sont des repères ajoutés par le moteur.

La Lune a un rayon de 1 737,4 km à une distance géocentrique moyenne de 384 400 km. La scène suit le [jour julien de la mission](systeme-solaire.md). Les positions de la Lune et du Soleil et la rotation sidérale sont approchées. Le rendu de la Lune utilise aussi une carte du [lot NASA 3D Resources](systeme-solaire-3d.md). Le relief de la Côte d’Azur et la bathymétrie lointaine viennent des [grilles d’altitude](elevation.md). Les nuages dérivent à partir d’une graine constante. La diffusion atmosphérique, le reflet sur l’eau et le relief lunaire sont des effets visuels synthétiques.

## Transition vers le terrain

Sur la trajectoire de descente ou de remontée, deux couches de nuages procéduraux apparaissent entre 85 km et 4 km d’altitude. Elles masquent le changement de scène à 20 km. Ces seuils déterminent l’effet de transition du jeu. Ils ne décrivent aucune mesure météorologique.

Pour contrôler le raccord, rendre l’orbite à 20 000 m puis capturer le tampon couleur. Effacer l’image avec une couleur différente, appeler `orbit.renderClouds(20000)` et comparer les deux tampons. Les pixels doivent concorder et `renderer.autoClear` doit retrouver son état initial. Le test isolé a réussi dans Chromium avec WebGL 2 et SwiftShader à 1 280 × 720. Il ne mesure pas les performances sur carte graphique.

## Contrôle local des fichiers

Depuis la racine du dépôt, la commande suivante vérifie les quatre fichiers d’origine.

```sh
node --input-type=module <<'JS'
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const read = file => readFileSync('public/game/spee/earth/' + file);
const manifest = JSON.parse(read('manifest.json'));
const license = { file: manifest.licenseFile, sha256: manifest.licenseSha256 };
for (const { file, sha256 } of [...manifest.sources, license]) {
  if (createHash('sha256').update(read(file)).digest('hex') !== sha256) throw Error(file);
  console.log(file, 'OK');
}
JS
```
