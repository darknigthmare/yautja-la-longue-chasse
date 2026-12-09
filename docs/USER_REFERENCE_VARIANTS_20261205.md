# Variantes issues des références utilisateur — 5 décembre 2026

## Objet et état de livraison

Les références fournies doivent devenir des personnages sélectionnables, composés de pièces qui suivent le rig du jeu. Une illustration entière dans une galerie ne suffit pas pour remplacer une tête, retirer un masque, mélanger deux armures ou conserver ces choix dans une campagne.

Cette intégration ajoute un catalogue de personnages complets, leurs 15 segments anatomiques, des équipements séparés et des armes raccordées à l’arsenal existant. La sélection passe par les contrôles de personnalisation et le sérialiseur de campagne réels. Le portrait DOM et le dessin Canvas utilisent la même sélection de pièces et les mêmes transformations de rig. Le hub, les passages et les régions du monde natal utilisent également ces sélections via leur composant de production `HomeworldModularHunter`.

**Le lot reste une adaptation graphique générée et non validée artistiquement.** Il ne constitue pas une certification de fidélité 1:1 aux références. Les surfaces cachées, hors cadre ou illisibles sont des reconstructions. Le fonctionnement vérifié et la fidélité artistique sont deux critères distincts.

**Autorisation de publication reçue le 5 décembre 2026.** Après la vérification locale, l’utilisateur a confirmé l’envoi du code, des 19 références originales, des images générées, des pièces natives et des rapports vers le dépôt public `darknigthmare/yautja-la-longue-chasse`, avec une PR en brouillon distincte de #257. Le refus automatique initial est ainsi levé par cet accord explicite. La [description de PR](../production/user-variants-20261205/proposed-pull-request.md) précise la portée de cette livraison.

### Comptes de l’agrégation actuelle

Les chiffres ci-dessous viennent de [`production/user-variants-20261205/verification.json`](../production/user-variants-20261205/verification.json). Le lot a été repris depuis les fichiers non publiés, raccordé à LOT14, puis intégré à la nouvelle base **LOT15 `45845eb08af6ce519908d1ceaf51d68af15e278c`**. Le cadrage automatique des aperçus et le Net Gun PHG de LOT15 sont conservés. La continuation sur **LOT16 `d351b99fe70e43692714ef9e720a93b8c1b62eca`** conserve Cleopatra, les deux armes PHG et la correction de raccord de la flèche. Elle ajoute les deux plaques de cou-de-pied de ref11. Les preuves historiques à 820 et 837 pièces restent conservées séparément.

<!-- VARIANT_COUNTS:BEGIN -->
| Élément | Nombre |
|---|---:|
| Références utilisateur | 19 |
| Variantes complètes | 29 |
| Pièces anatomiques | 435 — 15 par variante |
| Pièces d’équipement | 404 |
| Pièces modulaires du personnage | 839 |
| Entrées d’armes associées | 49 |
<!-- VARIANT_COUNTS:END -->

Une arme et ses éventuels états visuels ne sont pas comptés comme segments du corps. Le nombre d’équipements varie selon ce qui a réellement été extrait pour chaque référence ; aucun test ne doit imposer un nombre fixe d’équipements par personnage.

![Les 29 assemblages complets du catalogue final](../production/user-variants-20261205/delivery-overview.png)

## Continuation LOT16 — reprise des fichiers locaux

Les fichiers du lot précédent ont été récupérés intégralement : l’arbre Git distant de reprise correspond exactement à l’arbre local de `c813407`. Les 19 références, 29 personnages, 837 anciennes pièces et 49 armes restent conservés. [Dossier de continuation et vérifications](../production/user-variants-20261205/continuation-lot16/README.md).

- **Deux plaques de pieds ref11** : ajoutées séparément aux emplacements `foot-armor-back` et `foot-armor-front`. Les PNG RGBA sont copiés à l’identique ; les marges transparentes sont compensées par le placement, sans recadrage ni transformation des pixels. Chaque plaque peut être retirée, mélangée et sauvegardée indépendamment ; les orteils restent visibles.
- **Commande du masque en mission** : elle suit maintenant le masque de la variante réellement chargée. Un chasseur masqué peut retirer son biomask même si ses anciens réglages n’en contenaient pas. Une variante sans masque ne peut plus activer un masque historique invisible. Le HUD, le verrouillage plasma et les reprises de checkpoint suivent la même disponibilité.
- **Reprise des images après une panne** : le bouton « Réessayer les pièces » restaure le personnage dans les aperçus de personnalisation et du monde natal sans recharger la page ni effacer la sélection.
- **LOT16 préservé** : les 45 entrées et 64 images d’arsenal de cette base sont identiques. Avec les 49 armes des variantes, le catalogue commun compte 94 entrées et 113 images natives.

