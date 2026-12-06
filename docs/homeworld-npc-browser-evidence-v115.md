# PNJ V115 : références de preuves navigateur

L'exporteur accepte `--browser-evidence <manifest.json>` après matérialisation locale des rapports Git. Il ne fait aucun accès réseau et ne modifie aucun rapport. Les PNG restent dans leur branche de preuve ; leurs URLs et SHA256 consignés par le rapport sont des références, sans prétendre les recalculer en l'absence des fichiers PNG locaux.

La génération conserve les six onglets existants. Les colonnes navigateur des acteurs et les lignes de l'onglet QA sont enrichies ; revue artistique humaine et fidélité canonique restent inchangées.

## Manifeste

```json
{
  "schemaVersion": 1,
  "reports": [
    {
      "id": "capital-initial",
      "format": "capital-v115",
      "localPath": "production/browser-evidence/capital-report.json",
      "sha256": "REPLACE_WITH_SHA256_OF_THE_EXACT_LOCAL_REPORT_BYTES",
      "sourceCommit": "209a3b19b5d4d30a3401668f9b8d60b5601fe642",
      "evidenceCommit": "01058e3e6e6ad1dbfc69aa53c14840222194607d",
      "gitPath": "outputs/qa-homeworld-capital-v115/report.json",
      "sourceUrl": "https://github.com/darknigthmare/yautja-la-longue-chasse/blob/01058e3e6e6ad1dbfc69aa53c14840222194607d/outputs/qa-homeworld-capital-v115/report.json"
    },
    {
      "id": "villages-initial",
      "format": "villages-v115",
      "localPath": "production/browser-evidence/villages-result.json",
      "sha256": "REPLACE_WITH_SHA256_OF_THE_EXACT_LOCAL_REPORT_BYTES",
      "sourceCommit": "209a3b19b5d4d30a3401668f9b8d60b5601fe642",
      "evidenceCommit": "f8e78a9ee133a458d8535adeae9ad49f7511e327",
      "gitPath": "outputs/qa-homeworld-npcs-v115-20261202/result.json",
      "sourceUrl": "https://github.com/darknigthmare/yautja-la-longue-chasse/blob/f8e78a9ee133a458d8535adeae9ad49f7511e327/outputs/qa-homeworld-npcs-v115-20261202/result.json"
    }
  ]
}
```

Les deux empreintes du modèle doivent être remplacées par le SHA256 des octets matérialisés. Les champs désignent deux commits distincts : `sourceCommit` est le produit testé ; `evidenceCommit` contient le rapport publié. Une URL avec une branche mutable ou une empreinte incorrecte est refusée. Les chemins locaux doivent rester dans le dépôt. Chaque rapport doit enregistrer des sources produit identiques avant/après son exécution.

```sh
node scripts/export-homeworld-npc-casting-v115.mjs --require-mounted --browser-evidence production/browser-evidence/manifest.json --output production/INTEGRATION_PNJ_20261202.json
python scripts/build-homeworld-npc-workbook-v115.py --input production/INTEGRATION_PNJ_20261202.json
python scripts/build-homeworld-npc-workbook-v115.py --input production/INTEGRATION_PNJ_20261202.json --check
```

Sans cette option, le comportement antérieur est conservé.

## Conditions par scénario

Pour les villages, l'adaptateur exige l'identité explicite du scénario, sa fixture, son statut `PASS_BEHAVIORAL_NATIVE_DEVELOPMENT`, tous ses checks PASS et aucune erreur inattendue correspondante. Une capture `native-body` et une capture `service-dialogue` ou `trade-completed` doivent être consignées avec SHA256, taille, sourceCommit, `CAPTURED_UNREVIEWED_ART` et `PASS_DOM_STABILITY`. L'identité doit être présente avant/après capture ; la pose native doit rester stable. Le couple `(npcId,src)` rejoint les métadonnées natives et la source enregistrée actuelle, empreinte comprise.

Cette jointure évite d'écraser la source du chef des Braises par celle du héraut de repli : les deux apparaissent pour le même identifiant dans les preuves. `PASS_DECLARED_FAULT` ne prouve que le scénario de panne et son image de repli. Il ne qualifie jamais à lui seul l'apparence normale du clan.

Pour la capitale, chaque identité exige sa fixture, son observation avant/après stable, ses deux captures et au moins huit checks propres réussis, dont peinture, proportions, approche et conversation. Les contrôles globaux du pilote et ses listes d'erreurs doivent également être valides. Un PASS du rapport ne remplace jamais ces contrôles par identité.

Le statut global du rapport est conservé dans QA. Un rapport villages globalement FAIL peut contenir des scénarios individuellement terminés, sans qualifier les scénarios échoués. Les preuves restent limitées à leurs commits et checkpoints de développement : ni certification de la révision courante, ni campagne entièrement parcourue, ni production, ni appareil mobile physique.

## Reprises explicites

Une nouvelle entrée peut déclarer `"supersedes": ["villages-initial"]`. Seuls les couples identiques `npcId + scenario` présents dans le nouveau rapport remplacent leur état antérieur. Les anciennes lignes restent visibles comme `superseded`, avec leur statut initial et leur commit. Une réussite concernant un autre scénario ne clôture pas l'échec initial ; une reprise encore incomplète reste pending.

Avec les deux rapports initiaux cités, la couverture attendue est de 47 nouveaux PNJ réussis sur 50, plus quatre anciens postes. Les huit cas tactiles répètent huit identités déjà testées. Restent pending jusqu'à une reprise valide :

- `pillar-jungle:service:forge`
- `luminous-marshes:service:archive`
- `thermal-caves:service:forge`

Les champs `browserQaSourceCommits`, URLs de rapports/captures, SHA256 et scénarios gardent cette provenance dans le classeur et le CSV. Le traitement ne change jamais `humanArtReview` ou `canonicalFidelity`.

Contrats de validation fournis dans `tests/homeworld-npc-browser-evidence-v115.test.mjs`. Aucun essai ni workflow n'a été lancé lors de la préparation de ce lot.
