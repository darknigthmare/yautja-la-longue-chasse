# V8 — callbacks de navigation et sauvegarde de campagne

## Première passe finale observée, sans journal enregistré

Le 10 décembre 2026, la commande suivante a terminé avec **10 tests réussis, 0 échec**, en **11 793,413 ms** :

```sh
node --max-old-space-size=650 --test --test-concurrency=1 tests/chronology-campaign-v8.test.mjs
```

La sortie réelle a été observée dans la session d’exécution `87189`, clôturée avec le code de sortie `0`. La commande n’avait ni redirection vers un fichier ni option `--test-reporter=tap` : le reporter par défaut a produit une sortie textuelle, pas un artefact TAP conservé. Aucun chemin de journal sur disque n’a été observé pour cette passe. **Aucun journal n’a été reconstitué à partir du compte rendu.** Cette note décrit l’observation et ne remplace pas un journal machine. Une éventuelle exécution ultérieure enregistrée doit rester distinguée de cette première passe finale.

Les contrôles suivants ont également terminé avec le code `0`, sans sortie textuelle et sans fichier de journal :

```sh
node --max-old-space-size=320 node_modules/eslint/bin/eslint.js tests/chronology-campaign-v8.test.mjs tests/helpers/chronology-campaign-v8.mjs
node --check tests/chronology-campaign-v8.test.mjs
node --check tests/helpers/chronology-campaign-v8.mjs
git diff --check -- app/game/save.ts app/game/GameClient.tsx
```

Le contrôle ESLint appartient à la session `7455`. Les vérifications de syntaxe et de diff ont été exécutées dans un appel terminé immédiatement, sans identifiant de session persistante. Aucun fichier vide n’est présenté comme un journal original de ces contrôles.

## Portée et admissions

La recette extrait les callbacks actuels de `GameClient.tsx` et utilise les réducteurs ainsi que le stockage de campagne réels. Elle fournit les références et setters React, un stockage mémoire avec fautes explicites de quota ou de relecture, et une campagne initiale admise. Le recrutement, la progression de mission qui le justifie et la cabine du compagnon sont des données de cette admission, validées par les lecteurs de sauvegarde. Le vaisseau est obtenu par les commandes du chantier existant.

Les annulations, les arrivées, les avertissements historiques, les confirmations, les reprises et les écritures suivantes passent par les callbacks de production. Les routes choisies sont des routes adjacentes existantes dont le contact déterministe n’exige pas un combat d’abordage ; aucun contact n’est modifié ou réglé artificiellement. Le cas ancien en vol est une sauvegarde admise sans extension V8, avec reçu 19, voyage 74 et ancien consentement vers 2025.

Les dix tests couvrent notamment 24 annulations sans vieillissement, l’alerte de la quatrième arrivée, la conservation de l’identifiant du 28e départ, l’annulation du dialogue, les erreurs de stockage au départ et à l’arrivée, la transaction atomique arrivée/perte historique, le rechargement, les refus de retour en arrière, l’import/remplacement explicite et le réexamen du consentement ancien vers 2004.

Ce contrôle ne joue pas un recrutement complet, un combat d’abordage ou une campagne dans le navigateur. Il ne constitue pas un contrôle TypeScript global ni une qualification de l’ensemble du jeu. Aucun test n’a été relancé pour rédiger cette note.

## Empreintes des quatre sources gelées

Ces empreintes ont été relues après les contrôles ci-dessus. Elles identifient les quatre fichiers de ce lot, sans prétendre inventorier toutes leurs dépendances.

| Source | SHA-256 |
| --- | --- |
| `app/game/save.ts` | `496323a472401781ea0cc507f7404aaef4f715a4cacb9c32d1ecba9013437663` |
| `app/game/GameClient.tsx` | `9a7a460553f2c1387e1e72ee2a6c91895ee02df6f31379ba515a647279d45e92` |
| `tests/chronology-campaign-v8.test.mjs` | `cab2d8f8b71052b5b4e00d50206c155573f3540739d09968f6b59bfddc15cebc` |
| `tests/helpers/chronology-campaign-v8.mjs` | `51c1838fe00c3f5c814a07a6505a46158ddc1c91e4fc8414946e07925e4865c5` |

## Journal durable de la reprise racine

La reprise a enregistré une seconde passe complète à **10/10**, avec le reporter TAP et une limite de tas de 384 Mo, dans [chronology-campaign-isolated.log](../integration/chronology-campaign-isolated.log). Commande : `node --max-old-space-size=384 --test --test-reporter=tap --test-concurrency=1 tests/chronology-campaign-v8.test.mjs`. Elle conserve les mêmes quatre sources gelées. La première tentative d’enregistrement à 650 Mo a été interrompue avant ses sous-tests ; [chronology-campaign-tests.log](../integration/chronology-campaign-tests.log) reste une tentative échouée, sans être comptée comme réussite.
