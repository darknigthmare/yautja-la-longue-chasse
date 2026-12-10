# Reconstruction de l’audit et publication finale

Ce dossier technique prépare la publication de quatre rapports de projet sur la branche `audit/reprise-envois-github-2-20261210`, après la fusion finale dans `main`. Il ne crée aucune PR supplémentaire, ne déploie pas le jeu et ne remplace pas les anciennes versions sauvegardées.

## Origine et conservation

Le poste initial est indisponible. Le générateur présent est une reconstruction nouvelle, identifiée par son empreinte, et non une récupération prétendue du générateur perdu. Il n’utilise que la bibliothèque standard Python. Les sources et leurs reçus ont été conservés dans le snapshot du relais `snap_MaMDprhvpLgx2XDitGWn9LnolnHl` (rétention annoncée : sept jours).

Le classeur de référence Git est `docs/audit-global-20261209/AUDIT_PRIORITES_YAUTJA_REPRISE2_20261209.xlsx`, blob `3b4f4c1891de9ea174b667e2406530208bc78092`, SHA-256 `2d6181d9a28c80040068dc357b0bb79b2ee7eec317fdde29bc03ab493b5241ae`. Son audit porte sur la baseline 421688b0. Ce fichier est distinct de l’Excel original de l’utilisateur, qui reste inchangé.

Le rapport initial Git est `docs/audit-global-20261209/REPRISE_ENVOIS_GITHUB_2_20261209.md`, blob `887888d7c1835b8169e839f5d375278dd6d2cc50`. Le nouveau rapport l’annexe sans changer ses octets.

Les cinq feuilles historiques, leurs cinq formules et valeurs mémorisées, leurs 90 liens natifs, leurs relations et leurs définitions de styles sont préservés. Seul un sixième onglet est ajouté. Ses dix rangs sont numériques ; le filtre couvre A2:G12 et les volets sont figés en C3. Le contrôle ne revendique ni recalcul ni ouverture dans Excel natif.

## Ce qui doit être fourni au dernier moment

Le fichier final de faits doit fournir explicitement :

- `status` et les trois textes `summary.consolidation`, `summary.qualification`, `summary.deployment`.
- Les objets courants complets `consolidation`, `latestCandidate` et `sourceHeadsProvenance`. Les anciens objets sont archivés ; ils ne sont pas fusionnés silencieusement avec les nouveaux.
- `finalQualification` : SHA effectivement qualifié, verdict, compteurs, date d’observation et preuve.
- `finalMerge` : verdict, commit main et tête qualifiée si fusion confirmée, date et preuve.
- `finalDeployment` : observation fraîche du site public, source réellement servie et éventuel aperçu. Un résultat ERROR ou l’absence de promotion peut être décrit ; le générateur n’exige pas une production réussie.
- Les deux autorisations `finalization.allowExport=true` et `finalization.independentGeneratorReviewPassed=true`. Un état annoncé final ne peut garder des faits non résolus dans `pendingFacts`.

La production autonome peut conserver trois identités différentes : commit de livraison Vercel, origine native et commit main. Si elle est promue, ces identités doivent être reliées explicitement à l’aperçu qualifié et à un reçu d’identité des entrées app/build. Aucun SHA ne doit être renommé en main pour satisfaire le contrôle.

La qualification historique `qualification19c` doit conserver ses 52 réussites sur 53 et son échec The Isles 6/21. Les preuves 19c, 7f, 75fed et les nouveaux résultats ne s’additionnent pas et ne changent pas de source.

## Commande d’export dans le relais

Les arguments exacts sont également fournis comme tableau structuré dans `final-export-plan.json`. Le fichier `final-merge-facts.json` doit être créé seulement à partir des preuves finales relues.

```text
python3 /vercel/sandbox/audit-recovery/build-audit-relay-v1.py
  --base-workbook /vercel/sandbox/audit-recovery/git-base/AUDIT_PRIORITES_YAUTJA_REPRISE2_20261209.xlsx
  --base-report /vercel/sandbox/audit-recovery/git-base/REPRISE_ENVOIS_GITHUB_2_20261209.md
  --data /vercel/sandbox/audit-recovery/reconstructed-audit-prepared-data.json
  --merge-info /vercel/sandbox/audit-recovery/final-merge-facts.json
  --export
  --output-dir /vercel/sandbox/audit-recovery/final-output
  --receipt /vercel/sandbox/audit-recovery/final-verification-receipt.json
```

Les retours à la ligne ci-dessus sont une présentation des arguments, pas une commande shell à concaténer. Le reçu extérieur au dossier de sortie est volontaire : le générateur crée déjà le quatrième rapport de vérification dans le dossier de sortie et refuse les écrasements.

Un `--check-only` écrit seulement son reçu et construit les documents en mémoire. Ce contrôle structurel n’autorise ni la fusion ni l’export de faits inconnus. Le mode `--export` applique les garde-fous supplémentaires de faits finaux.

## Publication Git après export vérifié

1. Relever de nouveau le commit main effectivement fusionné et les identités de qualification/déploiement. Relire le fichier final de faits.
2. Exécuter l’export une fois dans un dossier vide ; vérifier les quatre fichiers réellement écrits, leurs SHA et leur cohérence avec le reçu. Garder les noms du lot 20261209, avec les dates réelles d’actualisation à l’intérieur.
3. Scanner le contenu public prévu pour exclure toute URL signée ou valeur d’accès. Les archives brutes de transport et de récupération restent hors de cette publication.
4. Créer une branche d’audit depuis le commit main final exact. Ajouter uniquement les quatre rapports dans `docs/audit-final-20261210/` et les sources/revues/protocoles utiles sous `docs/audit-recovery-20261210/`. Réutiliser les bases Git existantes par leur identité, sans les recopier.
5. Vérifier le diff des chemins, les blobs publiés, l’unique parent attendu et le lien de branche. Ne pas modifier main, les fichiers de jeu, les anciens rapports ou les paramètres de déploiement. Ne pas créer de PR.
6. Donner les quatre liens GitHub épinglés au commit de publication, leurs empreintes et les limites. Les présenter comme de nouveaux fichiers du dépôt, jamais comme le remplacement des anciennes versions sauvegardées.

Le manifeste préparatoire ne contient aucun faux SHA de commit final. Les empreintes des quatre rapports et le parent de publication seront ajoutés après leur création et vérification effectives.
