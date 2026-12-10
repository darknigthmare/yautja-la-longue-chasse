# Cavalier biomécanique — tronc monté en trois quarts

Lot du 6 décembre 2026, propriétaire `series02-biomech-rider`, préparé sur la base `6233a9b`.

**Statut artistique : `generated-unvalidated`.** Les trois nouveaux masters et les huit exports sont des candidats examinés visuellement et mesurés. Les contrôles techniques ne constituent pas une validation humaine de fidélité 1:1 de tous les volumes reconstruits.

## Résultat et méthode

Le cavalier existant avait une tête et un torse presque frontaux alors que sa monture et son étude montée étaient en trois quarts. Ce lot fournit un gabarit debout en low-A, orienté vers la droite en trois quarts, puis sa version équipée au même point de vue. La pose assise est calculée par le renderer à partir de ce gabarit neutre.

L’anatomie n’est pas repeinte dans l’export : la tête, le torse et le bassin sont découpés directement dans le nouveau master anatomique. Les polygones conservent exactement les pixels RGBA du master à l’intérieur de leurs limites et rendent l’extérieur transparent. Le bassin conserve son pagne central et s’arrête aux attaches de hanches ; aucun long segment de jambe figé n’est ajouté au tronc.

Les deux épaulières viennent directement du master équipé. Les dreads, le harnais creux et la ceinture avec les pans de protection nécessitaient une isolation avec reconstruction des surfaces cachées. Ils viennent d’une planche générée à partir du master équipé, puis sont enregistrés avec une échelle uniforme par pièce. Le harnais contient de vrais espaces transparents : la peau visible dans ces ouvertures vient du gabarit anatomique.

Les pixels du master équipé ne sont pas strictement identiques à ceux de la base dans toutes les zones de peau, malgré l’alignement de la pose. C’est pourquoi les trois coupes anatomiques utilisent exclusivement `base-low-a-v1.png`. Les coupes des équipements ne servent pas à remplacer l’anatomie.

## Sources conservées

Le manifeste [source-provenance.json](source-provenance.json) conserve dimensions, chemins et SHA-256 des six références historiques examinées :

- Photo d’origine en trois quarts : `production/user-variants-series02/source/97326b26b90e0ace3653e8ff3de516f7.webp`.
- Base anatomique historique : `public/assets/user-variants/series02-biomech-rider/body-source.png`.
- Master équipé historique : `public/assets/user-variants/series02-biomech-rider/equipped-source.png`.
- Assemblage historique : `public/assets/user-variants/series02-biomech-rider/full.png`.
- Étude montée : `public/assets/user-variants/series02-biomech-rider/mount-study.png`.
- Première image du repos de la monture : `public/assets/user-variants/series02-biomech-rider/mount-animations/idle/frame-01.png`.

Aucune de ces références n’a été écrasée. L’export vérifie leurs empreintes à chaque exécution.

## Générations et découpe

Le journal [generation-events.json](generation-events.json) identifie les trois appels réussis au générateur intégré, leurs prompts exacts et leurs empreintes. Les fichiers bruts restent inchangés.

| Brut | Dimensions | Usage dans le lot |
| --- | --- | --- |
| `raw/base-low-a-v1.png` | 1024 × 1536 | Trois coupes anatomiques directes et mesure des points d’attache. |
| `raw/equipped-low-a-v1.png` | 1024 × 1536 | Référence d’ajustement des cinq équipements ; deux épaulières extraites directement. |
| `raw/equipment-cutouts-v1.png` | 1536 × 1024 | Dreads, harnais et ceinture isolés ; les deux épaulières de cette planche sont conservées dans le brut mais ne sont pas utilisées. |

Les prompts sont conservés dans `prompts/`. Aucun dessin par script, extension de texture, remplissage, étirement indépendant des axes ou reconstruction par code n’est utilisé. Les exports sont des crops et des masques de découpe autorisés ; leurs fichiers n’ont pas été rééchantillonnés.

| Slot / suffixe de `sourcePartId` | Origine des pixels | Statut des surfaces cachées |
| --- | --- | --- |
| `head` | Base low-A, polygone puis crop | Pixels visibles directs. |
| `torso` | Base low-A, polygone puis crop | Pixels visibles directs. |
| `pelvis` | Base low-A, polygone puis crop | Pixels visibles directs. |
| `shoulder-back` | Master équipé, polygone puis crop | Épaulière bronze d’origine propriétaire. |
| `shoulder-front` | Master équipé, polygone puis crop | Épaulière rouge sombre d’origine propriétaire. |
| `dreads` | Cellule 0 de la planche d’isolation | Reconstruction générée ; cavité de la couronne transparente. |
| `chest` | Cellule 1 de la planche d’isolation | Reconstruction générée ; ouvertures du harnais transparentes. |
| `belt` | Cellule 2 de la planche d’isolation | Reconstruction générée ; ceinture, protections des hanches et pagne rouge réunis comme dans le slot historique. |

## Registration

La taille demandée au générateur était quatre fois le repère du jeu. Le dessin livré n’occupant pas exactement les guides demandés, les attaches ont été mesurées dans l’image et une seule transformation globale a été appliquée :

```text
pointRig = pointMaster × 0.235 + (1.1, 9.64)
```

Le bassin source `(540, 716)` est ainsi enregistré exactement sur `(128, 177.9)`. Le même point est utilisé pour le tronc. La translation n’altère ni les proportions du dessin ni les longueurs des segments du squelette du jeu.

