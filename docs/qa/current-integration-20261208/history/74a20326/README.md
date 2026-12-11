# Inventaire courant — accès développeur du 10 décembre 2026

L’inventaire courant reprend les **octets complets produits par le générateur
officiel** sur `74a2032654278ad877e38f68ececc9d2a208ab14`, arbre
`451cb3402f82044b38a07d0bb56f9fd7b04e70b7`. Cette mise à jour décrit les onze
sources de la PR #313 qui ont changé ou ont été ajoutées. Elle ne modifie aucun
générateur, aucune déclaration d’entrées, aucun test ni aucun workflow.

## Production officielle et revue

- [Exécution Ship interior 48504186288](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48504186288),
  job `149005737455`, sur la source exacte ci-dessus.
- Le programme `scripts/snapshot-runtime-v113.mjs --write` a produit le JSON de
  **1 297 106 octets**, SHA-256
  `2d10352a02539aeb35fea216161bb529939f769fc4877fce98263724987748de`.
- L’artefact officiel `16383911463`, conservé dans
  `official-artifact-74a20326.zip`, contient ce fichier intégral : **351 748
  octets**, SHA-256
  `00d191bc374fe114b73b60c5be5f762acef8c6be3bf9f7f19b09073722468399`.
- L’inventaire contient **6 691 entrées**, soit **2 760 878 091 octets**
  inventoriés : **5 ajouts, 6 modifications, aucun retrait**. Les **6 680 autres
  lignes et objets Git** sont identiques, dont les **1 796 entrées publiques**.
- La revue de préparation et la revue indépendante recalculent les onze
  empreintes depuis les vrais contenus dont les objets Git correspondent à la
  source publiée. La revue indépendante vérifie aussi les métadonnées et le
  journal directement sur GitHub.

Le ZIP ne contient aucun reçu de génération. `runtime-generator-receipt.json`
est donc explicitement **dérivé du journal officiel et du ZIP téléchargé**, avec
la fonction existante de reçu borné. Il conserve son statut
`CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review`. La décision
documentaire ultérieure figure uniquement dans `admission.json` ; le reçu
décrivant la génération n’a pas été réétiqueté.

## Contrôle du gel et état du job

Le `--write` a réussi. Le `--check` exécuté juste après a recalculé **exactement
les mêmes octets**, puis a correctement refusé le précédent inventaire engagé,
encore au SHA-256 `4c88f56e…`. Le job garde donc son résultat **failure**, le
contrôle son **code 1**, et les étapes de build et navigateur leur état
**skipped**. Les journaux bruts et les revues conservent cette distinction.

Cette mise à jour place le JSON officiel revu à l’emplacement comparé par les
gates. La reproduction sur le **commit documentaire correctif** doit encore
passer ; elle ne se déduit pas d’un faux résultat vert du job antérieur. Les
sources de jeu et le générateur gardent leurs octets de `74a20326`, et tout ce
dossier d’admission est exclu des entrées afin d’éviter une autoréférence.

Commandes officielles observées sur la source de génération :

```sh
node scripts/snapshot-runtime-v113.mjs --write outputs/qa-ship-interior-25d/runtime-inputs.json
node scripts/snapshot-runtime-v113.mjs --check docs/qa/current-integration-20261208/runtime-inputs.json
```

Le même `--check`, inchangé, doit être exécuté par CI après publication du
correctif documentaire. Il n’a pas été rejoué localement sur le checkout sparse,
qui ne matérialise pas les 2,76 Go d’entrées natives ; aucune entrée fictive ni
lecture substituée n’a été utilisée.

## Conservation

Les **40 fichiers directs de l’admission précédente** sont conservés octet pour
octet dans `history/daca980d/`, avec leurs tailles, SHA-256 et objets Git dans
`previous-admission-archive.json`. Les archives plus anciennes, les preuves
`post-admission-v274/` et l’inventaire historique du 3 novembre restent
inchangés. Les anciens artefacts nommés par leur source qui restent à la racine
conservent leur portée historique ; les preuves de cette admission sont
énumérées dans son propre document.

## Portée

L’admission vérifie l’identité de l’inventaire V113 déclaré et sa correspondance
avec les sources publiées. Elle ne qualifie ni une chasse complète, ni le build,
ni un déploiement, ni la fidélité artistique. Les résultats des suites et des
parcours navigateur restent des preuves séparées, liées à leur SHA d’exécution.
