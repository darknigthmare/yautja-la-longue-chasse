# V8 — le dossier de vie conserve le mérite et l’état des apprentis

## Défaut corrigé

Le dossier de vie `getLifePathViewV1` ne lisait que les trois enseignements V2. Un apprenti déjà reconnu Blooded pouvait encore apparaître comme prêt pour une épreuve, avec un accord suspendu parce que sa place de formation avait été libérée. Le mémorial V6 possédait déjà une lecture correcte du rite, mais le dossier vivant ne la partageait pas.

La projection en lecture seule `apprenticeLifeReadoutV8` rapproche maintenant les registres de formation, le reçu personnel V5, la cérémonie, la résidence et la disponibilité de terrain. Le dossier et le mémorial utilisent les mêmes faits. Le retour conserve Unblooded jusqu’à la reconnaissance explicite. Une blessure, une disparition, une suspension ou une mort ultérieure demeure visible sans effacer le rite acquis.

Le panneau affiche la mission, la date du retour, le témoin et la forme de reconnaissance. Une archive de compagnons illisible, étrangère ou future produit un avertissement. En particulier, un roster protégé ne permet plus d’annoncer un état vivant par défaut.

Le libellé d’identité devient « Étape du parcours » : ce dossier décrit la carrière, sans déduire un âge biologique du rang.

## Fichiers

- `app/game/systems/apprenticeLifeReadoutV8.ts` : projection commune, sans mutation ni sauvegarde.
- `app/game/systems/lifePathsV1.ts` : raccord au dossier existant.
- `app/game/LifePathsPanelV1.tsx` : lecture visible des preuves et des pertes.
- `app/game/systems/successionV6.ts` : réutilisation des mêmes données pour le mémorial ; la fonction `successionSourceGateV6` reste identique octet pour octet.
- `tests/life-path-memory-v8.test.mjs` : huit scénarios ciblés.
- `tests/helpers/life-memory-v8-fixtures.mjs` : sept états issus des mêmes recettes, partagés avec la présentation navigateur.

## Vérification effectuée

```bash
node --max-old-space-size=900 --test --test-concurrency=1 --test-reporter=tap \
  tests/life-path-memory-v8.test.mjs tests/succession-v6.test.mjs
node node_modules/eslint/bin/eslint.js \
  app/game/systems/apprenticeLifeReadoutV8.ts app/game/systems/lifePathsV1.ts \
  app/game/systems/successionV6.ts app/game/LifePathsPanelV1.tsx \
  tests/life-path-memory-v8.test.mjs tests/helpers/life-memory-v8-fixtures.mjs
```

Le passage final [tests.log](tests.log) termine avec **20 tests réussis, zéro échec et zéro omission** : huit scénarios V8 et douze régressions de succession V6. ESLint termine avec le code 0, sans diagnostic dans [lint.log](lint.log). Les six empreintes du [manifeste](source-manifest.json) ont été prises avant la passe et comparées après, sans changement des sources.

Les huit scénarios V8 vérifient :

1. Les vingt propositions préparées par les réducteurs existants, sans inventer de retour personnel.
2. Un combat et une extraction natifs, puis les deux décisions réelles de cérémonie : Unblooded au retour, Blooded après reconnaissance.
3. La concordance du dossier vivant et du mémorial pour la même preuve et le même témoin.
4. Les disponibilités admises de soin, disparition et suspension, qui conservent le rite acquis.
5. Une mort native ultérieure en lave, son inscription dans le roster, le retour du survivant et l’export/import : le dossier montre ensemble Blooded et la mort consignée.
6. Les deux cadets historiques, leurs premiers enseignements et les anciennes sauvegardes dépourvues de registre V5.
7. Les registres futurs, étrangers ou illisibles, ainsi qu’un faux libellé Blooded sans reçu personnel.
8. La lecture répétée sans mutation, l’indépendance des objets d’affichage, l’export/import et la conservation du rang et du registre spatial.

## Conditions et portée

Le combat reprend le helper V5 avec la même graine de placement V7 `0x20261210`. Ses prérequis, son arène dégagée, l’aide préalable aux proies résistantes et les objectifs admis à la frontière d’extraction restent ceux décrits dans la qualification V7. Les vingt propositions ne sont pas présentées comme vingt nouveaux combats joués.

Le scénario de perte admet le placement initial dans la lave et une blessure de départ. Le moteur produit ensuite les douze secondes d’exposition, la mort et son reçu. Le retour est rattaché à une vraie structure d’arrivée ; le placement du survivant au point d’extraction et les objectifs de mission sont admis pour qualifier son embarquement, le règlement et la mémoire. Il ne s’agit pas d’une traversée complète du volcan.

Les assertions de rendu emploient le vrai composant React côté serveur. Elles vérifient les informations exposées, pas l’interaction navigateur, les pixels ou les animations. La recette navigateur et le typage d’intégration sont traités séparément par la qualification centrale V8.

Le journal [tests-initial.log](tests-initial.log) conserve la première passe à 7/8 : la recette de perte omettait l’arrivée à laquelle le retour devait être lié. Le garde du moteur a refusé cette recette ; le prérequis a été ajouté sans modifier ce garde. [tests-before-shared-memory.log](tests-before-shared-memory.log) conserve le passage V8 à 8/8 avant la déduplication du mémorial. [tests-shared-fixture-initial.log](tests-shared-fixture-initial.log) conserve une assertion de test qui attendait l’ancien identifiant d’une nappe de lave ; le test vérifie maintenant le danger réellement présent dans le monde natif, son type et les douze secondes du reçu. `tests.log` est le passage final avec la préparation partagée et le mémorial commun.

Aucune horloge, règle de mort, mission, texture, progression de rang ou donnée sauvegardée n’est ajoutée par ce volet. Les gestes et témoignages restent ceux de la campagne ; aucune loi biologique ou coutume universelle yautja n’est inférée.
