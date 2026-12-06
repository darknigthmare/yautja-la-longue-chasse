# Continuation des manquants et calage des équipements — 6 décembre 2026

## Résultat

Cette continuation part du commit publié `ad53b209575130c4aa480a5c8ef6f4d6789eb18e` de la PR #260. Le lot annoncé dans la conversation précédente n’était pas présent dans cette branche ni dans les fichiers retrouvés. Les éléments ci-dessous ont donc été produits et contrôlés à nouveau ; aucune sortie absente n’a été déclarée récupérée.

| Ajout réel | Contenu |
| --- | --- |
| Chasseur aux marques rouges | 15 segments anatomiques, 11 équipements indépendants, 2 armes et assemblage complet |
| Predator Skull | 1 masque autonome ; la planche compte désormais 12 apparences pour 11 modèles |
| Radiant | 13 équipements indépendants, 2 armes et une étude équipée fixe ; aucun corps modulaire |
| Deux montures | 15 PNG inspectables : 2 corps, 11 équipements, 2 vues montées complètes |
| Gabarits natifs | Calage partagé de cinq catégories d’équipement sur les 6 morphologies d’origine |

La série 02 compte **17 personnages modulaires, 255 segments anatomiques, 235 équipements de personnages et 20 modèles d’armes** — 18 liés aux personnages et 2 à la collection Radiant. S’y ajoutent les 12 masques autonomes et les 13 pièces Radiant.

Le catalogue général atteint **46 personnages, 1 354 pièces, 114 modèles d’armes et 133 PNG d’armes**. Les images des montures restent dans un catalogue séparé. Les 29 personnages, 839 pièces, 94 modèles d’armes et 113 images d’arsenal des séries antérieures sont conservés à l’identique, dans leur ordre d’origine. La comparaison supplémentaire avec le dernier commit publié conserve aussi les **45 personnages, 1 314 pièces, 110 modèles et 129 images d’armes** déjà présents à cette date. Seule la note descriptive de la collection de masques est mise à jour pour inclure Skull.

## Assets et provenance

Les références originales, les sorties natives de génération et les prompts sont conservés dans le dépôt. Les images natives sont gardées intactes ; les exports transparents, rotations et calages sont produits par les scripts déterministes dédiés.

| Élément | Source utilisateur | Source et manifeste de production |
| --- | --- | --- |
| Marques rouges | `source/0f4685e295eecd5a9691006d3e0e8bd1.webp` | `generated/series02-red-marked-blades-kit.png`, `compiled/series02-red-marked-blades.json` |
| Skull | `source/dd6936f95427a772e81e2cb3eb96824e.webp` | `masks/predator-skull-native.png`, `masks/manifest.json` |
| Radiant | `source/a7ab8bd803da9f68004e4ceaba8e260a.webp` | `generated/series02-radiant-dreads-equipment-kit.png`, `accessory-compiled/series02-radiant-equipment.json` |
| Harnais creux Radiant | Même référence et kit équipé | `generated/series02-radiant-chest-native.png`, source supplémentaire du layout Radiant |

Les chemins du tableau sont relatifs à `production/user-variants-series02/`. Les prompts de continuation se trouvent dans `prompts/`; les événements de génération et le refus anatomique Radiant sont dans [generation-events.json](generation-events.json).

Le chasseur aux marques rouges conserve son asymétrie : une épaulière, une protection d’avant-bras bronze, un cuissard argenté et une protection rouge de jambe. Les équipements supplémentaires dupliqués par le générateur sont exclus du preset. Ses 15 segments recomposent exactement le corps exporté sur le plan RGBA.

Le harnais Radiant utilise sa source creuse distincte : le centre reste transparent, sans peau orange ni filet superposés au corps choisi. L’arme de poignet exclut la manchette, pour conserver cette dernière comme équipement amovible ; la seconde unité de lames dupliquée est exclue.

## Comportement dans le jeu

