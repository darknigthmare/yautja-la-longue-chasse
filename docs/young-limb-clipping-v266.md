# V266 — enveloppes des membres du Young

## Résultat

Les petits fragments ocre qui accompagnaient le bras levé du Young sont exclus au rendu par trois enveloppes de découpe communes au DOM et au Canvas. Les plaques WEBP restent identiques octet pour octet au commit de base `d64af65411c8f13e2387e2b73c522072e3abfc6f`. Les 4 247 pixels de peau appartenant aux trois membres sont conservés, dont 54 pixels détachés mais légitimes du pouce arrière. Les 246 pixels exclus proviennent de fragments situés aux coordonnées du bassin, des cuisses et de la jambe sur les plaques originales.

Cette correction fait suite à l'observation Young de la [revue visuelle V265](../production/freeroam-continuation-v265/clan-leader-shoulder/visual-review.json). Les preuves et la recette historiques V265 restent inchangées. Les mesures détaillées sont conservées dans [source-audit.json](../production/freeroam-continuation-v266/young-artifact/source-audit.json), les comparaisons réelles dans le [rapport navigateur](../production/freeroam-continuation-v266/young-artifact/browser/latest-report.json), et la lecture des captures dans [visual-review.json](../production/freeroam-continuation-v266/young-artifact/visual-review.json).

## Cause établie sur les sources

Les sources concernées sont les plaques natives Young de 256 × 384 pixels sous `public/game/assets/v3/actors/yautja/hunter/body/young/parts/`. Les pixels sont comptés dès que leur alpha est strictement supérieur à zéro, y compris les bords adoucis. Les îlots sont regroupés par voisinage à huit directions. Leur emplacement dans la plaque entière, leur séparation du membre et leur recouvrement avec les autres pièces expliquent leur appartenance anatomique. Une surface provenant de la jambe se déplaçait ainsi avec l'os du bras qui portait sa plaque.

| Plaque de peau | Pixels avec alpha | Pixels du membre conservés | Fragments exclus |
| --- | ---: | ---: | ---: |
| `lower-arm-front` | 1 603 | 1 471 | 132 |
| `lower-arm-back` | 2 140 | 2 043 | 97 |
| `hand-back` | 750 | 733 | 17 |
| **Total** | **4 493** | **4 247** | **246** |

Les rectangles ci-dessous sont exprimés par leurs bornes `[x_min, y_min, x_max, y_max)`. Les nombres de recouvrement sont des intersections de pixels avec les plaques nommées ; ils peuvent se recouvrir entre eux et ne constituent pas une partition exhaustive.

| Plaque | Îlot exclu | Appartenance étayée par les sources |
| --- | --- | --- |
| Avant-bras avant | 73 pixels, `[175, 206, 186, 225)` | Région de cuisse avant ; 48 pixels recouvrent `thigh-front`. |
| Avant-bras avant | 59 pixels, `[164, 190, 175, 205)` | Jonction bassin/cuisse avant ; 28 pixels recouvrent `pelvis`, 16 recouvrent `thigh-front`. |
| Avant-bras arrière | 97 pixels, `[87, 189, 95, 206)` | Jonction bas du tronc/bassin/cuisse arrière ; 23 pixels recouvrent `torso`, 27 `pelvis`, 13 `thigh-back`. |
| Main arrière | 15 pixels, `[65, 271, 69, 280)` | Région de jambe arrière ; les 15 pixels recouvrent `shin-back`, dont 3 recouvrent aussi `thigh-back`. |
| Main arrière | 2 pixels, `[70, 268, 71, 270)` | Région de cuisse arrière ; les 2 pixels recouvrent `thigh-back`. |

La main arrière contient également deux petites composantes de 46 et 8 pixels près du pouce, aux bornes `[68, 220, 74, 230)` et `[63, 218, 66, 222)`. Elles restent visibles. Supprimer automatiquement toutes les petites composantes aurait retiré ces 54 pixels légitimes ; l'enveloppe conserve donc l'ensemble de la main au-dessus de la zone de jambe identifiée.

