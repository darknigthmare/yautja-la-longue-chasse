# V274 — seconde passe d'ombres supprimée, travail réellement mesuré

## Résultat

Le comparateur termine avec **`WORK_REDUCTION_VERIFIED`**. Les quatre relevés acceptés sont `DIAGNOSTIC_COMPLETE` : visible avant/après et camouflé avant/après. Leurs paramètres, leurs runtimes de mesure, leur navigateur et leur contexte graphique sont identiques. Parmi les **718 sources épinglées**, seul `app/game/isles/islesSceneV1.ts` change ; les **717 autres hashes** restent identiques.

La correction conserve la carte d'ombres produite pour le fond camouflé et la réutilise dans la seconde passe de cette même image. La première passe continue de recalculer les ombres dans chacune des six images détaillées mesurées. Le drapeau automatique reprend sa valeur d'origine après le rendu ; la décision de réutilisation ne persiste pas entre images. Une garde conserve le chemin complet lorsqu'un groupe temporairement caché contient un objet visible qui projette une ombre.

| Travail total par image logique | Avant | Après | Différence |
|---|---:|---:|---:|
| Visible : appels de dessin | 49 | 49 | 0 |
| Visible : triangles | 180 074 | 180 074 | 0 |
| Camouflé : appels de dessin | 96 | 75 | −21 |
| Camouflé : triangles | 360 144 | 272 528 | −87 616 |
| Camouflé : appels d'ombres | 42 | 21 | −21 |
| Camouflé : triangles d'ombres | 175 232 | 87 616 | −87 616 |

Les réductions camouflées représentent **21,875 % des appels de dessin** et **24,328 % des triangles soumis** dans cette scène. Ces pourcentages décrivent du travail supprimé ; ils ne décrivent pas un gain de temps.

### Décomposition camouflée exacte

| Passe | Avant : appels / triangles | Après : appels / triangles |
|---|---:|---:|
| Fond de réfraction, ombres comprises | 47 / 180 070 | 47 / 180 070 |
| Vue principale, ombres comprises | 49 / 180 074 | 28 / 92 458 |
| **Somme de l'image logique** | **96 / 360 144** | **75 / 272 528** |

La carte d'ombres et ses matrices de lumière sont identiques entre fond et vue principale sur les **six paires détaillées avant**, puis sur les **six paires après**. Avant, les deux passes soumettaient chacune 21 appels et 87 616 triangles d'ombres. Après, la seconde en soumet zéro. Les appels de dessin WebGL réellement observés égalent les compteurs Three dans toutes les images détaillées des quatre relevés.

Les compteurs `renderer.info` de Three 0.186.1 incluent bien les ombres : `info.reset()` intervient avant `shadowMap.render()`. Leur somme complète évite de confondre la vue principale seule avec le coût des deux passes camouflées.

## Les temps observés ne démontrent pas un gain de FPS

Chaque cellule présente la médiane de six rendus terminés. Les valeurs sont l'occupation synchrone du thread principal dans le rendu de production, en millisecondes.

| Condition | Contrôle avant | Fenêtre détaillée | Contrôle après |
|---|---:|---:|---:|
| Visible, code avant | 270,15 | 296,85 | 219,30 |
| Visible, code après | 208,80 | 211,40 | 203,50 |
| Camouflé, code avant | 209,20 | 241,80 | 228,50 |
| Camouflé, code après | 232,85 | 228,45 | 219,50 |

Le témoin visible change de durée malgré un travail dessiné inchangé. La scène continue sa simulation et le système conserve ses variations de planification et d'exécution graphique. On ne peut donc pas convertir ces différences en amélioration causale de FPS.

Les points d'attente dominants restent les appels `texSubImage2D` des corps natifs dans la phase transparente. Pour les six images camouflées, leur occupation cumulée vaut :

