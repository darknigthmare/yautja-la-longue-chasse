# Lecture des reçus de vérification

Le bilan faisant foi est [`../verification.json`](../verification.json). Il retient le dernier résultat de chaque cas et ne cumule pas les reprises.

| Fichier | Portée et résultat |
| --- | --- |
| `final-tests.tap` | Passe principale : 101 cas, 101 réussites |
| `ci-inputs.tap` | Couverture des sources des collections par la CI : un cas supplémentaire réussi |
| `equipment-final.tap` | Reprise après clarification des métadonnées d’échelle : neuf cas déjà présents dans la passe principale, tous réussis |
| `character-check.json` | Reconstruction et agrégation des 30 personnages de la série 03, conservation des ensembles précédents |
| `equipment-check.json` | Contrôle déterministe des cinq collections série 03 |
| `arsenal-check.txt` | Intégrité du catalogue global : 163 modèles, 182 PNG |
| `browser-final.log` | Passe des trois assemblages et des six armes ; lire la correction de comptage du masque dans le bilan consolidé |
| `browser-mask-recheck.log` | Quatre cas réellement exécutés, dont l’emprunt d’un masque provenant du catalogue complet |
| `browser.log` | Diagnostic antérieur à la correction d’épaule du canon Exiled ; remplacé pour le rendu final |
| `runtime-regression.tap` | Premier lancement interrompu par des dépendances et ressources absentes du checkout local ; conservé comme diagnostic, remplacé par `final-tests.tap` |

Les rapports navigateur complets se trouvent dans les trois sous-dossiers voisins. Les captures non conservées directement en PNG sont récupérables dans `../capture-archives/`, à l’aide de `../captures-index.json`.
