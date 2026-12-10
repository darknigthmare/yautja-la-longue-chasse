# Audit du 10 décembre 2026

La **révision 2** corrige la provenance de l’exécution médicale dans les quatre rapports. Elle rattache les résultats au commit `113fd49e`, au run `48479631360`, au job `148923709024` et au reçu clinique 113 original. Les dix priorités et les résultats déjà observés restent inchangés.

- [Classeur corrigé](revision-2/AUDIT_PRIORITES_YAUTJA_RESULTAT_20261209.xlsx)
- [Rapport corrigé](revision-2/AUDIT_RESULTAT_REPRISE_20261209.md)
- [Données corrigées](revision-2/AUDIT_RESULTAT_REPRISE_20261209.json)
- [Vérification de l’export corrigé](revision-2/VERIFICATION_AUDIT_RESULTAT_20261209.json)

Les quatre fichiers directement dans ce dossier restent ceux publiés au commit `f5e70c2884ebc88cf7a4badb3cd155f3171ead3d`. Ils sont conservés sans modification pour l’historique. Leur bloc clinique courant mélangeait quatre champs issus de 19c avec les résultats 113 ; la révision 2 contient le rectificatif explicite.

La [note de correction et ses vérifications](../audit-recovery-20261210/clinical-provenance-rectification/README.md) explique la cause, le remplacement atomique de l’exécution et la résolution des reçus archivés par empreinte. Cette révision ne relance aucun test du jeu et n’étend aucune validation artistique.
