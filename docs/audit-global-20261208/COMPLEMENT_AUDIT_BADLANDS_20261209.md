# Complément d’audit — arrivée de Badlands, 9 décembre 2026

**Ce lot complète les priorités 1, 2 et 10 de l’audit. Il ne crée pas une onzième priorité et ne modifie aucune des 68 lignes historiques du classeur.** La présente lecture distingue les sources de la PR, la fusion locale, les contrôles exécutés et les qualifications encore ouvertes.

## Sources et périmètre

- PR #293 : [`a95e472a36dfe45818dd47ca11e0d85c6587f4b0`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/a95e472a36dfe45818dd47ca11e0d85c6587f4b0), 75 fichiers ; périmètre détaillé dans le [rapport d’intégration](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a95e472a36dfe45818dd47ca11e0d85c6587f4b0/docs/BADLANDS_INTEGRATION_20261209.md).
- Fusion locale : `b2d364e01630d291529a0b5074ef3212921a2393`. Raccords supplémentaires committés : `6216b7c1ec792e2bfc6cddf2d27ba7e624cd9048`, dont le parent est le commit de fusion précité. Leur exécution en CI reste à réaliser au point de cette note.
- Références et limites : [registre de production](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a95e472a36dfe45818dd47ca11e0d85c6587f4b0/docs/BADLANDS_PRODUCTION_20261209.json) et [références inspectées](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a95e472a36dfe45818dd47ca11e0d85c6587f4b0/docs/BADLANDS_REFERENCES_20261209.md). Les preuves historiques et leurs empreintes demeurent attachées à leur propre version.

L’expédition autonome **Héritages de Prime** comporte **neuf définitions : six étapes communes, puis une des trois fins alternatives, soit sept scènes par parcours**. Cela ne représente pas neuf missions ajoutées au classeur de campagne. Les 69 définitions historiques du lecteur Badlands — 25 Weyland-Yutani et 44 Dek — constituent encore un autre périmètre. Le lot ajoute également un Codex de 26 entrées, une arène native The PIT et une évolution de l’inertie des dreadlocks dans la chasse et le monde natal.

## Fidélité et conservation des sources

Les six sprites et quatre décors conservent tous **`generated-review-pending`**. La revue indépendante des objets Git a vérifié dimensions, tailles et SHA-256 des dix PNG et de leurs dix exports WebP, ainsi que les 22 empreintes `codeSnapshot` sur `a95e472a`. Les [manifestes de sprites](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a95e472a36dfe45818dd47ca11e0d85c6587f4b0/dlc/predator-badlands/runtime/new-sprites.json) et de [décors](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/a95e472a36dfe45818dd47ca11e0d85c6587f4b0/dlc/predator-badlands/runtime/new-backdrops.json) ne revendiquent aucune approbation artistique 1:1. Ces empreintes historiques ne qualifient pas les sources remaniées par la fusion.

Aucun ancien PNG/WebP ni chemin épinglé immuable V111/V112/V113 n’est réécrit par la PR. La base historique de Dek reste identique, de SHA-256 `621ddd9dddd6d385d0beaf2c01398a10088297ee57a319024007f1a46b72e469`. `dek-unarmed.png` est une édition générée distincte, sans garantie de conservation pixel par pixel. Le HTML public du lecteur est reconstruit sur son chemin existant ; celui-ci n’appartenait pas aux pins immuables.

Le serpent vivant reste original ; le bouclier rouge est une adaptation de jeu, le concept Wētā inspecté étant bleu. Le cockpit et les trophées reposent sur des concepts précoces sans géométrie finale certifiée ; les statues sont identifiées comme Amengi. Ces provenances doivent rester visibles jusqu’à la revue des plans finaux. Sources : registre et références ci-dessus.

## Deux manques de préparation corrigés, qualification distante ouverte

| Manque constaté après fusion | Correction committée dans `6216b7c1` | Portée encore à qualifier |
|---|---|---|
| Le PNG ambré appelé par une URL littérale n’était ni découvert par la fermeture des imports V113 ni présent dans plusieurs checkouts partiels. | Déclaration courante du PNG, de sa provenance et des recettes ; ajout des fichiers exacts aux checkouts avant génération et vérification. Les documents de pins historiques sont préservés. | Nouveau candidat V113 à produire, reproduire et examiner ; lecture HTTP réelle de cette image sur le runner. |
| Le préparateur DLC couvrait les packs déclarés et Prey, mais pas le lecteur Badlands autonome ni son HTML public. | Liste bornée des véritables entrées du producteur Badlands et autorisation explicite des seuls HTML/PNG publics nécessaires. Plan local : 735 fichiers contre 698 auparavant. | Reproduction du HTML par `build.py --check`, puis recettes de navigateur sur la tête intégrée. |

Contrôles locaux distincts : **103 tests de kit/rôles**, **13 tests natifs**, **4 tests du préparateur** avec checkout partiel réel et refus d’altérations ; lint ciblé et six workflows vérifiés selon le relevé du lot committé. La revue indépendante a compilé le graphe du composant en mémoire : 24 imports JSON, tous sous `app/`. Aucun Chromium ni build Next local.

Le workflow `badlands-prime-20261209.yml` prépare les recettes séquentielles du lecteur et du stockage. La recette native emploie le véritable `PitStagePreview`, l’image servie, un échec 404 puis le bouton réel de reprise. **Elle reste à exécuter en CI et ne couvre pas un duel complet ni le menu de sélection.** Les anciennes preuves navigateur de la PR ne sont pas attribuées à la fusion.

## Travail restant dans les trois priorités existantes

| Priorité de l’audit | Apport du lot | Travail restant et critère de sortie |
|---|---|---|
| **1. Inventaire et fidélité des assets** | Dix images, exports et provenances traçables. | Examiner chaque rendu contre les plans finaux. **Scorpion :** seulement une trace de scanner, référence/sprite final manquants. **Skiff de Njohrr :** vue complète, modèle, montée/descente, pilotage et collisions absents ; le transport natif homonyme ne prouve pas ce véhicule. |
| **2. Animation du chasseur modulaire** | Inertie native des dreadlocks ; base Dek sans arme incrustée et équipement séparé dans le lecteur. | Qualifier mouvements/collisions. **Épée :** deux états instantanés, sans charnière ni attache de hanche animées. **Tunique :** superposition 2D sauvegardée, sans tissu simulé, vue arrière complète ou vêtement natif articulé. Prédation et interactions autonomes animales restent à produire ; les sprites entiers du DLC restent statiques. |
| **10. Carrière The PIT et retour au clan** | Arène 188 `arena-badlands-amber-cave` : un PNG pour P0 et une bande de sol P4. | Qualifier aperçu, sélection, duel et parcours de carrière. **Introduction de Dek :** capture du geste, poses/animation et déclencheur manquants, sans généralisation à tous les clans. L’arène ne livre ni six décors indépendants ni les cristaux destructibles du lecteur autonome. |

Ces limites viennent du registre de production précité. **Doublage :** seule une annonce textuelle originale d’approche existe ; aucune voix, annonce sonore ou arrivée de vaisseau animée n’est livrée par ce lot.

Le candidat admis `e106` précède ces changements de code. Une nouvelle production puis une admission indépendante de l’inventaire courant sont donc nécessaires ; les sept pièces `e106` et les pins historiques doivent rester intacts. Cette étape d’inventaire ne pourra, à elle seule, qualifier ni le gameplay ni la fidélité artistique.
