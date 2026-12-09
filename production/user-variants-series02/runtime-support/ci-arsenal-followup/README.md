# Correctif ciblé du contrôle d’arsenal

Le [run GitHub 47510599256](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/47510599256), job `145644730411`, a réussi son checkout puis échoué avec :

> Produced arsenal: Missing compiled user variants in the installed catalogue

Le constructeur général et le checkout partiel ne lisaient que `production/user-variants-20261205/compiled`. Ils disposaient donc des 29 personnages historiques, alors que le catalogue en contient 45 après l’ajout de la série 02. Il s’agit d’un oubli de raccord de cette série, pas d’une panne du runner.

## Correction

Le constructeur découvre désormais `production/user-variants-*/compiled/*.json`. Le workflow utilise le même périmètre pour ses déclencheurs et son sparse checkout non-cone. Les identifiants déjà installés conservent leur ordre ; toutes les valeurs sont reconstruites depuis les sources de production. Une donnée installée corrompue ne devient donc pas une source de vérité.

La comparaison exacte du JSON, la couverture de chaque PNG, les empreintes SHA-256, les dimensions, les contours alpha, les rattachements d’armes et les reçus de génération restent contrôlés. Les sources manquantes sont aussi refusées pour le namespace `user-series02-`.

## Validation ciblée

Commande exacte du contrôle :

```sh
python3 scripts/build-produced-arsenal-manifest.py --check
```

Résultat : **PASS**, 110 modèles, 129 PNG vérifiés, 73 845 895 octets natifs, huit reçus de génération et 15 images retenues vérifiées.

Le même contrôle a été rejoué dans un clone local isolé avec les motifs exacts du workflow et `core.sparseCheckoutCone=false`. Le motif `/production/user-variants-*/compiled/` matérialise bien les **45 sources compilées**. La commande réussit sur les **129 PNG**, et le catalogue demeure inchangé. Le détail des commandes et des motifs est dans [sparse-checkout-verification.json](sparse-checkout-verification.json).

Régressions ciblées :

```sh
node --test --test-name-pattern='standard rebuild|independent variant series|missing variant sources' tests/produced-arsenal-pipeline.test.mjs
```

**Trois tests réussis**. Ils couvrent la reconstruction exacte, les sources de plusieurs séries, le refus des sources absentes et des identifiants dupliqués, et le maintien de l’ordre sans reprendre les valeurs corrompues du catalogue installé.

Seuls le constructeur, le workflow et le test de pipeline sont modifiés. Les images, le runtime et les catalogues restent inchangés. Les preuves initiales restent intactes ; ce reçu documente uniquement le correctif CI. Ce reçu décrit la validation locale avant publication ; le résultat distant est suivi dans la [PR #260](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/260).
