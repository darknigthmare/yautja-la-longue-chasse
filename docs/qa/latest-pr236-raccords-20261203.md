# Raccordement des décors V19 depuis la PR #236

Le pin `d9b316b8b94c7c4663738113259fa666124c172c` ajoute trois commits après le rapprochement documentaire `39f69f7`. Les 258 variantes qui restaient absentes de ce pin documentaire sont maintenant présentes dans la branche source. Cette livraison les raccorde au catalogue courant : **800 décors, 100 par biome**, au lieu de 542 variantes disponibles.

Le seul changement applicatif est la projection `environmentPropAvailabilityData.ts`. Le catalogue, les définitions runtime, le registre de sélection, le dessin, les collisions et les identifiants restent inchangés. Chaque variante dispose d'un master chroma WebP et d'un sprite runtime WebP régulier et non vide dans les arbres Git immuables. Les 542 paires déjà présentes sont conservées exactement ; aucun ancien fichier public ou art-source n'est remplacé ni supprimé.

## Contenu livré

- 258 nouveaux sprites transparents et le manifeste public : 22 977 373 octets supplémentaires.
- 258 masters chroma, 258 PNG source et trois fichiers de provenance : 857 303 237 octets supplémentaires dans art-source.
- Le contrôle des masters encadrés sans perte et son test adjacent, nécessaires au format du nouveau lot.
- Les [planches et captures de la branche source](../art/qa/decors-v19-20261203/README.md).
- Le [rapport détaillé](latest-pr236-raccords-20261203.json), avec les 800 paires, les SHA Git, les tailles et les 47 chemins du chantier PIT conservé séparément.

## Portée de la vérification

L'inspection Git a vérifié 1 600 feuilles master/runtime, l'unicité des 800 identifiants, l'égalité de la projection avec le manifeste et les tailles runtime déclarées. La planche des cinq chasses a été inspectée visuellement ; elle provient de la branche source et ne constitue pas un nouveau parcours navigateur de cette livraison.

Les tests Node, le décodage de chaque fichier, les hashes SHA256 des pixels et les parcours du candidat restent à exécuter après hydratation. Les contrôles existants `tests/environment-prop-catalogue-v19.test.mjs`, `tests/environment-prop-registry-v19.test.mjs`, `tests/environment-prop-drawing.test.mjs`, `tests/environment-prop-raccords-20261120.test.mjs`, `tests/biome-decor-v19-pipeline.test.mjs` et le nouveau test d'encadrement sont concernés. La vérification de disponibilité existante dérive ses résultats des paires présentes et n'exige aucun remplacement de compteur historique.

Ces décors sont des créations originales du projet. Leur présence, leur chargement ou cette inspection technique ne certifient pas une fidélité canonique 1:1 ni une validation artistique humaine.

## Chantier PIT conservé séparément

Les ajouts PIT introduits entre `7382256` et `39f69f7` touchent 47 chemins applicatifs : deux sont déjà identiques au candidat C4, 21 sont absents et 24 diffèrent. Ils comprennent les packs des 201 combattants, les silhouettes, les actifs/réserves V209, la carrière de campagne et la mêlée. Ils ne sont pas inclus ici : le raccordement des sauvegardes, de GameClient et des composants partagés doit préserver les garde-fous du candidat courant avant une qualification dédiée.

Le commit de cette livraison a pour seul parent C4 `426b04a` ; aucun ancêtre de fusion n'est inventé pour la PR #236 partiellement reprise.