Les rapports antérieurs ci-dessous décrivent leurs versions respectives. Les résultats actuels sont ceux du dossier `continuation-lot16`, sans additionner les anciens passages aux nouveaux.

## Utilisation dans le jeu

1. Ouvrir **Personnalisation > Variantes**.
2. Rechercher un nom descriptif ou une référence, puis choisir un **Personnage complet**. Cela applique ses pièces par défaut et conserve les autres réglages du chasseur sous-jacent.
3. Dans **Équipement**, remplacer une pièce par celle d’une autre variante ou choisir **Retirer**. Les options suivent les emplacements compatibles : un masque ne peut pas être injecté dans un emplacement de main.
4. Dans **Anatomie**, remplacer séparément tête, torse, bassin, bras, avant-bras, mains, cuisses, jambes ou pieds. Les 15 segments anatomiques restent obligatoires ; l’éditeur ne propose pas de supprimer une tête ou un membre.
5. Comparer **Pièces assemblées**, **Personnage entier** et, lorsqu’elle est disponible, **Référence d’origine**. Le personnage entier affiché correspond à l’assemblage produit à partir des composants, en pose de référence.
6. Consulter **Armes associées dans l’arsenal**, puis équiper le modèle voulu dans l’arsenal. Le panneau des variantes affiche leurs noms ; il ne remplace pas automatiquement les armes de l’inventaire. Les verrous de progression, capacités de port, munitions et règles d’équipement continuent à s’appliquer.

**Rétablir l’ensemble complet** supprime les remplacements et retraits de pièces du personnage sélectionné. **Revenir aux réglages habituels** désactive la variante et retrouve les réglages d’apparence sous-jacents. La sélection d’une variante ne débloque aucune arme et ne modifie aucun chiffre de combat.

« Avant » et « arrière » désignent les deux plans du rig. Le retournement du personnage inverse leur position à l’écran ; ces libellés ne constituent pas une identification anatomique gauche/droite de la référence photographiée.

Les changements utilisent le callback de personnalisation et son propriétaire de sauvegarde existants. L’éditeur de variantes n’écrit pas lui-même dans une seconde sauvegarde de production.

## Références et unités du catalogue

Le décompte vient de [`reference-inventory.json`](../production/user-variants-20261205/reference-inventory.json) : 19 images, 29 unités de travail. La référence 06 comporte deux sujets, la référence 13 six silhouettes et la référence 19 cinq personnages légendés. Les vues face/dos de la référence 11 restent une seule unité.

Les noms décrivent l’image ou reprennent une inscription visible. « Phantom » et les légendes de la référence 19 sont conservés comme textes de la source ; leur présence ne certifie pas une identité canonique. Aucune identité canonique n’est déduite des silhouettes 13.