| Passe | Avant | Après | Nombre d'appels |
|---|---:|---:|---:|
| Fond de réfraction | 698,90 ms | 701,10 ms | 6 dans chaque relevé |
| Vue principale | 499,90 ms | 499,30 ms | 6 dans chaque relevé |

Ces appels peuvent attendre le GPU ayant reçu des commandes antérieures. La mesure **n'isole pas le coût de copie des canvases ni la durée GPU des ombres**. La durée de soumission CPU des ombres, inférieure à une milliseconde médiane dans ces relevés, ne permet pas non plus de conclure à un coût GPU équivalent.

Les matrices et la projection/culling restent des sous-phases courtes : médianes de 0,10 à 0,30 ms dans les relevés. Elles ne sont pas un motif mesuré pour modifier la simulation ou la visibilité des éléments.

## Conditions conservées

Les quatre relevés emploient la même fixture complète : 49 zones, 208 158 triangles de terrain chargés, 11 530 instances, chasseur classique local et pair feral réel, viewport 1 000 × 760 et DPR 1.

Chaque condition comprend exactement trois fenêtres de deux rendus de chauffe suivis de six rendus mesurés : **24 rendus terminés**, dont six détaillés. Le camouflage est activé avec l'entrée publique `KeyC`. La valeur réelle de l'uniform vaut exactement 0 dans les 24 rendus visibles et 1 dans les 24 rendus camouflés. Aucune recharge forcée n'est utilisée.

Les demandes de mise à jour et les callbacks des textures sont identiques avant/après : chaque corps natif continue de se mettre à jour à chaque image, et les optiques éteintes ne reçoivent pas de mise à jour récurrente. Les paramètres de qualité, la résolution, les ombres, le rayon, les animations, les flashes et les seuils de fraîcheur ne sont pas modifiés par le diagnostic.

Les quatre rapports confirment l'absence d'erreurs navigateur, de crashes et de changement des sources pendant la mesure. La fermeture des ressources graphiques, des canaux audio, du pair, du navigateur et du serveur est vérifiée ; la sauvegarde de campagne reste inchangée.

Les quatre captures de condition ont été ouvertes et examinées. Elles établissent le chasseur local visible ou camouflé et le pair visible. **La preuve d'égalité exacte des pixels après correction appartient au contrôle V274 indépendant**, pas à ces captures prises à des instants différents.

## Identité des sources et reproduction

- Commit de base des relevés : `140c0a8873b95b6241c02d0fb33c09c3d48b7599`.
- SHA-256 de `islesSceneV1.ts` avant : `a61bf36b9f0d24bdcb8b7a18b770e67e1f6b2eac0383fdf983d103dcc5853113`.
- SHA-256 après : `97086f9af7e445b9a1f083239b2e0fc5eacf6bc50dd542cba10b070d0f909a77`.
- Comparateur sans navigateur : `node scripts/qa-isles-three-cost-compare-v274.mjs`.
- Résultat structuré : `three-cost-comparison-v274.json`. Il comprend les hashes des rapports et captures, les comptes de chaque image et les séries de temps complètes.
- Mesures détaillées : dossiers `three-cost-baseline-v273-visible-r2`, `three-cost-baseline-v273-cloaked`, `three-cost-after-v274-visible` et `three-cost-after-v274-cloaked`.

La tentative initiale `three-cost-baseline-v273-visible` reste conservée avec son statut `DIAGNOSTIC_INCOMPLETE`. L'unique défaut était la sonde QA lisant une propriété absente du frame local ; l'observation a été replacée sur la valeur réelle du camouflage. Les fichiers de ce premier diagnostic sont conservés dans son sous-dossier `diagnostic-source`. Aucun rapport initial n'a été remplacé par le relevé corrigé.

Ce résultat valide une réduction précise du travail de rendu. Il n'établit pas à lui seul l'acceptation multijoueur, la fraîcheur des poses, les délais de flashes, les performances sur matériel réel ou la fidélité artistique 1:1 à la franchise.
