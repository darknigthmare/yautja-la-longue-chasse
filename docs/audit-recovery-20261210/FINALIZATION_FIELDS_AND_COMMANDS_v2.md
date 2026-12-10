# Remplissage final unique : identités et preuves requises

Ce document prépare la publication. Aucun des quatre livrables finaux n'est rendu, aucune ancienne preuve n'est remplacée et aucun fichier Library n'est modifié.

Utiliser FINAL_FACTS_SINGLE_INPUT_TEMPLATE_v2.json comme seul brouillon à remplir. Ses objets courants n'ont aucun SHA 374, 5ad ou 5aee prérempli. Les résultats 374 restent dans LATE_374_AND_DELIVERY_EVIDENCE_PLAN.json : 51/53 workflows, 68/70 jobs, deux échecs. Les anciennes preuves 19c et 8c demeurent distinctes.

## Champs nécessaires une seule fois

1. **Source et admission.** latestCandidate.sourceCommit désigne la nouvelle source du générateur ; tree, officialGeneratorRun, officialArtifact et independentReviews portent leurs valeurs observées. latestCandidate.admissionHead est la tête admise de PR311, pas le SHA du producteur. Le fichier d'admission référencé par sourceHeadsProvenance.admission doit être celui de cette tête.
2. **Qualification exacte.** finalQualification.sourceCommit et consolidation.currentAdmittedHead sont la même tête réellement testée. Renseigner le verdict, l'heure UTC, le reçu et les nombres définitifs de workflows et de jobs, avec leurs éventuels annulations/échecs. Aucun nombre 374 ne devient un nombre final.
3. **Fusion réelle.** finalMerge.mainCommit/mainTree/qualifiedHead, heure et reçu d'observation. qualifiedHead doit être la tête de qualification. Si MERGED est affirmé, les 37 ascendances sont vérifiées, mergedSourceCount vaut 37 et pendingSourceCount vaut 0. Le parent de la branche d'audit est ce main observé ; aucune nouvelle PR d'audit.
4. **Livraison effective.** Distinguer le commit livré sur Vercel, l'origine native canonique et le commit main. Les valeurs publicProduction décrivent le site réellement servi, pas uniquement la dernière tentative. Si aucune promotion nouvelle n'a eu lieu, l'indiquer explicitement et conserver l'identité de la production active. L'ancien aperçu source-light 5ad ne prouve pas le build après la modification audio.
5. **Nouveau build et service.** Le nouvel aperçu doit avoir ses propres reçus de build et de vérification. Pour une production autonome dont le SHA diffère de main, productionSourceIdentity lie deliveryCommit/nativeOriginCommit/mainCommit à qualifiedPreviewDeploymentId ; l'identité des entrées app/build est démontrée avec le nouveau producteur audio. Le smoke HTTP reste une preuve distincte des métadonnées Vercel et GitHub.
6. **Clinique et priorités.** latestMedicalObservation donne la vraie tête exécutée, le run/job et le niveau de preuve. Les trois nombres médicaux 47/19/12 d'un journal n'impliquent pas un nouveau rehash de 2 609 sources ou de trois captures. Mettre à jour les observations des priorités avec leurs vrais périmètres, sans changer les rangs, les prochains jalons, le lore ou les réserves artistiques.

Écrire les trois textes summary.consolidation, summary.qualification et summary.deployment à partir de ces faits. summary.clinical précise la source et le niveau de preuve réellement retenus. Finalization.allowExport et independentGeneratorReviewPassed ne deviennent vrais qu'après la revue des faits ; pendingFacts ne devient vide que lorsque ces points sont résolus.

## Compatibilité des reçus cliniques et du helper

Le générateur et le helper n'imposent aucun SHA 374 comme succès final. Ils vérifient les correspondances entre identités fournies et conservent qualification19c intact.

Le paramètre optionnel finalClinicalExecution attend un reçu complet : nodeTests.pass/fail/skipped, stationJourney, nativeHuntReturnJourney, sourceVerification, compteurs de reload et captures. Le reçu médical 374 est un reçu par journal, avec nodeTests entier et sans rehash de captures. Il ne satisfait volontairement pas ce contrat complet.

Pour un résultat final disponible seulement par journal, laisser finalClinicalExecution à null et utiliser une observation bornée de priorité 3 et latestMedicalObservation. Une preuve complète plus ancienne peut être conservée, nommée à son SHA et reliée au résultat récent sans prétendre à une nouvelle exécution ou à un nouveau rehash.

Le helper d'observation exige sourceCommit/sourceHead/source dans le reçu. Certains reçus 374 utilisent la clé head. Si ces reçus alimentent le helper, préparer un dérivé normalisé qui copie head vers sourceCommit avec lien, SHA-256 et identité du reçu original, sans l'écraser et sans inventer actualCheckout ou une vérification de captures. Le champ sourceBindingVerified doit désigner le lien réel à la source exécutée, avec sa portée explicite, jamais un contrôle d'octets non effectué. Si l'exécution retenue n'est pas la tête finale, relationToFinalHead doit être explicite et newFinalSourceExecutionClaimed reste faux.

## Exécution après les faits définitifs

1. Enregistrer le seul fichier rempli comme audit-recovery/final-merge-facts.json et relire ses textes et preuves.
2. Exécuter le helper revu, qui produit un overlay éditorial et son reçu, sans rendre les quatre fichiers :

    python3 publication-preparation/prepare-final-editorial-overlay.py \
      --base reconstructed-audit-prepared-data.json \
      --facts final-merge-facts.json \
      --generator build-audit-relay-v1.py \
      --proposal final-editorial-overlay.json \
      --receipt FINAL_EDITORIAL_OVERLAY_RECEIPT.json

3. Vérifier cet overlay et sa conservation de l'histoire, puis passer cet overlay au générateur :

    python3 build-audit-relay-v1.py \
      --base-workbook git-base/AUDIT_PRIORITES_YAUTJA_REPRISE2_20261209.xlsx \
      --base-report git-base/REPRISE_ENVOIS_GITHUB_2_20261209.md \
      --data reconstructed-audit-prepared-data.json \
      --merge-info final-editorial-overlay.json \
      --export \
      --output-dir final-output \
      --receipt final-verification-receipt.json

Ces commandes sont à exécuter depuis audit-recovery après remplissage ; elles ne l'ont pas été ici. Le reçu externe reste hors final-output pour éviter de confondre les quatre noms de livraison.

4. Vérifier les cinq feuilles historiques, les cinq formules et caches, les 90 liens, le nouvel onglet, ses rangs numériques et les preuves. Scanner les quatre sorties effectives et tous les fichiers destinés à Git pour les URL signées/identifiants d'accès.
5. Compléter tailles et SHA dans le manifeste, puis publier la branche d'audit avec parent main final. Les anciennes versions Library restent inchangées ; ces quatre fichiers sont de nouvelles versions de projet publiées sur GitHub.

## Limites qui demeurent

Aucune calibration de masque partagée certifiée, 18 routes Amengi hors des deux pilotes documentés, prothèses visuelles et effets d'arme par membre non qualifiés. Les valeurs sociales et coûts restent des règles du jeu. Jotun, Bionic et Stone Heart n'établissent pas une interdiction universelle des implants volontaires. Aucune revue technique ou réussite CI ne devient une certification artistique 1:1.