| Référence | Unités | Identifiants et libellés de travail |
|---|---:|---|
| ref-01 | 1 | `ref01-comic-blue-dreads` — Biomask à front bombé, dreadlocks bleues |
| ref-02 | 1 | `ref02-heavy-twin-cannon` — Armure mécanique sable à deux armes dorsales |
| ref-03 | 1 | `ref03-crimson-horned-mask` — Masque à pointes et armure rouge/ardoise |
| ref-04 | 1 | `ref04-grayscale-heavy` — Armure lourde grise à grand canon |
| ref-05 | 1 | `ref05-gold-mask-jungle` — Masque doré, armure olive et grande lame |
| ref-06 | 2 | `ref06-dual-red-discs` — Chasseur aux deux armes rayonnantes rouges ; `ref06-polearm-partner` — Compagnon à grande arme d’hast |
| ref-07 | 1 | `ref07-blue-dreads-polearm` — Dreadlocks bleues et arme d’hast horizontale |
| ref-08 | 1 | `ref08-silver-bone-trophies` — Armure argentée et trophées osseux |
| ref-09 | 1 | `ref09-black-harness-hunter` — Chasseur au harnais et pantalon noirs |
| ref-10 | 1 | `ref10-heavy-cannon-statue` — Chasseur découvert au très gros canon dorsal |
| ref-11 | 1 | `ref11-silver-reference-sheet` — Armure argentée, planche face et dos |
| ref-12 | 1 | `ref12-crowned-cyber-hunter` — Guerrier cybernétique à couronne de pointes |
| ref-13 | 6 | `ref13-silhouette-a` — Masque ovale argenté en saut ; `ref13-silhouette-b` — Masque allongé rougeâtre en bond ; `ref13-silhouette-c` — Figure ramassée à deux émetteurs bleus ; `ref13-silhouette-d` — Masque rond clair, armure verte ; `ref13-silhouette-e` — Masque brun à pointe nasale ; `ref13-silhouette-f` — Tête découverte sombre, accessoire vert |
| ref-14 | 1 | `ref14-blue-black-ornate` — Armure bleu acier et masque à mandibules sculptées |
| ref-15 | 1 | `ref15-dark-maroon-blade` — Chasseur sombre bordeaux à grande lame |
| ref-16 | 1 | `ref16-phantom` — Predator Phantom — titre visible dans la référence |
| ref-17 | 1 | `ref17-axe-cannon-statue` — Chasseur découvert, hache et grand canon |
| ref-18 | 1 | `ref18-gold-blue-skull-belt` — Masque bleu facetté et ceinture à trois crânes |
| ref-19 | 5 | `ref19-unblooded` — Unblooded — légende de la planche ; `ref19-blooded` — Blooded — légende de la planche ; `ref19-elite` — Elite — légende de la planche ; `ref19-clan-leader` — Clan Leader — légende de la planche ; `ref19-ancient` — Ancient Predator — légende de la planche |

## Fichiers et chaîne de production

| Fichier ou dossier | Rôle |
|---|---|
| `production/user-variants-20261205/reference-inventory.json` | Inventaire des références, sujets, détails visibles, éléments cachés et limites de lecture. |
| `production/user-variants-20261205/source/` | Références conservées et crops de provenance documentés. |
| `production/user-variants-20261205/generated/` | Planches graphiques générées ; elles restent des sources de travail non certifiées. |
| `production/user-variants-20261205/layouts/{id}.json` | Rectangles, polygones d’isolation, éventuelle sous-couche séparée, pièces, cibles et registrations d’armes. |
| `scripts/build-user-variants-20261205.py` | Extraction déterministe, segmentation du corps, placement des équipements, assemblage et agrégation. |
| `production/user-variants-20261205/compiled/{id}.json` | Résultat par variante, métadonnées et vérifications des fichiers. |
| `app/game/data/userHunterVariants.json` | Catalogue consommé par l’application : variantes, pièces et leurs placements. |
| `app/game/data/producedArsenal.json` | Armes associées raccordées aux familles fonctionnelles de l’arsenal. |
| `public/assets/user-variants/{id}/` | Pièces PNG du personnage, sous-couche et assemblage. |
| `public/assets/produced-arsenal/user-ref…png` | Images natives des armes associées. |
| `production/user-variants-20261205/verification.json` | Comptages, dimensions, empreintes, transparence et reconstruction des corps. |

Dans chaque dossier public de variante, `body-source.png` est la sous-couche réellement segmentée ; `equipped-source.png` conserve le personnage équipé de la planche générée ; `full.png` est reconstruit en compositant les pièces exportées selon leurs placements et leur ordre. Le comparateur du jeu emploie `full.png`, et non une illustration indépendante qui masquerait un défaut d’assemblage.

La référence originale est exposée séparément par `referenceSrc`. Les deux comparaisons ont des objets différents : contrôler le montage livré et apprécier ce qui a été conservé ou reconstruit par rapport à la source utilisateur.

### Segmentation et reconstruction

Le corps est réparti en 15 régions. De petits chevauchements circulaires réutilisent les mêmes pixels source autour des articulations afin de fermer les ouvertures produites par la rotation des segments. Seuls les pixels d’alpha 255 peuvent être répétés ; le contour semi-transparent n’est pas dupliqué. Le pagne central conservé dans une sous-couche reste attaché au bassin.

