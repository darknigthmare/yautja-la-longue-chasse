# Anna et Dutch — poses de continuation du 7 décembre 2026

Quatre PNG natifs complètent les scènes de préparation et du duel. Ils ont été générés séparément avec l’outil image natif, à partir de captures identifiées et des sprites existants pour conserver le style du DLC. Les fichiers dans `assets/` sont identiques aux sorties par SHA-256 ; aucun pixel, canal alpha ou cadrage n’a été retouché.

## Références et limites

| Sprite | Captures AVPGalaxy | Ce qui est établi | Ce qui est reconstruit |
|---|---|---|---|
| `anna-gathered-vines` | [399](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-399.jpg) | Anna tient une gerbe de lianes devant le torse, débardeur clair et pantalon olive | Pieds hors cadre, pose complète ; les lianes générées restent plus régulières que la gerbe du plan |
| `dutch-duel-wet` | [595](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-595.jpg), [610](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-610.jpg) | Visage, cheveux mouillés, torse nu après retour à l’eau, salissures résiduelles | Garde debout entière, mains et appuis ; la boue demeure plus abondante que sur le torse du plan 610 |
| `dutch-root-crawl` | [602](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-602.jpg),610,595 | Déplacement bas partiellement caché, tête vers l’avant et main visible ; état du torse | Membres occultés, articulation et silhouette de ramper complète |
| `dutch-final-run` | [632](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-632.jpg),610,595 | Silhouette de fuite devant une lumière bleue | Détails sombres ou cachés, foulée complète et visage lisible |

Le [registre JSON](VISUAL_REFERENCE_CHARACTER_POSES_20261207.json) conserve les références, empreintes, décisions et limites. Chaque prompt exact est dans la provenance correspondante sous `art-source/`. La planche de 34 captures du duel a été inspectée ; huit captures, dont les quatre préparatifs395/398/399/400, ont été examinées en plein format.

Le plan 395 montre une Claymore : aucune génération n’a été relancée. Les plans 398/400 ne suffisent pas à établir les détails d’un déclencheur dissimulé et des pieux ; ils ne sont pas convertis en objets prétendument exacts.

## Raccord dans le jeu

- Anna porte les lianes en **H09:1–2**, pendant les deux préparatifs de jour. Le bivouac nocturne et l’attente gardent sa pose ordinaire.
- Dutch prend la garde mouillée en **H15:2–3** et **P12:2–4**. Le sprite d’extraction, conçu bras relâchés, reste disponible comme repli et pour son état de récupération.
- Le ramper s’active uniquement en **H15:3**, au sol dans l’ouverture du refuge, entre **x1360 et x1660**. Les racines passent devant le corps. La cible Dutch de P12 conserve sa position réelle et sa garde.
- En **H15:4**, le déplacement réel sélectionne la foulée de fuite. À l’arrêt, le personnage revient à une pose de récupération.

Ces dessins sont **quatre poses fixes**, pas quatre cycles d’animation. H15:0 garde les attaques génériques existantes ; ce lot ne fournit ni arc refusé, ni gestes complets d’arc et de lance. Les mouvements, costumes et repères sont raccordés aux états disponibles du DLC, sans prétendre reproduire tout le montage du film.

## Contrôle des fichiers

Les quatre commandes `asset_report.py`, avec dimensions natives attendues et `--require-alpha`, ont réussi. Le contrôle sur vrai damier confirme l’absence de fond opaque ou de halo visible ; les silhouettes restent entières au seuil alpha>16. Le ramper conserve une marge droite de cinq pixels au seuil visible, étroite mais non tronquée.

Voir le [rapport technique](QA_CHARACTER_POSES_20261207.json) et la [planche sur damier](../../qa/continuation-20261207/character-alpha-review.jpg). **`humanValidated` et `canonical1to1Validated` restent à `false`.** La conformité technique de l’alpha et des empreintes ne certifie pas la ressemblance artistique 1:1.
