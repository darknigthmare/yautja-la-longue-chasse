# Livraison publique préparée — origine 98c, livraison b1d5

Ce dossier ne déploie rien. L’aperçu H77 est réellement READY et ses neuf GET protégés sont réussis. Les étapes ci-dessous attendent la fusion et la décision de livraison de root.

## Identités à conserver

- Origine native et de build : 98c71781c27bed31c3e8173d0b4a30a98a91471d.
- Livraison : b1d5d76626326cf749312f274d951b87055be869.
- Tête admise actuelle : 113fd49ef7154a796a44e48d518799c0e2e1127f.
- Main fusionné : à renseigner depuis le reçu GitHub final.
- Déploiement public : à renseigner depuis l’observation Vercel après livraison ; ne pas déduire son ID du seul aperçu.

L’identité des 2 813 fichiers app, des 7 dépendances/configurations, des 11 entrées de build et des 16 512 ressources natives est déjà vérifiée entre 98c, 113 et la projection source-light. Le reçu actuel n’atteste aucune fusion.

## Après la fusion réelle

Reprendre la commande ci-dessous avec le vrai SHA main. Le vérificateur exige l’arbre intégral admis et son ascendance ; il refuse un arbre différent. Il ne fait aucun fetch.

~~~sh
python3 /vercel/sandbox/production-cutover-plan-98c71781/verify-source-delivery-identity-98c-113.py --repo /vercel/sandbox/yautja --proof-root /vercel/sandbox --delivery-commit-metadata /vercel/sandbox/production-cutover-plan-98c71781/DELIVERY_B1D5_GITHUB_COMMIT.json --main-sha ACTUAL_MERGED_MAIN_SHA --output /vercel/sandbox/production-cutover-plan-98c71781/SOURCE_MAIN_DELIVERY_IDENTITY_FINAL.json
~~~

Root réalise ensuite l’opération de livraison autorisée et conserve les reçus provider/GitHub frais. Renseigner une COPIE de QUALIFIED_DELIVERY_ATTESTATION_TEMPLATE.json avec le vrai main, le vrai déploiement public et les trois preuves encore nulles. Remplacer aussi son statut préparatoire. Conserver les cinq preuves référencées, en vérifier les SHA256, relire l’attestation puis calculer son empreinte.

## Neuf GET publics après le constat provider

~~~sh
python3 /vercel/sandbox/production-cutover-plan-98c71781/verify-public-delivery-98c.py --url https://yautja-la-longue-chasse.vercel.app --delivery-sha b1d5d76626326cf749312f274d951b87055be869 --native-origin 98c71781c27bed31c3e8173d0b4a30a98a91471d --main-sha ACTUAL_MERGED_MAIN_SHA --deployment-id ACTUAL_PRODUCTION_DEPLOYMENT_ID --delivery-attestation /vercel/sandbox/production-cutover-plan-98c71781/QUALIFIED_DELIVERY_ATTESTATION_FINAL.json --attestation-sha256 REVIEWED_FINAL_ATTESTATION_SHA256 --output /vercel/sandbox/production-cutover-plan-98c71781/PUBLIC_HTTP_RECEIPT.json
~~~

Les neuf requêtes contrôlent HTML français, version 1.6.1 et badge b1d5d766, une feuille CSS et sept fichiers natifs. Les quatre images sont comparées à leurs octets connus ; aucune nouvelle étape de décodage n’est exécutée. Les trois JSON sont analysés. Un échec est conservé sous son résultat réel ; ne pas remplacer les données par celles de l’aperçu.

## Export des quatre rapports

La copie FINAL_FACTS_CURRENT_113_PENDING_v3.json donne les identités déjà connues mais reste non exportable. Compléter une fois les faits réels : qualification, fusion, production, dernière preuve clinique, observations des dix priorités. Utiliser ensuite le helper éditorial relu et le générateur reconstruits. Ne remplacer ni l’Excel original ni les cinq feuilles historiques ; le résultat final reste publié par root sur la branche d’audit prévue.