Le contrôle `bodyReconstructionMaxRGBAError` exige que la recomposition des segments reproduise exactement la sous-couche nettoyée. **Une erreur RGBA nulle prouve la reconstruction de cette sous-couche en pose de référence ; elle ne prouve ni la fidélité à l’image utilisateur ni l’absence de défaut dans toutes les poses.**

Les pivots de hanches et genoux ont été remontés après inspection des poses. L’écart horizontal des genoux et chevilles est borné par la hauteur du corps pour éviter que des bras très écartés dans une sous-couche large déplacent les pivots hors des jambes. Ces repères restent des placements de travail, pas une capture anatomique ou un squelette 3D mesuré.

## Contrat de données et rendu

### Variante

| Champ | Sens |
|---|---|
| `id`, `name`, `referenceId`, `description` | Identité stable et libellés descriptifs du catalogue. |
| `fullBodySrc` | Assemblage complet disponible pour inspection. |
| `referenceSrc` | Référence originale facultative. |
| `defaultPartIds` | Ensemble par défaut : un seul élément par emplacement et les 15 segments anatomiques requis. |
| `weaponEntryIds` | Entrées associées dans `producedArsenal`, équipées indépendamment. |
| `bindPoints` | Pivots facultatifs exprimés dans l’espace de rig 256 × 384. |
| `artStatus`, `fidelityNote` | Statut `generated-unvalidated` et limites propres à la référence. |

### Pièce

Une pièce décrit `id`, `variantId`, `slot`, `name`, `src`, `bone`, `z`, `placement: { x, y, width, height }` et `removable`. Le placement est exprimé dans l’espace 256 × 384. Le validateur refuse notamment les identifiants en double, chemins invalides, mauvais os, dimensions impossibles, presets anatomiquement incomplets et segments anatomiques marqués comme supprimables.

Les emplacements de corps sont `head`, `torso`, `pelvis`, `upper-arm-back/front`, `forearm-back/front`, `hand-back/front`, `thigh-back/front`, `shin-back/front` et `foot-back/front`.

Les équipements admis sont `mask`, `dreads`, `chest`, `shoulder-back/front`, `gauntlet-back/front`, `glove-back/front`, `belt`, `loincloth`, `hip-clothing`, `thigh-clothing-back/front`, `shin-clothing-back/front`, `thigh-armor-back/front`, `knee-back/front`, `greave-back/front`, `foot-armor-back/front`, `backpack`, `cape` et `trophies`. L’admission d’un emplacement n’implique pas que chaque variante en possède une pièce. Les gants suivent les mains, les genouillères les jambes inférieures, et le support dorsal le torse.

### Modules de production

- `userHunterVariants.ts` valide le catalogue, normalise la sélection et calcule les couches communes.
- `UserHunterVariantEditor.tsx` présente les ensembles, les pièces et les comparaisons.
- `HunterLookBasics.tsx` et `hunterLookAppearance.ts` relient ce panneau à la personnalisation existante.
- `HunterRigPreview.tsx` dessine les couches DOM avec leurs matrices et placements natifs.
- `HuntCanvas.tsx` charge les pièces sélectionnées et les dessine en mission, avec les armes, équipements fonctionnels et origines de tir.
- `HomeworldModularHunter.tsx`, `HomeworldHub.tsx`, `HomeworldPassageV67.tsx` et `HomeworldRegionV68.tsx` affichent les mêmes pièces sur le personnage du monde natal, avec taille uniforme et contact au sol calculés depuis son anatomie. La présentation de jeunesse imposée par la progression conserve sa règle antérieure.
- `types.ts` et `save.ts` ajoutent et normalisent la sélection dans la campagne.

Le recalage FK conserve les rotations et offsets dynamiques du rig existant, mais remplace les distances entre articulations lorsque la variante fournit ses propres points. Une pièce mélangée utilise le bind de sa variante source et les os du personnage cible. Le même résultat pilote le DOM et le Canvas.

Les armes gardent leur registration source contre le bind historique et suivent le frame recalé du personnage. Le correctif de morphologie historique est neutralisé pour les armes de poignet lorsque le corps personnalisé est actif, afin qu’un ancien choix Super ou Feral ne décale pas une arme sur le nouveau corps. Les chiffres de dégâts, portée, cadence, coûts, améliorations et déblocages restent ceux de l’arsenal existant.

