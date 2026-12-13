# Trois harnais résiduels — vérification locale du 11 décembre 2026

## Résultat

Les trois fichiers corrigés passent **25 tests sur 25**, sans échec, annulation,
skip ni todo. Le lint ciblé des trois fichiers passe également. Les **238 appels
d'assertion métier** contenus dans leurs scénarios sont conservés textuellement.

Cette preuve porte sur l'arbre de travail avec les corrections de harnais,
au-dessus du commit publié `6ef66104d6279cc4418a977a94777d188edc17b6`.
Le commit local observé avant réalignement, `0ca5a1236366f68c74ba0360dbcac1221729b3fd`,
possède exactement le même arbre Git : `d98e6933c1f293b7d374125306e7719a3bad62b7`.
Aucun fichier de production n'a été modifié par ce correctif.

| Fichier | Tests réussis après correction | Appels d'assertion métier conservés |
| --- | ---: | ---: |
| `tests/game-client-solo-v70-integration.test.mjs` | 6 | 67 |
| `tests/game-client-solo-v90-integration.test.mjs` | 4 | 31 |
| `tests/hunt-support-native-v4.test.mjs` | 15 | 140 |
| Total | 25 | 238 |

## Causes et corrections

### Hydratation V70 et V90

Les deux VM exécutent la vraie fonction `hydrationTask` de `GameClient.tsx`.
Elles échouaient sur `ReferenceError: activeWarpPrototypeSearchV10 is not defined`
après l'ajout du contrôle de reprise Warp V10 dans cette fonction.

Leurs entrées de `homeworldQaModelV64` incluent maintenant
`warpPrototypeSearchCampaignV10.ts`. Ce chargeur transpile les modules locaux de
production et fournit le vrai `activeWarpPrototypeSearchV10` à la VM ; aucun
résultat de contrôle n'est remplacé par une constante. Les assertions qui donnent
la priorité au Temple actif ou à la préparation de triade restent identiques.

### Garde native de reprise de chasse

L'extracteur cherchait littéralement `    const invalidResume =` alors que le
composant utilise `let invalidResume`. Le blob de `HuntCanvas.tsx` est identique
dans la base V9 `768d181085e2994785bda3c1940d8f994da8e996` et dans le code testé :
`01c5513d71e8b770af97ba5a7343f3bfbf4a5c48`. Cette incompatibilité d'extraction
précède donc V10.

L'ancre accepte désormais `const` ou `let` et ne dépend plus de quatre espaces
d'indentation. Le harnais conserve toute la tranche native jusqu'au commentaire
de la porte de présentation, y compris les validations de capture, traumatisme,
prédation, poursuite, soutien, ravitaillement, piste du chien, épreuve d'apprenti,
mortalité des compagnons, insertion et rites.

La déclaration native de `invalidApprenticeTrialV5` est elle aussi extraite du
composant. Son intention provient de `game.insertion.apprenticeTrialV5?.intent`.
La fixture de soutien au sol utilisée ici ne possède ni épreuve active ni décès
de compagnon enregistré. Les références injectées reflètent ce contexte : reçus
de décès vides, writer absent, emplacement de callback de réessai, et ensemble
réel de commandes pressées. Les fonctions natives de validation et de reprise
restent celles du bundle. Le harnais ne simule aucune confirmation d'écriture
pour les compagnons.

La revue indépendante du diff a confirmé que la tranche conserve ses gardes et
qu'aucune assertion métier n'a été supprimée ou assouplie.

## Exécutions

Environnement : Node.js `v24.22.3`, `NODE_OPTIONS=--max-old-space-size=3072`.
Les fichiers de test ont été exécutés séquentiellement, puis le lint ciblé.

```bash
NODE_OPTIONS=--max-old-space-size=3072 node --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/game-client-solo-v70-integration.test.mjs tests/game-client-solo-v90-integration.test.mjs tests/hunt-support-native-v4.test.mjs

NODE_OPTIONS=--max-old-space-size=3072 node node_modules/eslint/bin/eslint.js tests/game-client-solo-v70-integration.test.mjs tests/game-client-solo-v90-integration.test.mjs tests/hunt-support-native-v4.test.mjs
```

| Exécution | Résultat | Durée murale | RSS maximal d'un enfant |
| --- | --- | ---: | ---: |
| Avant correctif | 8 réussis, 3 échoués, 11 résultats du runner | 31,627 s | 909 508 Kio |
| Après correctif | 25 réussis, 0 échoué | 38,669 s | 1 036 540 Kio |
| Lint des trois fichiers | Code de sortie 0, aucune sortie de diagnostic | 2,479 s | 359 940 Kio |

Le total avant correctif est de 11 résultats parce que le chargement du fichier
natif échouait avant l'enregistrement de ses 15 scénarios : le runner le comptait
comme un seul échec de fichier. Les deux autres échecs étaient les scénarios
d'hydratation V70 et V90.

Les durées et RSS proviennent de Python `time.monotonic` et
`resource.getrusage(RUSAGE_CHILDREN)`. Une première tentative d'instrumentation
avec `/usr/bin/time` n'a exécuté aucun test car ce binaire était absent ; son
diagnostic est conservé séparément dans `baseline-launch.log`.

## Sources de production contrôlées

| Source | Blob Git du fichier testé |
| --- | --- |
| `app/game/GameClient.tsx` | `75374b98f9806cdcbe70ffea4fba23ba7a1ed7dc` |
| `app/game/HuntCanvas.tsx` | `01c5513d71e8b770af97ba5a7343f3bfbf4a5c48` |
| `app/game/systems/warpPrototypeSearchCampaignV10.ts` | `81cd9e84844d9e08baf2a78df50db0d281a4e86f` |

`git diff --name-only -- app` ne retourne aucun chemin. `git diff --check` sur les
trois tests passe. La comparaison AST des appels `assert` dans les 25 corps de
test confirme leur conservation textuelle ; voir `assertion-preservation.json`.

## Pièces et portée

- [Échecs reproduits](baseline.tap.log) et [métadonnées avant correctif](baseline.json).
- [Résultats corrigés](targeted.tap.log) et [métadonnées après correctif](targeted.json).
- [Sortie du lint ciblé](lint.log) et [métadonnées du lint](lint.json).
- [Comparaison des assertions métier](assertion-preservation.json).
- [Tentative d'instrumentation sans exécution des tests](baseline-launch.log).

Cette vérification couvre les trois harnais modifiés. Le lint global, le
typecheck global, les autres suites CI, le build et les parcours navigateur ne
sont pas relancés dans ce sous-chantier. Aucun commit ni push n'est effectué par
ce sous-chantier ; l'intégration et le suivi de la CI publiée restent à réaliser
par la tâche principale.
