# Preuves V277 — source c27889b4

Ce dossier rattache les vérifications à `c27889b431a0376da9ab78cd122c22ac49ad5066`. Les sources fonctionnelles sont figées pendant les recettes.

## Revue de l'inventaire

`official-artifact-c27889b4.zip` est le ZIP GitHub exact. `root-review.json`, `remote-root-evidence.json` et `root-review-specification.py` conservent la revue racine. `independent-review/` conserve les fichiers de la seconde revue, leur manifeste `proof-files.json`, le script exact et la provenance du parseur TypeScript 5.9.3.

La première tentative indépendante s'est arrêtée parce que le lien local de dépendances ne fournissait plus TypeScript. Son rapport reste dans `independent-review-attempt-1/`. La reprise utilise le même parseur 5.9.3 que le lock, dans un emplacement autonome, après vérification de l'intégrité SHA-512 du paquet. Aucun contrôle d'import n'a été supprimé.

Les deux revues constatent 6 578 entrées et 15 deltas attendus, sans changement natif. Les reçus bruts continuent de décrire la génération d'un candidat ; la décision d'admission séparée est au niveau supérieur.

## Preuves applicatives

`qualification.json` décrit l'état des suites par SHA et job. `equipment/` conserve les rapports et les empreintes du ZIP natif distinct : compilation Next, livraison HTTP, deux sorties du vrai GameClient et recette Canvas bornée. Les fichiers `.gz` sont des copies sans perte des rapports nommés dans `preserved-reports.json`.

`native-ui-source-identity.json` vérifie les 19 sources observées par le parcours UI 16/16 de `23eac604`, ainsi que l'identité de l'arbre applicatif sur H2. La preuve précédente reste à son emplacement historique ; l'identité ne signifie pas qu'un nouveau job en file s'est exécuté.

`native-ui-and-weapons/` contient les résultats H2 : UI 16/16, effets 36/36, suites armes 231/231, 199/199, 189/189 et 7/7, ainsi que campagnes et abordage. `isles/` conserve les deux rapports complets : receveur 13/13 PASS, multiclient 16/21 FAIL. Les 16 contrôles de sonde passent sur chaque runner. Le chevauchement de 219,199951 ms est une preuve positive distincte ; l'échec ultérieur du rugissement WS demeure inchangé.

Une correction ultérieure de la recette doit fournir une activation publique du canvas après le montage de la nouvelle scène WS et repasser les mêmes contrôles. Le dossier ne certifie ni toute une campagne, ni une manette physique, ni la fidélité artistique de chaque dessin, ni un gain causal de FPS.
