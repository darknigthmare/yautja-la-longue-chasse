# Preuves officielles — source planétaire V3

Source : `8b231da0f4eb6768df0185f0a6de7b266b076617`.

- [Archive officielle](official-artifact-8b231da0.zip) et [extraction](artifact-extraction.json).
- [Candidat exact](runtime-inputs.candidate.json), [comparaison](candidate-byte-comparison.json).
- [Journal officiel complet](official-job-149615224289.log), [génération](official-generation.excerpt.log) et [refus historique](official-check.excerpt.log).
- [Revue root](root-review.json), [revue indépendante](independent-candidate-review.json) et [contrôle des sources](independent-source-review.json).
- [Reçu dérivé](derived-runtime-generator-receipt.json), conservé dans son état candidat.
- [Résultats CI de la source](ci-source/review-summary.json) et [liaisons aux sources](ci-source/source-binding-review.json).

Les scripts de revue conservent leurs chemins de session et leur contexte original.
Ils ne sont pas des générateurs d'inventaire. Le ZIP et le candidat n'ont pas été
réécrits. Les rapports et journaux CI sélectionnés sont copiés exactement depuis
les exports ou les artefacts vérifiés ; les grandes archives navigateur ne sont
pas dupliquées ici, et leurs identifiants, tailles et digests restent dans le bilan.

La génération réussie, l'échec du contrôle face à V2, les revues et l'admission
documentaire sont des événements distincts. La décision active est dans
[admission.json](../admission.json), puis le contrôle inchangé doit vérifier ce
nouveau commit.