L'origine des marques est indépendante de la chaîne Clan Leader. Le navigateur vérifie la pose d'escalade avec la chaîne et, pour Young, quatre phases supplémentaires dans les deux sens sans chaîne.

## Changement de rendu

Le seul fichier de production modifié par cette correction est [`app/game/hunterHeadArtV62.ts`](../app/game/hunterHeadArtV62.ts), avec 30 lignes ajoutées. `NATIVE_YOUNG_LIMB_CLIPS_V266` fournit les rectangles Canvas et le contour CSS correspondant. Le sélecteur ne répond que pour la morphologie `young` et les trois pièces mesurées.

| Pièce Young | Zone conservée, en coordonnées de la plaque |
| --- | --- |
| `lower-arm-front` | Toute la largeur pour `y < 190`, puis `x ≥ 175` pour `190 ≤ y < 206`, puis `x ≥ 186` pour `y ≥ 206`. |
| `lower-arm-back` | `x < 87` sur toute la hauteur. |
| `hand-back` | `y < 268` sur toute la largeur. |

L'audit compare le polygone DOM et l'union des rectangles Canvas au centre de chacun des 98 304 pixels de chaque plaque. Les trois enveloppes donnent une sélection identique. Elles sont volontairement assez larges pour conserver la peau du membre et le filet associé, sans redessiner son contour.

La même fonction de découpe s'applique au filet natif correspondant. Sur `net/parts/lower-arm-front.webp`, 237 pixels situés dans les régions exclues sont masqués et 1 776 restent conservés. Les 840 pixels du filet d'avant-bras arrière et les 32 pixels du filet de main arrière restent intégralement conservés. L'audit établit ces mesures sur les fichiers originaux ; les captures de cette recette présentent l'anatomie dégagée, sans filet.

Les consommateurs existants bénéficient de la fonction commune : `HunterRigPreview`, `homeworldTraversalAvatarV246`, `HuntCanvas`, `HomeworldModularHunter`, `pitFighterRendering` et `pitPersonalFighterArt`. Les matrices du rig, poses, dimensions, palettes, identités d'équipement et sauvegardes ne sont pas modifiées par ce patch. Le contrôle visuel de cette tâche exerce le mannequin réel et le Canvas de traversée réel ; il ne constitue pas une session complète de chasse ou de PIT.

### Évolution explicite du contrat historique

Sur les 90 combinaisons formées par six morphologies natives et quinze pièces, trois contrats changent : les deux avant-bras et la main arrière Young. Les 87 autres contrats sont identiques au module du commit de base. Les découpes des mains avant V259 des six morphologies et la correction antérieure du bras supérieur Super restent conservées.

L'ancien invariant « toutes les mains arrière renvoient `undefined` » ne s'applique donc plus à Young. Il reste valable pour Classic, Elder, Super, Feral et Huntress. La main arrière Young renvoie désormais son enveloppe mesurée. La mise à jour du test historique `tests/hunter-native-hand-clip-v259.test.mjs` est suivie dans la vérification d'ensemble V266 ; la preuve spécifique de conservation de cette main est l'audit pixel ci-dessus.

## Recette V266 et comparaison avant/après

La nouvelle fixture [`young-limb-clipping-v266.fixture.tsx`](../tests/browser/young-limb-clipping-v266.fixture.tsx) rend les vrais `HunterRigPreview` et Canvas de traversée côte à côte. Les deux utilisent la même pose et les mêmes choix de mains : `mountedCarry` et `mountedGripHands` du DOM sont alignés avec le mode monté du Canvas. Cette mise en cohérence concerne uniquement la nouvelle recette V266.

Les deux bundles utilisent le même graphe de sources V266 figé. Seul `hunterHeadArtV62.ts` est remplacé par sa version du commit de base dans le bundle « avant ». Cette comparaison isole la découpe ; elle n'est pas présentée comme une réexécution de toute l'application V265.

