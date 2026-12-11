# Admission courante — Réserve V8

L’inventaire courant est le JSON officiel exact de **7 103 entrées**, blob `94daa058531c8e9e49ba0531da5d844f5d06b331`, SHA-256 `300fa98fe638680702a7dd7ddd4b625a441a05a0ad267ef27bd102ad633a3a1c`. Il décrit 2 861 187 078 octets logiques. La comparaison à l’admission précédente donne 412 ajouts, 34 modifications et aucun retrait.

La source locale qualifiée `5654cc1222b6d64a5d43d12d8906facbfd021d53` est publiée sous `1a7567e47d121e011209b2cc1c13e927fc717739` avec le même arbre. [publication-recovery.json](publication-recovery.json) conserve les trois correspondances. Les reçus historiques gardent leur source initiale.

## Dossiers à lire

- [Décision d’admission](admission.json), séparée du reçu de production.
- [Reçu brut exact du programme officiel](runtime-generator-receipt.json), qui garde `CANDIDATE_GENERATED_NOT_ADMITTED` et ne revendique aucun numéro de workflow.
- [Journal final original](local-production-5654cc12.log), [journal du générateur](runtime-generator.log), [reproduction originale](runtime-reproduction.log) et [contrôle du chemin admis](admitted-inventory-check.log).
- [Matérialisation originale récupérée](materialization-5654cc12.json) et [contrôle des sources](current-source-check-5654cc12.log).
- [Revue indépendante de récupération](recovery-independent-review.json) et [relecture du dossier récupéré](recovery-root-review.json).
- [684 assertions et 76 captures historiques](../reserve-continuation-v8-20261210/README.md).
- [Archive exacte de l’admission précédente](previous-admission-archive.json).

La panne du poste a interrompu la publication. Les objets de code et les preuves essentielles ont été récupérés par leurs identités. L’inventaire, le reçu brut, les journaux et la matérialisation correspondent à leurs SHA d’origine ; les captures sont conservées sans retouche dans les segments du ZIP original. Les textes et revues de récupération sont nouveaux et déclarent leur portée. Les anciennes revues encore présentes à la racine ou dans l’historique gardent leur source précédente et ne deviennent pas des résultats V8.

La relecture de reprise vérifie l’identité distante et la couverture déclarée ; elle ne revendique pas une nouvelle matérialisation de tous les fichiers, une réexécution du générateur, du navigateur, une validation humaine 1:1 ou une campagne intégrale. Les barrières restent inchangées et les contrôles GitHub doivent se terminer sur la tête publiée. Aucune fusion ni mise en production n’est attestée par cette admission.