Les couches cosmétiques historiques concurrentes sont masquées lorsque le personnage modulaire est actif : elles ne doivent pas doubler sa peau, son masque, ses dreads ou ses plaques. Les armes et objets réellement équipés restent visibles selon leurs règles habituelles.

Le cadrage `contain` de LOT15 collecte aussi les rectangles transformés des pièces natives. Dans les panneaux d’inspection, la caméra ajuste uniformément l’ensemble au cadre, sans réduire la taille relative d’un canon ni changer les points d’attache. Le monde natal et le dessin en mission gardent leur échelle de jeu. Ce cadrage peut laisser une marge importante autour des silhouettes, notamment lorsqu’une arme historique possède des marges transparentes larges.

## Sauvegarde, masque et repli

La campagne persiste uniquement la référence et les écarts :

```json
{
  "userVariant": {
    "variantId": "ref07-blue-dreads-polearm",
    "partOverrides": {
      "mask": null,
      "chest": "ref19-blooded-chest"
    }
  }
}
```

Cette structure se trouve dans `appearance`. Un emplacement absent de `partOverrides` utilise la pièce par défaut ; `null` retire un équipement autorisé. Un identifiant de pièce d’une autre variante remplace seulement l’emplacement correspondant. Les identifiants inconnus et remplacements incompatibles sont éliminés lors de la normalisation. Les anciennes sauvegardes sans `userVariant` continuent à employer le rendu habituel.

Le masque présent dans un ensemble est visible par défaut dans la prévisualisation, même si le chasseur historique était démasqué. À la création d’une nouvelle scène, la présence du masque personnalisé définit son état initial ; un retrait explicite reste respecté. La restauration d’un checkpoint conserve l’état diégétique de la mission. La valeur de `biomaskId` historique n’est pas réécrite pour contourner ce comportement.

Si une pièce sélectionnée échoue au chargement, le portrait et la mission affichent un avertissement et emploient l’apparence historique au lieu de dessiner une anatomie partielle. En mission, l’apparence d’exécution utilisée pour le rendu et les origines de tir est la même, ce qui évite de dessiner un corps historique tout en tirant depuis les articulations personnalisées. Le choix sauvegardé est conservé. Un nouveau chargement peut retrouver la variante lorsque ses fichiers sont disponibles.

Le chargement de mission ne précharge pas les pièces de toutes les variantes : il charge celles de la sélection courante. Les matrices ne modifient pas les statistiques ou l’état de progression.

## Commandes reproductibles

Exécuter depuis la racine du dépôt. Le constructeur nécessite Python, Pillow, NumPy et SciPy. Les tests utilisent les dépendances Node déclarées et installées du projet.

### Reconstituer les exports et agréger

```sh
python scripts/build-user-variants-20261205.py
```

Recalculer une variante, puis agréger les résultats compilés disponibles :

```sh
python scripts/build-user-variants-20261205.py --only ref07-blue-dreads-polearm
```

`--only` ne réduit pas volontairement le catalogue à une seule variante : l’agrégation relit les fichiers présents dans `compiled/`. `--detect` écrit les composantes détectées pour faciliter la revue des crops. La présence d’un layout est nécessaire ; des images générées seules ne deviennent pas des presets.

Afficher les comptes après une agrégation :

```sh
python -c 'import json; d=json.load(open("production/user-variants-20261205/verification.json")); print({k:d[k] for k in ("variantCount","bodyParts","gearParts","weapons")})'
```

### Tests fonctionnels et régressions

```sh
node --test --test-concurrency=1 \
  tests/user-hunter-variants.test.mjs \
  tests/produced-arsenal-save.test.mjs \
  tests/produced-arsenal-render.test.mjs \
  tests/produced-arsenal-aim.test.mjs \
  tests/produced-arsenal-hunt-runtime.test.mjs \
  tests/hunter-rig-origin.test.mjs \
  tests/homeworld-player-equipment-raccords-20261120.test.mjs \
  tests/hunter-anatomy-selection-lot13.test.mjs \
  tests/produced-body-studies-lot14.test.mjs \
  tests/hunter-caster-colors-lot14.test.mjs \
  tests/hunter-assemblies-v188.test.mjs \
  tests/hunter-assembly-transitions-lot14.test.mjs \
  tests/hunter-preview-framing-lot15.test.mjs
```

