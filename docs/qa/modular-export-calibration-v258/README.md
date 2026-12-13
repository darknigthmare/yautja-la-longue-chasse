# Export modulaire : calibration V258 explicite

Le paquet courant reprend le point de bouche déjà installé du canon Jungle, sans modifier le catalogue de découpe daté ni aucun PNG.

- Source productrice : `scripts/build-produced-arsenal-manifest.py#include_muzzle_calibration_v258` applique cette calibration **après** la fusion des catalogues historiques.
- Déclaration existante : `app/game/data/hunterMuzzleFlashV258.json`, version 258, modèle `jungle-plasmacaster`, famille `plasma-caster`.
- Master exact : `jungle-plasmacaster-barrel`, SHA-256 `6880df69857f3b7c663c19160cf2cf464150a2e3c1246295c9dc8b36420577d3`, bouche `{x:170,y:505}`.
- Archive conservée en place : `production/modular-weapons-20261207/compiled-arsenal.json`, blob Git `ed9ea381654b0db095009751608cbb79473b5827`, observé au commit `a7fc0084ca74bf8974ec9629da40019b8034bb28`.

Le constructeur des découpes réutilise le catalogue historique avant cette calibration. Lui ajouter directement le point réécrirait sa source datée et ferait échouer la fusion stricte du producteur Python.

Le nouvel adaptateur applique donc uniquement la déclaration V258 vérifiée à la copie en mémoire utilisée par l’export courant. L’exporteur conserve ensuite sa comparaison entière `isDeepStrictEqual` contre chaque asset installé. Une calibration absente, un autre modèle, un digest différent, un point changé, des limites incompatibles ou une source ambiguë font échouer l’export. Les autres différences ne sont jamais effacées.

Le paquet contient désormais :

- `historical-compiled-arsenal.json`, copie exacte des anciens octets;
- `export-calibration-v258.json`, empreintes et provenance de l’unique ajout de métadonnées;
- les maîtres et pièces natifs inchangés, avec la géométrie et les références déjà présentes.

Les pivots, montages, sources fabricant, identités et anciens reçus ne changent pas. Les statuts `generated-unvalidated` et `not-certified-1-to-1` restent conservés. Cette correction n’ajoute ni animation, ni surface cachée, ni validation artistique.

## Vérification ciblée

Le workflow `.github/workflows/modular-export-calibration-v258.yml` construit réellement le paquet depuis le SHA testé, puis exécute `tests/modular-export-calibration-v258.test.mjs`. Il vérifie les refus de calibration, les 69 records historiques contre les sources installées, l’archive exacte, les métadonnées du paquet et les empreintes de tous ses PNG natifs.

Les résultats doivent être lus sur le run correspondant au commit publié. Cette note décrit le contrat; elle n’atteste aucune exécution de ce nouveau workflow avant sa publication. Le test du paquet exige son chemin dans cette CI; hors de cette CI, seuls ses cas de métadonnées sont exécutables sans construire le paquet.

La correction relève de l’export et de son empreinte de sources courantes. Les trois inputs runtime existants modifiés dans cette composition de corrections sont `.github/workflows/modular-weapons-gameplay.yml`, `scripts/qa-childhood-routes-v5.mjs` et `tests/phg-exalted-paired-render-native-v280.test.mjs`; le premier matérialise le nouvel adaptateur dans son checkout. Les sources de jeu et les PNG restent inchangés. Les nouvelles sources et recettes, ainsi que le test existant `tests/game-client-code-splitting.test.mjs` qui ne figurait pas dans les 7033 entrées, doivent être ajoutées explicitement à la prochaine déclaration de qualification par l’intégrateur; les inventaires déjà publiés ne sont pas réécrits par ce lot.

## Contrats asynchrones voisins

La suite corrige également deux recettes qui attendaient une forme historique du code ou des images déjà prêtes :

- Le test de découpage inspecte désormais le vrai factory `React.lazy` de HuntCanvas par AST. Il exécute ce même corps avec une promesse de module contrôlée pour vérifier l'absence d'import avant montage, le maintien de la promesse, le retour du namespace original, la publication de son propre décodeur après résolution et le refus d'un import rejeté. Les limites Suspense, les montages et les interdictions d'import eager restent vérifiées.
- La reprise enfance conserve son contrôle immédiat de non-rejeu, attend explicitement la banque de cinq images et son état foyer dans une limite de 25 secondes, puis recontrôle les invariants. Aucun état, entrée ou résultat n'est forcé et aucun essai n'est rejoué.

La CI dédiée vérifie le contrat de chargement et le paquet. La recette navigateur enfance doit être rejouée sur la future composition ; cette note ne lui attribue aucun succès.

Le chemin de paquet de la CI est absolu et propre à chaque exécution et tentative (`/tmp/yautja-modular-export-calibration-v258-${{ github.run_id }}-${{ github.run_attempt }}`). Il utilise le contexte GitHub autorisé dans un env de job. La CI vérifie que ce dossier n’existe pas juste avant la construction ; l’exporteur conserve sa garde imposant un chemin absolu. Les artefacts du workflow conservent les reçus et trois JSON du paquet ; les images du paquet ne sont pas chargées comme rapports.

Le test des épées Exalted vérifie désormais le propriétaire modulaire exact : profondeur corporelle 24/49 sur le parent, ordre entier des pièces à l’intérieur. Les matrices de pixels, les deux mains et leurs occlusions Canvas restent contrôlées. Le test porte sur le rendu existant V280 ; il ne confirme pas une paire canonique ni le raccord de référence V264, qui reste ouvert.