Le passage final utilise Chromium `153.0.8010.0`, Playwright verrouillé `1.63.0` et une fenêtre de 1 240 × 760 pixels. Chaque panneau dispose d'un cadrage de 600 × 650 pixels, à l'échelle native, suffisant pour la tête, les mains, les pieds et la chaîne. Le montage Clan Leader emploie une référence officielle valide et l'observation des vrais appels `drawImage` attend ses sept pièces avant de capturer.

| Couverture finale | Résultat |
| --- | --- |
| Young, Classic, Elder, Super, Feral, Huntress, Hornhead Life and Death, Spiked Tail Kenner | Huit anatomies présentées dans les deux rendus. |
| Huit scénarios par anatomie | Repos, marche et escalade dans les deux sens avec mains natives ; escalade dans les deux sens avec mains de prise. |
| Huit scénarios Young supplémentaires | Escalade sans chaîne aux phases `0`, `0.25`, `0.5`, `0.75`, dans les deux sens. |
| **72 scénarios comparés avant/après** | **PASS**, soit 144 vues comprenant chacune les deux rendus. |
| 56 comparaisons des sept autres anatomies | Zéro pixel Canvas modifié entre les bundles avant/après. |
| Listes de pièces, sources et matrices | Identiques avant/après dans les 72 scénarios. |
| 16 captures finales | Ouvertes, relues et contrôlées par SHA-256. |
| Provenance d'exécution | 802 empreintes de sources, 212 ressources servies, zéro erreur navigateur, zéro ressource manquante, zéro source modifiée pendant la passe. |

Les 16 captures comprennent quatre références Young avant correction, cinq vues Young après correction et une vue d'escalade après correction de chacune des sept autres anatomies. La lecture des vues Young confirme la disparition des fragments ciblés dans les deux sens, avec des mains natives ou des mains de prise cohérentes entre colonnes. La présence de différences sur les pixels Canvas Young est attendue ; les matrices restent inchangées.

La revue des autres anatomies confirme leur cadrage et leur présentation cohérente DOM/Canvas, ainsi que l'absence de changement avant/après mesurée. Classic, Elder, Feral et Huntress présentent encore de petits éléments détachés visibles dans leurs sources historiques. Ces observations sont conservées dans la revue et ne sont pas assimilées à une validation artistique complète de ces corps.

## Vérification et traces d'essai

Commandes exécutées depuis la racine du dépôt :

```bash
python scripts/qa-young-limb-source-v266.py
CHROMIUM_PATH=/tmp/yautja-v266-browser/chromium node scripts/qa-young-limb-browser-v266.mjs
npx eslint app/game/hunterHeadArtV62.ts scripts/qa-young-limb-browser-v266.mjs tests/browser/young-limb-clipping-v266.fixture.tsx
```

L'audit source est PASS : 90 contrats vérifiés, trois changements attendus, 87 contrats inchangés, aucun pixel légitime du membre perdu, aucun fichier artistique modifié. ESLint a terminé avec un code de sortie zéro sur les trois fichiers indiqués. La vérification TypeScript et les tests assemblés des autres chantiers sont consignés séparément par la recette d'ensemble V266.

La passe navigateur finale est `2026-12-11T08-32-56-819Z`. Deux essais antérieurs restent conservés :

- `2026-12-11T08-30-42-413Z` a échoué avant toute comparaison, car la fixture ne sélectionnait pas encore la référence officielle d'épaule nécessaire au montage. Le validateur de production refusait donc correctement ce montage et l'attente de ses sept pièces expirait. La fixture a été corrigée ; aucune règle de production n'a été assouplie.
- `2026-12-11T08-32-07-924Z` est le contrôle de cadrage Young corrigé, avec huit comparaisons PASS. Ses huit scénarios ne sont pas ajoutés aux 72 scénarios du passage final.

Les images sources gardent leur statut artistique antérieur. Cette livraison prouve une correction de découpe et sa non-régression dans le périmètre mesuré ; elle n'accorde aucune certification humaine de fidélité 1:1, ne redessine aucune anatomie et ne prétend pas résoudre les autres irrégularités des plaques historiques. Le résumé exploitable par la suite est [summary.json](../production/freeroam-continuation-v266/young-artifact/summary.json).