| Attache | Pixels du master | Coordonnées du rig 256 × 384 |
| --- | --- | --- |
| Bassin et tronc | 540 ; 716 | 128 ; 177.9 |
| Cou / tête | 531 ; 330 | 125.885 ; 87.19 |
| Épaule arrière | 379 ; 402 | 90.165 ; 104.11 |
| Coude arrière | 300 ; 563 | 71.6 ; 141.945 |
| Épaule avant | 611 ; 410 | 144.685 ; 105.99 |
| Coude avant | 670 ; 585 | 158.55 ; 147.115 |
| Hanche arrière | 452 ; 787 | 107.32 ; 194.585 |
| Hanche avant | 592 ; 788 | 140.22 ; 194.82 |

Les poignets, genoux et chevilles sont aussi enregistrés dans [registration.json](registration.json), pour la revue. Les bras, jambes, mains en prise et bottes du jeu restent les pièces existantes. Le renderer conserve leurs longueurs ainsi que les contacts des mains et des pieds ; les attaches mesurées servent au raccord du tronc et à l’orientation des épaulières.

Les trois équipements isolés sont ajustés sans déformer leur rapport largeur/hauteur : dreads `310/363`, harnais `234/301`, ceinture `316/332` de l’échelle de leur cellule vers le master. L’échelle globale `0.235` est appliquée ensuite à toutes les pièces. Les placements définitifs, dimensions PNG et empreintes sont dans [profile.json](profile.json).

## Contrat runtime

Le fragment décrit le profil `biomech-mounted-three-quarter`, propriétaire `series02-biomech-rider`, orientation source `right`. Chaque pièce porte son identifiant historique exact `series02-biomech-rider-{slot}`. Les PNG se trouvent dans `public/assets/mounted-body-profiles/series02-biomech-rider/`.

L’intégration est atomique : huit pièces et données de registration complètes sont requises. Une pièce critique empruntée sans homologue compatible en trois quarts, notamment un masque Falmer ajouté, conserve le rendu frontal existant pour l’ensemble du personnage et préserve la sélection. Le fichier agrégé `app/game/data/mountedHunterBodyProfiles.json` et les contrôles du renderer sont gérés séparément du présent export artistique.

## Vérification de l’alpha et des pixels

[technical-check.json](technical-check.json) contient les résultats reproductibles de l’export : huit pièces non vides, conservation des pixels source, empreintes des six références historiques et des trois bruts, registration uniforme et contrôle de transparence.

- Bord des cinq coupes directes : alpha maximal **0/255**.
- Bord des dreads et du harnais : alpha maximal **2/255** ; ceinture **1/255**.
- Vide central de la couronne des dreads : **6 050 pixels**, alpha maximal **1/255**.
- Ouverture centrale du harnais : **2 250 pixels**, alpha maximal **1/255**.
- Ouvertures latérales du harnais : **800 + 540 pixels**, alpha maximal **3/255** et **1/255**.
- Aucun pixel des zones de vide mesurées ne dépasse **8/255**. L’export ne nettoie ni ne repeint ces pixels.

Les couleurs RGB éventuellement présentes sous un alpha nul ne créent pas un rectangle opaque. Les captures Chrome sur fond clair et sombre montrent la composition réelle et permettent de contrôler le contour, les ouvertures et les raccords :

- [Masters enregistrés, fond sombre](review/master-registration-dark.png).
- [Masters enregistrés, fond clair](review/master-registration-light.png).
- [Huit coupes, fond sombre](review/eight-cutouts-dark.png).
- [Huit coupes, fond clair](review/eight-cutouts-light.png).
- [Rapport navigateur des masters](review/master-review-report.json) : huit images chargées, aucune erreur et aucune ressource manquante.

Une revue ponctuelle du vrai renderer a ensuite comparé le même cavalier, la même monture et la même caméra, avant et après le profil :

- [Comparaison portée](review/removed-equipment-smoke/biomech-idle-right-cannon-before-after.png).
- [Harnais, ceinture et épaulières retirés](review/removed-equipment-smoke/biomech-removed-equipment-before-after.png).
- [Rapport limité à cette revue artistique](review/removed-equipment-smoke/art-review-report.json).

Le bras proche existant couvre la limite de la coupe du torse : aucun vide à l’épaule n’est visible après retrait de l’équipement. Le cou et le bassin restent continus. Les premières captures d’attaque et de réaction au choc ont également été examinées pour les raccords du gabarit. La préférence visuelle pour l’autre branche du coude éloigné concerne la géométrie runtime, sans modification de ces fichiers artistiques.

Cette revue ponctuelle ne remplace pas la suite complète des animations. Les preuves portées sur toutes les actions, les deux directions et les comportements de repli sont produites par le lot d’intégration de perspective, séparément. Les huit PNG, les trois bruts, les prompts, la recette et la provenance sont figés pour cette intégration ; leurs empreintes sont conservées dans `art-freeze.json`.

## Reproduction

Depuis la racine du dépôt :

```bash
python scripts/export-biomech-mounted-profile.py
python scripts/export-biomech-mounted-profile.py --check
USER_VARIANTS_BROWSER_PROVIDER=/workspace/scratch/yautja-native-mounts-20261206/browser-tools/node_modules/@sparticuz/chromium/build/index.js node scripts/qa-biomech-profile-masters.mjs
```

La première commande reconstruit uniquement les huit PNG et deux fichiers JSON dérivés à partir des bruts gelés et de la recette. `--check` vérifie que les dix sorties sont identiques octet pour octet. La revue navigateur ne modifie aucun fichier runtime.