Les tests propres aux variantes utilisent un catalogue synthétique autonome pour éprouver les erreurs et remplacements. Ils ne constituent pas une validation des PNG réels. Les tests de l’arsenal vérifient la présence des modèles historiques et couvrent tous les modèles actuellement installés, sans figer leur nombre au catalogue précédent.

### Contrôle navigateur avec les fichiers réels

```sh
USER_VARIANTS_POSE_IDS=ref07-blue-dreads-polearm,ref09-black-harness-hunter,ref19-elite,ref19-unblooded,ref19-clan-leader,ref19-ancient,ref02-heavy-twin-cannon,ref10-heavy-cannon-statue,ref12-crowned-cyber-hunter \
USER_VARIANTS_REPORT_DIR=production/user-variants-20261205/browser-delivery-final \
node scripts/qa-user-hunter-variants.mjs
```

Le runner utilise `playwright-core`. Fournir `USER_VARIANTS_CHROMIUM_PATH` si le navigateur n’est pas installé à son emplacement attendu. Un fournisseur Chromium compatible peut être indiqué par `USER_VARIANTS_BROWSER_PROVIDER`, avec le chemin absolu de son point d’entrée JavaScript. Le runner démarre son serveur local et le ferme à la fin.

`USER_VARIANTS_POSES_ONLY=1` limite le passage à l’admission du catalogue, aux sources des variantes choisies et à leurs poses. Ce mode ne valide pas les scénarios de sauvegarde, armes ou panne d’image. Omettre cette variable pour la suite complète.

La fixture utilise une clé locale isolée, `yautja-user-variant-review`, tout en appelant le véritable sérialiseur. L’inventaire de cette fixture est ouvert pour tester les modèles ; cette ouverture n’existe pas dans le composant de production. Les composants et manifestes testés sont ceux du dépôt. Le runner fige les deux manifestes au début de son passage et consigne une empreinte de catalogue pour éviter de mélanger deux agrégations pendant une revue concurrente.

## Preuves et portée exacte

### Livraison finale après intégration de LOT15

Les rapports ci-dessous portent sur les mêmes manifestes finaux. Leurs empreintes et les résultats consolidés sont enregistrés dans [`final-delivery-verification.json`](../production/user-variants-20261205/final-delivery-verification.json).

| Contrôle | Résultat et portée |
|---|---|
| Reconstruction des exports | 29 variantes ; 837 pièces ; 49 armes. Erreur RGBA de reconstruction des 29 sous-couches : **0**. |
| [Tests runtime combinés](../production/user-variants-20261205/final-runtime-delivery/unit-tests.json) | **131/131 réussis**, aucun échec ni test ignoré, sur 13 fichiers ; variantes, sauvegarde, rendu, tir, scènes du monde natal, masque dans GameClient et régressions LOT14/LOT15. Les tests de montage couvrent 15 canons × 6 poses × 2 orientations × 3 angles de visée. |
| [TypeScript et ESLint](../production/user-variants-20261205/final-runtime-delivery/code-verification.json) | **0 diagnostic TypeScript sur 2 673 fichiers**, GameClient et ses imports inclus ; **ESLint réussi sur 20 fichiers**. Les cinq manifestes absents de la copie partielle ont été restaurés à l’identique depuis Git avant le dernier passage TypeScript. |
| [Arsenal et chaîne de production](../production/user-variants-20261205/final-arsenal-mounted/report.json) | Générateur officiel `--check` réussi ; **19/19 tests** réussis ; 92 entrées et 111 PNG natifs vérifiés. |
| [Préservation de LOT15](../production/user-variants-20261205/base-lot15-preservation.json) | Les **43 entrées et 62 images** historiques sont conservées à l’identique dans le catalogue. |
| [Recette navigateur finale](../production/user-variants-20261205/browser-delivery-final/verification.json) | Chromium 153.0.8010.0 ; **29 presets, 29 assemblages complets, 837 pièces, 108 combinaisons de poses/orientation sur neuf personnages et 9 scénarios réussis** ; aucune erreur React ni image manquante. |
| [Canons équipés et cadrage](../production/user-variants-20261205/final-weapon-browser-delivery/verification.json) | **10 cas réussis, 20 captures** : cinq canons, deux orientations, rendu DOM et monde natal ; sources exactes décodées, absence de supports historiques supplémentaires et aucun PNG natif coupé par le cadre. |
| [Revue visuelle des canons](../production/user-variants-20261205/final-weapon-browser-delivery/visual-review.json) | **15 captures examinées** ; attaches, lisibilité du visage et orientation des bouches vérifiées en pose immobile. Aucun défaut bloquant observé dans ce périmètre. |
| [Correction locale des mains](../production/user-variants-20261205/final-body-segmentation-review.json) | Les bords de cuisse ne sont plus attribués aux mains Elite/Ancient ; composantes principales des mains inchangées, aucune suppression de pixel source, reconstruction exacte. |