Le nouveau chasseur se choisit dans la personnalisation modulaire. Le masque Skull et les pièces Radiant se choisissent par emplacement sur une variante utilisateur active. Retirer un masque conserve la tête ; remplacer une pièce conserve les autres sélections. Les armes associées au personnage et aux collections accessoires utilisées sont affichées ensemble, sans doublons, et restent soumises aux règles existantes de l’arsenal et de progression.

Le lien **Ouvrir l’étude équipée (fixe)** montre la silhouette Radiant équipée pour comparaison. Il ne crée ni preset anatomique ni personnage jouable. Cette livraison n’ajoute pas de mode pour porter ces accessoires de références directement sur un corps natif sans variante utilisateur active.

Pour chaque cavalier, **Étude de monture → Élément de la monture** permet d’inspecter les pièces et d’ouvrir leur PNG indépendant. Ce choix ne modifie pas l’apparence sauvegardée du chasseur. Les deux vues montées ne sont pas comptées comme des équipements.

## Calage des gabarits d’origine

Les plaques de torse, ceintures, cuissards, genouillères et brassards suivent maintenant les mesures de `classic`, `elder`, `super`, `feral`, `huntress` et `young`. Les genouillères sont replacées sur la rotule visible ; les cuissards et brassards sont adaptés en épaisseur sans allonger les membres. Les attaches déjà spécifiques des épaulières, grèves, masques, gantelets et armes restent utilisées.

Le helper `hunterNativeEquipmentFit.ts` est commun à l’aperçu articulé, au Canvas de chasse et au monde natal. Le calage intervient avant la transformation de l’os, ce qui conserve le point d’attache pendant les poses. Les 17 combinaisons morphologie/corpulence existantes ont été contrôlées dans l’aperçu 2D V186 ; aucun nouveau modèle anatomique ou remodelage en mission n’est revendiqué.

![Comparaison des six morphologies natives](../../../docs/qa/native-equipment-20261206/comparison-native-six.png)

[Rapport détaillé des mesures et du contrôle des gabarits](../../../docs/qa/native-equipment-20261206/README.md).

## Vérification

Les rapports conservent les commandes, les empreintes des fichiers et la portée exacte des vérifications. Le statut technique PASS ne vaut pas validation artistique humaine.

| Preuve | Portée |
| --- | --- |
| [Tests et contrôles déterministes](targeted-verification.json) | **142 tests ciblés réussis**, puis vérification des exports et de leur agrégation ; empreintes des révisions testées conservées |
| [Catalogue série 02](../verification.json) | Sources, PNG, alpha, pivots, identités, assemblages et conservation des séries antérieures |
| [Conservation du dernier lot publié](retention-from-published-head.json) | Aucun personnage, pièce ni modèle d’arme existant perdu, modifié ou réordonné |
| [Scénarios navigateur de continuation](browser/verification.json) | Nouveau chasseur dans 6 poses × 2 orientations, 25 pièces indépendantes, 4 nouvelles armes, monde natal, sauvegarde/rechargement, reprise après panne provoquée |
| [Radiant porté au complet](radiant-fit/VISUAL_REVIEW.md) | 13 équipements simultanés sur une variante existante, 12 états de pose/orientation, 156 mesures d’alpha, lien de l’étude fixe et sauvegarde ; **PASS** |
| [Montures](../mounts/browser/report.json) | 15 PNG choisis et décodés, retour à la planche, reprise après panne, état du chasseur conservé et viewport mobile |
| [Gabarits natifs](../../../docs/qa/native-equipment-20261206/verification.json) | 100 observations, 21 captures, 198 ressources servies, zéro erreur ou ressource manquante |
| [TypeScript ciblé](typescript.json) | Sémantique de 9 racines concernées et syntaxe du graphe importé ; aucun build global revendiqué |
| [ESLint ciblé](lint.json) | **PASS** sur 15 fichiers runtime, fixtures, tests et recettes navigateur modifiés |

