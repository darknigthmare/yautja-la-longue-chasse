# V274 — régression ciblée des passes de camouflage et des ombres

## Résultat et source

Le **9 décembre 2026**, **12 tests sur 12** réussissent : **7 nouveaux contrôles
V274** et **5 tests existants de vision rejoués**. Ils terminent en **1,5 seconde**
dans un seul processus Node, avec un plafond de 384 Mio. ESLint ciblé réussit
sans sortie. Le [journal brut](tests.log), le [journal ESLint](eslint.log) et
les [commandes et empreintes exactes](verification.json) sont conservés.

La source de production est celle du commit local
`1db12c046776c653ea6c431b53e362de84555e46` ; le fichier `islesSceneV1.ts` est
identique à celui de `45568dbefd633b69b86dc290e1411f4ad8187819`, relu séparément
après V273. Son SHA-256 est
`dbe74df8c4b1aec222c7c5498ff47ad139ef1e0dcaaf033979989626dff865d6`.
Le nouveau test est une addition locale au moment de l’exécution ; son
empreinte est enregistrée pour le commit d’intégration ultérieur.

Les **69 résultats antérieurs** restent attachés au commit V273/V277
`94bd52a57`, dans leur [dossier distinct](../v273-v277-review/README.md).
Les cinq tests de vision figurent dans les deux exécutions : leurs nombres
ne s’additionnent pas comme des couvertures différentes.

## Ce que le nouveau test exécute

`tests/isles-shadow-reuse-v274.test.mjs` analyse le fichier de production avec
l’AST TypeScript. Il extrait la sélection réelle des groupes réfractants et
tous les statements suivants jusqu’à la fin de la fonction `render`, puis
exécute ce bloc transpilié. Il ne recopie pas l’algorithme de décision.

Les groupes et accessoires sont de vrais `Group` et `Mesh` Three.js : leur
parcours `traverseVisible` conserve sa sémantique native. Le renderer est un
observateur contrôlé. Il relève les deux appels, leur cible, la visibilité des
groupes, les samplers, `autoUpdate` et `needsUpdate`, et peut produire une
exception au point demandé.

| Cas | Assertions |
| --- | --- |
| Camouflage sans objet visible projetant une ombre | Passe de fond avec la politique initiale ; passe finale avec mise à jour automatique désactivée ; enfant projetant une ombre mais caché correctement ignoré. |
| Accessoire visible avec `castShadow=true` | Politique automatique ordinaire conservée pour les deux appels ; rôle de l’accessoire inchangé. |
| `autoUpdate` initialement faux | Les deux passes et la sortie restent à faux, même avec une demande explicite. |
| `needsUpdate` et image suivante | Aucune affectation à cette propriété par le bloc ; demande transmise au renderer ; politique initiale retrouvée à l’image suivante. |
| Exception pendant le fond | Exception propagée, cible par défaut, visibilité, sampler et politique automatique rétablis. |
| Exception pendant la passe finale | Mêmes restaurations, vérifiées pour une politique initiale vraie puis fausse. |
| Absence de réfraction | Un seul appel final avec acteur non camouflé, invisible, sans plan natif, ou dans chacune des trois visions spectrales. |

Les samplers de tous les groupes concernés, y compris les acteurs visibles
non camouflés partageant le programme, sont nuls pendant la passe de fond.
Ils retrouvent la texture de fond avant la passe finale. Les acteurs déjà
invisibles ne deviennent pas visibles pendant la restauration.

Les cinq régressions existantes exécutent également le constructeur et le
parcours de la scène réelle, avec renderer contrôlé : marqueurs, véhicule
mobile/arrêté, couleurs d’origine, terrain/végétation et frontière du composite
natif restent cohérents.

## Portée

Ce contrôle qualifie **l’orchestration et la restauration des passes de rendu**.
Le renderer d’observation ne calcule pas les ombres GPU ; aucune comparaison
de pixels WebGL, mesure de gain de temps, nouvelle recette navigateur, campagne
complète ou validation artistique n’est revendiquée.

Aucune source de production ni assertion existante n’a été modifiée. Aucun
reçu historique n’a été réécrit et aucun inventaire courant n’est admis par
cette vérification.

```sh
node --max-old-space-size=384 --test --test-isolation=none --test-concurrency=1 tests/isles-shadow-reuse-v274.test.mjs tests/isles-vision-render-v272.test.mjs
node --max-old-space-size=384 node_modules/eslint/bin/eslint.js tests/isles-shadow-reuse-v274.test.mjs
```