Les neuf scénarios navigateur couvrent l’admission des personnages, les poses, le composant natif du monde natal, la sauvegarde/recharge, le retrait du masque, le mélange de pièces, l’arme native équipée, le comparateur et le repli après panne volontaire d’image. Le contrôle des poses vérifie la présence et la composition des pièces dans les deux rendus ; il ne constitue pas une comparaison pixel à pixel ni une certification artistique.

### Historique des diagnostics conservés

| Contrôle observé | Résultat et portée |
|---|---|
| Constructeur de l’agrégation à 820 pièces | 29 variantes ; reconstruction RGBA maximale 0 pour les 29 sous-couches nettoyées. |
| Suite combinée avant le dernier raccord d’initialisation du masque | 60 tests réussis, aucune erreur ; sélection, sauvegarde, armes, tirs, déblocages et anatomie historique. |
| Tests ciblés avec initialisation du masque et gants | 14 tests propres aux variantes réussis. Catalogue synthétique, sans certification artistique. |
| [`browser-final/verification.json`](../production/user-variants-20261205/browser-final/verification.json) | Chromium 153.0.8010.0 ; 29 presets et 29 images complètes chargés ; 820 pièces ; 60 combinaisons de poses/orientation sur cinq personnages ; 8 scénarios réussis ; zéro erreur React ni fichier manquant. |
| [`browser-wide-joints/verification.json`](../production/user-variants-20261205/browser-wide-joints/verification.json) | Revue ciblée de ref10 après recentrage des genoux/chevilles : six poses dans les deux orientations. |
| [`browser-joint-caps-tight/joint-source-reconstruction.json`](../production/user-variants-20261205/browser-joint-caps-tight/joint-source-reconstruction.json) | Ref07 et ref19 : reconstruction RGBA maximale 0, aucun pixel semi-transparent dupliqué par les caps. |

Les répertoires `browser/`, `browser-joint-caps/`, `browser-joint-caps-tight/` et `browser-wide-joints/` conservent les étapes de diagnostic. Les noms et les statuts de leurs rapports décrivent leurs passages respectifs ; une ancienne capture n’est pas une preuve de l’état final après une correction ultérieure.

`browser-delivery/`, `final-runtime/`, `final-runtime-caster-mount/`, `final-arsenal/`, `final-weapon-browser/` et `final-weapon-browser-mounted/` décrivent également des états intermédiaires de cette reprise. Les preuves finales retenues sont celles liées dans le tableau de livraison ci-dessus. Les anciens passages réussis ne sont pas additionnés aux 131 et 19 tests finaux.

Les six poses examinées sont `idle`, `run`, `jump`, `fall`, `climb` et `extract`, dans les deux orientations. Le test de panne bloque volontairement le PNG du torse, exige un repli historique réellement décodé et vérifie que la sélection reste sauvegardée. L’essai d’arme exige la source PNG exacte du modèle choisi.

La fixture contrôle les composants de production, la composition et la persistance. Elle n’est pas une chasse complète jouée jusqu’à son terme. Les tests natifs vérifient séparément les chemins de rendu, munitions, coûts et origines de tir. Aucun succès de build Next global, déploiement de production, test de performance ou parcours de campagne complet n’est affirmé dans ce document.

Les preuves historiques décrivent les états antérieurs à la livraison finale. Elles restent disponibles pour comprendre les corrections, sans être comptées de nouveau dans les résultats finaux.


## Corrections de la reprise finale

