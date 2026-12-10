# Rectification de la provenance clinique

L’export publié au commit `f5e70c2884ebc88cf7a4badb3cd155f3171ead3d` contenait un mélange de deux exécutions dans `clinical.currentVerifiedExecution`. Le `source`, le `runId` et les compteurs correspondaient à 113, mais le libellé, `actualCheckoutCommit`, `jobId` et `receipt` restaient ceux de 19c.

Le générateur V1 fusionnait les dictionnaires récursivement. L’overlay clinique 113 ne fournissait pas ces quatre champs et la fusion conservait donc les anciennes valeurs. Les compteurs et la conservation structurelle du classeur avaient été contrôlés ; ce défaut de provenance n’avait pas été détecté par la revue publiée.

## Données corrigées

| Champ | Exécution réellement consignée |
| --- | --- |
| Source et checkout | `113fd49ef7154a796a44e48d518799c0e2e1127f` |
| Run | `48479631360` |
| Job | `148923709024` |
| Reçu | `final-closure/CLINICAL_113_FINAL_RECEIPT.json` |
| SHA-256 du reçu | `011b2a69fadf082e7b885ba52faac105f45a50535632908c6e4bad86c31bb877` |
| Résultats conservés | 47 tests, 19 contrôles vaisseau/clan, 12 contrôles blessure–retour–soins–rechargement |
| Vérification des sources consignée | 2 609 entrées, 65 783 145 octets, trois captures |

Ces valeurs proviennent du reçu déjà publié. Cette rectification ne relance aucun parcours et n’apporte aucune nouvelle qualification du jeu, de ses illustrations ou de la production. Les limites de l’exécution 113 restent reproduites intégralement.

Les chemins `/vercel/sandbox/...` restent les chemins historiques de collecte. Le helper V3 retrouve leurs copies publiques par SHA-256 sous `docs/audit-recovery-20261210`, vérifie les octets et conserve une table de correspondance. Aucun reçu ancien n’est renommé ou réécrit.

## Correctif du générateur

- `build-audit-relay-v2.py` remplace atomiquement `clinical.currentVerifiedExecution`. Une exécution n’est plus complétée avec des champs provenant de la précédente.
- `prepare-final-editorial-overlay-v3.py` construit le bloc entier depuis le reçu clinique original et sa correspondance de schéma. Les identités source, checkout, run, job et artefact, les compteurs et les limites doivent concorder.
- Le générateur vérifie aussi l’accord avec `latestMedicalObservation`. Un ancien champ supplémentaire ou une identité contradictoire provoque un refus.
- Le JSON conserve le bloc erroné dans `history.supersededMixedClinicalRecord`, explicitement qualifié de mélange documentaire et non d’exécution. La qualification 19c et `history.previousClinicalExecutionBeforeFinal` restent inchangés.
- Le rectificatif est inclus dans le JSON, le Markdown, l’onglet de résultat du classeur et le reçu de vérification. Les dix priorités et leurs textes restent inchangés par rapport à l’export f5e70.

Une incompatibilité de lecture a également été isolée : le lecteur System.IO.Packaging utilisé par artifact-tool refusait `[Content_Types].xml` avec un préfixe `ns0`. Le générateur V2 sérialise uniquement cette partie avec le namespace par défaut. Les déclarations de type ne changent pas. Une copie ainsi normalisée de l’ancien classeur a pu être importée et rendue ; cela ne constitue pas un contrôle dans Excel natif.

## Vérification ciblée

Exécuter depuis la racine du dépôt :

```bash
python3 docs/audit-recovery-20261210/test-audit-clinical-provenance-v2.py
```

Les dix tests reproduisent le mélange historique et contrôlent les refus de données incohérentes, la résolution des reçus, la revue du générateur et la conservation des cinq feuilles. Le test d’intégration lit les quatre objets de l’ancienne publication au commit f5e70 ; il ne prend pas l’export corrigé comme référence de sa propre réussite.

Le paramètre `--previous-audit` du helper doit désigner le JSON de cette ancienne publication, accompagné des trois autres fichiers dans le même dossier. Les quatre originaux restent disponibles dans `docs/audit-final-20261210/` ; la correction est exportée séparément dans `docs/audit-final-20261210/revision-2/`.

L’overlay V3 et le reçu de contrôle structurel sont conservés dans ce dossier. Le mode `--check-only` du générateur ne livre aucun des quatre rapports. Le mode `--export` exige un nouveau reçu de revue indépendante portant sur les SHA-256 exacts du générateur V2 et du helper V3. L’ancienne revue V1 n’est pas réutilisée comme approbation du correctif.

L’export part toujours des fichiers de référence `docs/audit-global-20261209/AUDIT_PRIORITES_YAUTJA_REPRISE2_20261209.xlsx` et `REPRISE_ENVOIS_GITHUB_2_20261209.md`, du modèle `prepared-data-20261210.json` et de l’overlay corrigé. Les cinq feuilles, les cinq formules et leurs valeurs mémorisées, les 90 liens historiques et le Markdown initial annexé sont conservés. Les contrôles ZIP/XML, la lecture artifact-tool et une ouverture Excel native restent des vérifications distinctes.

Les scripts et tous les reçus de la version précédente restent disponibles à leur chemin d’origine. Les quatre fichiers antérieurs sont aussi accessibles au commit de publication f5e70.

## Résultat de la révision 2

La revue indépendante du générateur et du helper est enregistrée dans `INDEPENDENT_GENERATOR_OVERLAY_REVIEW.json`. Les dix tests ont également été relancés par le relecteur. L’export des quatre fichiers est attesté par `FINAL_EXPORT_VERIFICATION_V2.json`.

`verify-exported-revision-v2.py` relit les fichiers écrits sans importer le générateur. Son reçu `EXPORTED_REVISION_V2_READBACK.json` confirme l’accord des identités cliniques entre le JSON, le Markdown et le classeur, les dix priorités inchangées, ainsi que la conservation des cinq feuilles, des cinq formules, des 90 liens historiques et des quatre fichiers de publication précédents. Le nouveau XLSX est importable directement dans artifact-tool. Les contrôles d’ordre XML et de formules ont réussi sur les zones concernées. L’import et les rendus restent distincts d’une ouverture dans Excel natif.
