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

La correction relève de l’export et de son empreinte de sources courantes. Le seul input runtime existant modifié est `.github/workflows/modular-weapons-gameplay.yml`, pour matérialiser le nouvel adaptateur dans son checkout; les sources de jeu et les PNG restent inchangés. Les nouvelles sources et recettes doivent être ajoutées explicitement à la prochaine déclaration de qualification par l’intégrateur; les inventaires déjà publiés ne sont pas réécrits par ce lot.