Les essais de composition des variantes utilisent le vrai éditeur et les vrais composants, assets, matrices, sauvegardes et sérialiseurs. Le Canvas de comparaison dessine les pièces avec les mêmes transformations ; il ne joue pas une mission complète. Pour les gabarits natifs, le navigateur monte les vrais rendus DOM et monde natal ; l’intégration Canvas de chasse est vérifiée par les matrices, le code partagé et les types.

La revue Radiant a identifié une limite du cadre brut 256 × 384 de la fixture : des mèches et des membres animés en dépassaient les bords. La recette ciblée utilise maintenant `containHunterPreview`, comme le DOM, en conservant les mesures brutes. Le placement initial des dreadlocks est conservé ; deux essais de déplacement vertical sont archivés comme rejetés car ils compensaient cette fenêtre de contrôle et abaissaient le rayonnement au-dessus du crâne. Le Canvas de chasse dessine dans la scène sans ce clip local. Les captures finales montrent la silhouette entière sur les douze états contrôlés.

Les preuves des 16 premiers personnages, contrôlés lors de la livraison précédente sur 192 états de pose/orientation, restent dans `runtime-support/`. Elles sont historiques et ne sont pas présentées comme une nouvelle exécution complète de ces 192 états.

### Reproduction

```sh
python3 scripts/register-series02-skull.py --check
python3 scripts/build-series02-radiant-equipment.py --check
python3 scripts/export-user-mount-parts-series02.py --check
python3 scripts/build-user-variants-series02.py --check
python3 scripts/build-produced-arsenal-manifest.py --check

USER_VARIANTS_CHROMIUM_PATH=/chemin/vers/chromium \
USER_VARIANTS_REPORT_DIR=production/user-variants-series02/continuation-20261206/browser \
USER_VARIANTS_POSE_IDS=series02-red-marked-blades \
USER_VARIANTS_PRESET_IDS=series02-red-marked-blades \
node scripts/qa-user-hunter-variants.mjs

USER_VARIANTS_CHROMIUM_PATH=/chemin/vers/chromium \
USER_VARIANTS_REPORT_DIR=production/user-variants-series02/continuation-20261206/radiant-fit \
USER_VARIANTS_ACCESSORY_REVIEW=series02-radiant-equipment \
USER_VARIANTS_POSE_IDS=ref09-black-harness-hunter \
USER_VARIANTS_PRESET_IDS=ref09-black-harness-hunter \
node scripts/qa-user-hunter-variants.mjs

node production/user-variants-series02/continuation-20261206/check-types.mjs
```

Les recettes navigateur acceptent également `USER_VARIANTS_BROWSER_PROVIDER`, pointant vers un module qui fournit `executablePath()` et `args`. Le binaire utilisé pour ces preuves est Chromium 158.0.8127.0. Ce fournisseur est externe au projet et n’ajoute aucune dépendance au manifeste ni au lockfile.

## Manquants et limites

Le **corps modulaire Radiant reste manquant**. Le générateur a refusé la sortie comprenant le corps sans équipement. La demande distincte de silhouette entièrement équipée et d’accessoires a produit les fichiers livrés ; aucun corps d’une autre identité n’a été utilisé pour prétendre achever ce personnage.

Les animations de montures et du masque Falmer, les anatomies découvertes noir-rouge et mécanique bleu acier, ainsi que l’arme complète tronquée sur la référence bleu acier restent incomplètes. Les montures ont des exports séparés, sans rig monté jouable ni superposition automatique de leurs équipements.

Toutes les images restent `generated-unvalidated`. Les dos, visages masqués, surfaces cachées et pieds non documentés sont reconstruits. L’étude Radiant comporte notamment des pieds bottés reconstruits. Le masque Skull frontal est reconstitué à partir d’un dessin en trois quarts. Les générations, découpes et tests fonctionnels ne certifient pas une fidélité 1:1 à la référence.

Le bilan courant est dans [delivery-counts.json](../delivery-counts.json) et les absences dans [missing-assets.json](../missing-assets.json). Cette continuation est destinée à la branche de la PR #260 ; elle n’effectue ni fusion ni déploiement.
