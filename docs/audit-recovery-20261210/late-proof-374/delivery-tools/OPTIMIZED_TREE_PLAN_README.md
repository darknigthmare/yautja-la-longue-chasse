# Variante API : trois arbres exactement équivalents

Ce complément ne change pas le composeur revu ni ses gardes. Il lit son reçu et son manifeste, reconstitue les mêmes arbres avec le sérialiseur pur extrait du fichier exact de SHA-256 b0256304782112d75423ecd825c639526e27ca986ce9dee73bbe8515e73bd9d1, puis prépare seulement trois requêtes create_tree.

    python3 prepare-three-tree-api-plan-v1.py \
      --repo /vercel/sandbox/yautja \
      --composition-receipt DOSSIER_COMPOSITION/LOCAL_COMPOSITION_RECEIPT.json \
      --composition-receipt-sha256 SHA256_RECU_REVU \
      --composer compose-source-light-next-v1.py \
      --output-dir DOSSIER_NEUF_PLAN_TROIS_ARBRES

Le premier arbre contient les chemins retenus relatifs à public/game, y compris leurs chemins imbriqués. Son SHA doit être égal à retainedGameTree. Le deuxième part de sourcePublicTree et remplace uniquement game. Le troisième part de sourceTree, remplace public, supprime exactement les arbres art-source/docs/outputs, remplace .vercelignore et ajoute scripts/native-asset-origin-v1.json par son chemin imbriqué.

Les trois SHA calculés sont confrontés au résultat du composeur. Les chemins, modes et objets du résultat sont aussi comparés à l'arbre Git local réellement composé. Chaque réponse GitHub devra ensuite correspondre au SHA attendu avant l'appel suivant. Le manifeste et l'ignore sont deux blobs distincts à rendre disponibles avant ces trois appels ; les éventuels commit et ref restent séparés et ne sont pas publiés par cet outil.

L'outil n'écrit aucun objet Git, ne fetch rien et n'envoie aucune requête API. Son exécution exige une composition locale réussie et son reçu exact. Un futur changement du composeur imposera de revoir le pin du sérialiseur ; ce contrôle n'est pas automatiquement assoupli.

## Vérification historique réalisée

La transformation a été calculée sans écriture Git sur les vrais arbres 5ad1aa6b et 5aee587b :

- game : 1 109 chemins, SHA 066176ccb007198d7c1e8046e8c3c9816cfeabe0 ;
- public : un remplacement, SHA 96f62a19d202755d394a60579635cc740f871efd ;
- racine : six entrées, SHA 27449fa919a2b11d7d48c6223d7901bd91a2dde7.

Cette racine et tous les chemins/modes/objets reproduisent exactement la livraison historique. Aucune nouvelle source, aucun nouveau build et aucune réponse API ne sont qualifiés par ce contrôle. Le reçu daté est conservé dans three-tree-historical-reference/HISTORICAL_EQUIVALENCE_RECEIPT.json.
