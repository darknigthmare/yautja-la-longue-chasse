# Construction Next — correctif mémoire minimal V269

## Incident constaté

Le déploiement Vercel `dpl_5WLSkWTSjvnk7ZjonoM1RHTSzzpK` du socle publié `a93b618717f3039a0cb73bacf88de54aff0236dd` a terminé avec l’état `ERROR / out_of_memory`. Les journaux obtenus pour cette livraison indiquent une machine de 2 cœurs / 8 Go. Les étapes de préparation Git autonome, DLC et audio passent ; après le lancement de Next 16.3.5 avec `Creating an optimized production build`, un worker est tué par `SIGKILL`. Aucune erreur de compilation ni étape TypeScript n’apparaît auparavant.

La livraison utilisait Node 26.x malgré le réglage de projet 24.x : `engines.node: ">=22.13.0"` autorisait cette nouvelle majeure. Le runtime local ayant servi aux vérifications est Node 24.22.3. Cette divergence est réelle ; elle ne prouve pas à elle seule que Node 26 est la cause de la consommation mémoire.

## Analyse des réglages installés

`scripts/build-production-v94.mjs` exécute déjà les étapes avec `spawnSync`, une par une. Aucun pipeline concurrent supplémentaire n’est lancé par ce script.

La configuration n’a pas de callback Webpack personnalisé. Le code de Next 16.3.5 active donc déjà son worker Webpack isolé. Dans `dist/build/webpack-build/index.js`, les compilateurs serveur, edge puis client sont attendus séquentiellement, et chaque worker est fermé après son résultat. Les options de compilation serveur et de collecte de traces en parallèle sont désactivées par défaut. Ajouter simplement les mêmes options ne changerait pas cette exécution.

L’option `experimental.webpackMemoryOptimizations` était absente et vaut `false` par défaut. Dans le code installé (`dist/build/webpack-build/impl.js`), elle désactive le double cache chaînes/buffers de `webpack-sources` et active l’internement des chaînes pendant la compilation. La documentation Next la décrit comme une optimisation à faible risque, susceptible d’augmenter légèrement le temps de construction.

Les réglages de nombre de workers statiques ne ciblent pas le point d’échec observé, qui précède cette phase. Le contrôle TypeScript et les vérifications de packaging n’ont donc pas été retirés. Aucun diagnostic local de heap n’a été lancé pendant les passages navigateur concurrents.

## Modification appliquée

Trois fichiers seulement portent le correctif de construction :

1. `package.json` : `engines.node` devient `"24.x"` pour aligner la majeure de production sur le runtime vérifié.
2. `package-lock.json` : seule la métadonnée `packages[""].engines.node` correspondante devient `"24.x"`. Aucune version, intégrité, résolution ou dépendance n’est modifiée.
3. `next.config.ts` : activation de `experimental.webpackMemoryOptimizations: true`.

La commande de production, le bundler Webpack, les sources applicatives, le contrôle TypeScript, les gardes de provenance des ressources et le packaging restent identiques. Aucun plafond de heap n’a été augmenté et aucun réglage `NEXT_WEBPACK_PARALLELISM` n’a été ajouté.

## Validation effectuée et construction restante

Le chargeur du Next installé a chargé la configuration corrigée sous Node **24.22.3**. Le contrôle confirme `webpackMemoryOptimizations: true`, `typescript.ignoreBuildErrors: false` et l'absence de callback Webpack personnalisé. Une comparaison complète du verrouillage avec le socle confirme que seule sa métadonnée Node racine change.

Les **14 tests existants du pipeline passent**, sans échec ni test sauté : ordre des étapes, arrêt sur erreur ou signal, commande commune npm/Vercel et inclusion des scripts de production. Le rapport, les empreintes des fichiers et le journal TAP sont dans `production/continuity-20261208-v269/build-checks/`. Le premier chargement avait rencontré un helper suivi par Git mais absent du checkout partiel ; ce fichier exact a été rétabli depuis le socle, puis le contrôle a été relancé. Cet essai reste archivé.

Ces contrôles ne sont pas une construction Next complète. Le correctif ne doit pas être décrit comme ayant résolu l'OOM avant une construction réelle terminée. Les preuves fonctionnelles V269 restent distinctes de ce contrôle de construction.

Si le dépassement persiste, il faudra localiser le compilateur et mesurer sa consommation avant de choisir un autre levier. Next 16.3.5 reconnaît `NEXT_WEBPACK_PARALLELISM`, qui peut réduire le nombre de modules traités simultanément sans ajouter un callback Webpack. Ce levier n’est pas appliqué dans ce correctif minimal.

## Références primaires consultées

- Documentation installée : `node_modules/next/dist/docs/01-app/02-guides/memory-usage.md`.
- Code installé Next 16.3.5 : `dist/server/config-shared.js`, `dist/build/index.js`, `dist/build/webpack-build/index.js`, `dist/build/webpack-build/impl.js`, `dist/build/webpack-config.js`.
- [Next — Memory Usage](https://nextjs.org/docs/app/guides/memory-usage).
- [Vercel — Node.js 26 LTS Generally Available](https://vercel.com/changelog/node-js-26-lts-is-now-generally-available-on-vercel), qui décrit la montée automatique quand la plage `engines.node` autorise 26.
- [Vercel — Supported Node.js Versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions), pour la priorité du champ `engines` sur le réglage du projet.
- [Webpack — parallelism](https://webpack.js.org/configuration/other-options/#parallelism), pour le levier non appliqué de concurrence des modules.
