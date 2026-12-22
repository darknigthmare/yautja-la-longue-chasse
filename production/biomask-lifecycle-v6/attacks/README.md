# V6 — vérification des producteurs de contacts matériels

## Sources

- Nouveau résolveur : `app/game/isles/islesMaterialStrikeV6.ts`.
- Producteurs raccordés : Free, Reverse, People, Fauna et HunterSupport.
- Contrat détaillé : `docs/gameplay/isles-material-strikes-v6.md`.
- Tests nouveaux : `tests/isles-material-strike-v6.test.mjs` et son helper V6.
- Régressions Hunt actualisées : `tests/biomask-ground-attacks-v5.test.mjs` et
  `tests/biomask-ground-hunt-v4.test.mjs`.

## Résultats exécutés

| Trace | Résultat et portée |
| --- | --- |
| `tests.log` | 86 tests exécutés : 84 verts. Les 21 tests matériels V6, les anciens tirs V3 et les soutiens V268 passent. Deux attentes V5 de récupération immédiate échouaient sur la nouvelle motion ; elles ont été transmises à l'intégrateur et sont actualisées dans son lot. Ce journal conserve le résultat effectivement observé. |
| `lint-helper.log` | ESLint du nouveau résolveur, sortie vide, code 0, heap 384 Mio. |
| `lint-producers.log` | ESLint des cinq producteurs, du nouveau test et de son helper, sortie vide, code 0, heap 384 Mio. |
| `hunt-regressions-initial.log` | 29/32 : trois attentes devenues incompatibles avec une impulsion et une récupération interrompue. |
| `hunt-regressions.log` | 32/32 après adaptation des deux tests historiques. Aucun produit modifié pour obtenir ce résultat. |

Le premier essai ESLint regroupé sous heap 640 Mio, concurrent avec les tests,
a été tué par l'OS (code 137, `lint.log` vide). Le passage réussi est celui des
deux traces ciblées à 384 Mio ci-dessus.

Les suites Node ont utilisé `GOMAXPROCS=1`, `GOMEMLIMIT=128MiB`,
`NODE_OPTIONS=--max-old-space-size=640` et `--test-concurrency=1`.

## Assertions conservées dans les régressions Hunt

Un impact avant le transfert annule le geste ; la pièce doit finir sa motion
avant une nouvelle commande. Les tests exécutent maintenant les vrais ticks
avec les assets chargés, attendent le repos, replacent le chasseur auprès de
la position courante et recommencent la récupération. Les assertions d'intégrité,
d'identité, de son, de couvert, de priorité corporelle et d'absence de contact
après transfert restent présentes.

Un second impact sur une coque déjà cassée conserve sa condition, sa position
instantanée et son identité, et ajoute une impulsion. Le test vérifie ce nouveau
comportement puis compare le checkpoint décodé à l'état courant complet, motion
comprise.

Ces traces couvrent la simulation et ses contrats. La validation TypeScript des
hôtes et les observations navigateur font partie du lot de l'intégrateur.
