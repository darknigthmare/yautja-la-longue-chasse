# Montures — attaques et réactions dessinées

## Livraison

Cette continuation ajoute **quatre clips, soit 24 poses natives**, aux deux montures de la série 02. Les 36 poses de repos, de marche et de course restent inchangées.

| Monture | Clip | Mouvement dessiné | Durée |
| --- | --- | --- | --- |
| Rhinocéros blindé | `attack` | Anticipation, brève poussée de corne, réception et reprise | 6 × 100 ms |
| Rhinocéros blindé | `hurt` | Recul, flexion des appuis et rééquilibrage | 6 × 100 ms |
| Biomécanique | `attack` | Préparation du cou, ouverture de la mâchoire, morsure et retrait | 6 × 100 ms |
| Biomécanique | `hurt` | Recul du cou, appui levé puis reprise de la garde | 6 × 100 ms |

Ces clips sont **non bouclés**. Le lecteur de jeu décide du retour à l’allure normale après leurs 600 ms. Les dessins ne créent pas, à eux seuls, un système de dégâts, une IA d’attaque ou un nouveau comportement de monture.

Le catalogue actuel comporte **60 poses dans dix clips**. L’ajout fournit **24 PNG de base, 24 PNG de premier plan et quatre atlas**, sous `public/assets/user-variants/<monture>/mount-animations/{attack,hurt}/`.

## Sources et extraction

Les quatre PNG de `raw/` sont les sorties natives intactes de l’outil intégré imagegen. Leurs prompts exacts sont conservés dans `prompts/`, avec les références et les empreintes dans `generation-plan.json`.

Les planches font 1536 × 1024 pixels. Chaque pose est extraite et placée sur un canevas transparent de **640 × 768**, avec le sol commun **(320,736)**. L’extraction conserve les couleurs des pixels visibles ; elle normalise seulement les seuils alpha déjà employés par le pipeline. Aucun dessin n’est redimensionné, tourné, déformé ou repeint.

La planche d’attaque du rhinocéros comporte une patte arrière passant légèrement à gauche de la limite nominale de la troisième cellule. Les rectangles suivent la véritable bande transparente entre les silhouettes : les trois premières largeurs sont **480, 520 et 536 pixels**. Cela garde la patte complète sans ajouter de pixels ni tronquer la pose voisine. `cell-rectangles.json` documente cette séparation.

Les premiers plans contiennent uniquement des pixels visibles du pommeau et du bord avant de la selle. Leur recomposition avec le plan de base reproduit exactement l’image extraite après normalisation alpha. Les GIF de revue utilisent une palette réduite ; le jeu lit les PNG RGBA natifs.

## Contacts et correction des poses existantes

`register.py` décrit les 24 poses dans leurs cellules sources et écrit les quatre nouveaux clips dans le registre commun. `annotations.json` expose ces coordonnées sans les dépendances du script.

Le point de selle suit le fond visible de l’assise. Les deux mains se placent sur le pommeau : **la prise proche est à gauche et plus basse dans l’image**, la prise éloignée est à droite et plus haute. Les labels de mains des 36 poses précédentes ont été corrigés dans le même sens après inspection du véritable cavalier modulaire.

Les appuis de pieds biomécaniques sont lus sur les barres visibles des étriers. Le rhinocéros n’a pas d’étriers distincts sur ces planches ; ses appuis de flanc restent interprétés. L’appui proche est **selle + (-50,+166)** dans les anciennes et nouvelles poses, afin de laisser descendre le tibia naturellement. Le point éloigné est **selle + (+42,+160)** : ce calage empêche la genouillère arrière de dépasser seule au-dessus de la monture lors de la poussée. Aucun membre anatomique du chasseur n’est redessiné par ce lot.

Les anciens PNG, atlas et fichiers de revue ont été comparés au commit `546674e9f411f32e9a6396a40d7faac8a036b705` : **90 fichiers identiques à l’octet près**, dont 78 PNG/atlas et 12 anciennes preuves. Le rapport est dans `preservation-check.json`.

Les dix nouvelles planches de repères sont dans `review/`, y compris les six anciennes allures avec les contacts corrigés. Les anciennes planches de repères restent conservées à leur emplacement historique ; elles ne représentent pas les nouveaux labels de mains.

## Vérification

- **24 poses distinctes**, chacune avec une silhouette entière et une transparence réelle.
- **Aucun pixel visible sur les bords** des cellules extraites et des canevas enregistrés.
- **24 recompositions exactes** base + premier plan pour les nouveaux dessins.
- Références, prompts, rectangles, translations et empreintes enregistrés.
- Quatre planches natives, leurs 24 cellules avec repères, puis les quatre planches de contacts finales inspectées visuellement.

Le rapport `technical-check.json` donne les résultats par clip. Les vérifications du cavalier effectivement rendu, de ses membres et des interactions appartiennent au lot de poses dans le dossier voisin `../pose/`.

```sh
python3 production/mounted-refinement-20261206/actions/register.py
python3 production/mount-animations-20261206/export.py
python3 production/mount-animations-20261206/export.py --check
```

Le contrôle de reproduction du catalogue complet couvre **152 sorties**, dont les anciennes allures et les nouveaux clips.

## Fidélité

**Statut artistique : `generated-unvalidated`.** Les proportions, silhouettes, bardages et selleries suivent les références fournies. Les phases d’attaque, les réactions et les surfaces non visibles dans les références fixes sont des reconstructions. La revue technique et visuelle réalisée ici n’est pas une certification artistique humaine de fidélité 1:1.

Le guide local de développement, le skill imagegen et la documentation Next installée ont été lus. Le guide externe épinglé `create-game-assets` était inaccessible ; le travail a suivi les sources et contrats locaux, sans changement de dépendances.
