# État des sources avant les deux têtes distinctes

Ce relevé précède l’intégration des nouvelles têtes Jeune et Chasseuse. Il est
conservé pour montrer le partage réel des sources avant ce changement : six
gabarits, douze couples gabarit/style, vingt fichiers de tête et **quatre dessins
distincts pour le style référence**. Jeune et Chasseuse emploient alors la tête
classique. Le style historique possède déjà ses six dessins propres.

Les vingt fichiers ont été décodés depuis leur contenu de travail ou leur blob
Git original. Aucun substitut graphique et aucun téléchargement implicite ne
sont utilisés. Le rapport contient les empreintes des sources, dimensions,
occupation alpha, identité des pixels visibles, rectangles dans le repère du
rig et points d’ancrage des yeux. Les positions des yeux sont les valeurs de
registration du jeu ; leur présence dans un rectangle alpha ne prouve pas à
elle seule leur coïncidence avec les iris dessinés.

## Reproduction historique

Le commit source est indiqué dans `report.json`. Le script de cette étape a été
exécuté avec `--write`, puis son `--check` a reproduit le même rapport. Sa copie
exacte est conservée dans `audit-script.snapshot.mjs`, avant l’ajout de l’échelle
verticale indépendante des sockets. Pour reproduire cet état, utiliser les
sources du commit indiqué et cette copie au chemin original
`scripts/audit-hunter-head-readiness-v1.mjs` dans une copie de travail séparée.

Le script actuel refusera ce rapport après modification des têtes ou du code :
c’est le contrôle attendu des empreintes, et non une raison de réécrire cette
preuve ancienne. La suite doit produire un autre dossier `head-readiness-*`.

## Limites de mesure

- Les bounds et `visiblePixels` utilisent tous les pixels d’alpha supérieur à
  zéro ; les anciens fichiers contiennent quelques pixels d’alpha 1 aux bords.
- `substantialPixels`, le hash de silhouette et la liste des bords occupés
  utilisent le seuil alpha supérieur à 16.
- Des fichiers et pixels distincts ne certifient ni la fidélité canonique ni un
  nouveau volume anatomique. Cette étape ne valide aucune animation ou tenue.