- **Monde natal réel :** le composant natif ignorait jusque-là `userVariant`. Les trois scènes principales partagent maintenant le rendu, les pièces, le masque et les modèles d’armes sauvegardés.
- **Tirs et visée :** le projectile part de la bouche du canon natif effectivement dessiné. Les quinze nouveaux canons ont été inspectés, les profils tournés vers la gauche réfléchis à la registration, et quatre angles projetés recalés. Le pistolet ref06 conserve la poignée vers le bas. La vue frontale du module Phantom ne permet pas de démontrer son axe latéral : son raccord demeure une adaptation signalée.
- **Support des canons :** les assemblages natifs possèdent leur propre embase. Les supports historiques superposés sont supprimés pour ces modèles ; leur base suit l’épaule côté tir, tandis que le canon conserve son orientation de visée. Le dessin DOM, le Canvas et la bouche du tir partagent la même transformation. La couche dorsale garde le visage et l’armure au premier plan.
- **Pantalon ref09 :** ajout du vêtement noir visible dans les états équipés de la référence, réparti en cinq calques retirables ; ceinture et armures restent indépendantes. Le demi-casque ouvert est bien visible dans la case inférieure droite de la source.
- **Dreadlocks ref19 :** ouvertures faciales redessinées sur les variantes concernées pour garder le visage lisible et supprimer le raccord horizontal au cou. Sources précédentes conservées.
- **Chef de clan :** remplacement du support à crâne unique par quatre trophées sur quatre hampes, placés de part et d’autre de la tête.
- **Découpe des mains Elite et Ancient :** des bords de cuisse entraient dans la région de découpe des mains et devenaient des traits détachés en saut. La frontière locale est corrigée : ces pixels suivent les cuisses, aucun pixel source n’est supprimé, et la reconstruction des corps reste exacte.
- **Reconstruction de l’arsenal :** le générateur officiel lit aussi les sources compilées des variantes. Il refuse une reconstruction qui effacerait les armes installées faute de sources ; le contrôle CI charge ces fichiers. Les 42 entrées et 61 images historiques de LOT14 sont conservées à l’identique.
- **Base LOT15 :** les 43 entrées et 62 images historiques de cette nouvelle base sont également préservées à l’identique. Le catalogue combiné contient maintenant 92 entrées et 111 images, dont les 49 armes des variantes. Le grand canon ref10 conserve sa taille de 127 unités de rig ; son aperçu utilise le cadrage d’inspection au lieu de modifier son échelle dans le jeu.

Les PNG natifs des personnages et des armes restent exportés individuellement. Les armes sont des modèles associés à des familles existantes : sélectionner un personnage complet ne débloque pas son armement et ne change pas les statistiques. L’apparence entière affichée dans le comparateur est la composition des pièces corporelles et d’équipement ; les armes sont visibles lorsqu’elles sont équipées dans l’arsenal.

## Limites artistiques et de modularité

- Les références ne décrivent pas systématiquement les revers, les articulations couvertes, le dos, les pieds ou l’arme entière. Les zones absentes restent reconstituées et signalées dans l’inventaire et les layouts.
- Le rendu repose sur un rig 2D frontal partagé. Il ne fournit pas de vrais profils, de dos animé, de volume 3D, de rotation complète ni de mouvements distincts fidèles à chaque personnage. Les vues frontales peuvent superposer les jambes en course ; certains genoux restent épais dans les flexions extrêmes.
- Les chevauchements ont corrigé les grands trous et triangles observés aux articulations. Ils ne garantissent pas une anatomie parfaite dans toute pose possible. Les captures Canvas techniques gardent un cadre de rig 256 × 384 : une pose très écartée peut dépasser cette capture. La caméra d’inspection DOM de LOT15 englobe les pièces transformées et évite cette découpe dans ses aperçus.
- La modularité suit les pièces réellement disponibles. Des résilles, trophées, sangles, petites plaques, émetteurs, gants intégrés ou portions de peau peuvent rester groupés à leur support immédiat. Certains corps gardent un pagne ou des protections de sous-couche ; retirer l’équipement superposé ne reconstitue pas ce qui n’a pas été dessiné séparément.
- Certains pieds d’armure comprennent des orteils dessinés, et certaines résilles comportent une surface de peau dans les mailles. Ce sont des limites du matériel source généré, consignées lors de la revue.
- La cohérence de direction artistique reste à apprécier. La référence 01 conserve notamment un traitement plus encré que d’autres silhouettes. Une reconstruction techniquement complète ne certifie pas la cohérence de toutes les gravures, couleurs, matériaux ou proportions.

Le statut `generated-unvalidated` et les notes de fidélité doivent rester visibles tant qu’une revue artistique explicite n’a pas validé chaque variante et ses pièces.
