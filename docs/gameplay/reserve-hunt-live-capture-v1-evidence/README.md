# Réserve — preuves de capture vivante et d’admission

Ces preuves concernent le lot de la [PR #300](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/300), destiné à `integration/all-prs-prosthetics-20261208`. Elles décrivent les exécutions ci-dessous, pas une validation complète du jeu ni une publication sur `main`.

Le [contrat du lot](../reserve-hunt-live-capture-v1-20261209.md) décrit les règles de capture, d’identité, d’admission et de sauvegarde. La [provenance structurée](source-provenance.json) conserve les empreintes des fichiers modifiés et la correspondance des commits.

## Code exécuté

La publication par les objets Git change les métadonnées des commits. Les blobs et les arbres publiés ont été vérifiés contre leurs SHA Git locaux.

| État | Commit local | Commit publié | Arbre identique |
| --- | --- | --- | --- |
| Implémentation et première sélection Node | `74a14edf1109774f5a07ada790b37e7627dd918d` | `78b1a18cb573ecf02007dce5c15c7b699ab4e0b5` | `71d9a3c984a14cbbf0a7b3d2111c3f76fd3f6bb1` |
| Harnais corrigés, rejeu ciblé, comparaison et premier navigateur complet | `f6e8a1a2f02720155a252adfe323a695a33b0ab7` | `9c9a8da95fe61ed4db066f41cc4d37da05bd7c6a` | `42e1c7764adebc768a06481666348f64b3856b21` |
| Composant de duel corrigé et navigateur final | `42b86b0c568aa22e7248342819212681cac79e11` | `4fb4b96c6ac7346aa8356d2ce59de3591855e98e` | `6049a4dbed9edbb5aaadd2de4c736303a4f19da5` |
| Raccords partagés et couverture CI élargie | `5c6d52d6db60bd320495e292922605d2bf692c57` | `982e47b62dd06abb9a5671a8f46663418b31ebdf` | `463dfcf3aba642d99c24e8f19fd0f70d1851a3df` |

Base de comparaison : `421688b0a9f614d7d25589a84ac86c98ffd0bbea`. La correction des deux harnais et leur inscription au lint n’ont changé aucun fichier `app/**`. Les commits de documentation et de preuves peuvent suivre ces commits sans modifier les sources exécutées.

## Résultats locaux et contrôle global

| Contrôle | Résultat observé | Preuve |
| --- | --- | --- |
| Première sélection Node, 39 fichiers | 386 réussites sur 397 ; 11 `ReferenceError` dans deux anciens harnais GameClient | [Journal brut](node-tests-first-pass.log), [manifeste initial](verification-first-pass.json) |
| Rejeu des deux harnais corrigés | 32/32 réussis, dont trois nouveaux cas ; toutes les assertions historiques conservées | [Journal brut](node-harness-replay.log) |
| Compatibilité avec la base | 33 scénarios, 12 027 états et 11 984 ticks conformes | [Rapport](legacy-comparison.json), [journal](legacy-comparison.log) |
| Navigateur final | 25/25 contrôles, trois scénarios, aucune exception de page ni ressource manquante | [Rapport](browser/report.json), [journal](intake-browser.log) |
| ESLint consolidé local, 57 fichiers | Sans verdict : mémoire V8 épuisée, signal `SIGABRT` / retour `-6`, avant diagnostic ESLint | [Journal](eslint-oom.log), [résultat du processus](eslint-oom-result.json) |
| TypeScript local avec GameClient | Sans verdict : processus interrompu, retour 137 avant diagnostic | [Journal](typecheck-gameclient-interrupted.log), [runner exécuté](diagnostics/typecheck-gameclient-runner.cjs) |
| TypeScript local borné Réserve/Endgame | Sans verdict : processus interrompu, retour 137 avant diagnostic | [Journal](typecheck-reserve-interrupted.log), [runner exécuté](diagnostics/typecheck-reserve-runner.cjs) |
| Graphe TypeScript global CI sur `9c9a8da9` | Réussi, job `148353903204` du run `48318378407` | [Journal brut CI](ci-initial-typecheck.log), [run](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48318378407) |

Le premier passage Node est conservé comme échec diagnostiqué. Son rapport n’est pas réécrit en réussite après correction. Le rejeu ciblé ne se présente pas comme une nouvelle exécution consolidée de 400 tests. La CI initiale a effectivement passé 400 tests, le graphe TypeScript global et les quatre recettes (88 + 31 + 97 + 25 contrôles), mais son job a échoué sur quatre diagnostics lint du duel. Le correctif passe son lint ciblé, 23 tests et le navigateur à 25 contrôles. La configuration finale conserve ces gates et ajoute 18 fichiers de régression des callbacks partagés ; elle vérifie 80 fichiers de lint. Son état courant et les résultats du dernier commit sont accessibles dans les [contrôles de la PR](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/300/checks).

### Commandes locales qualifiantes

```sh
node --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/reserve-hunt-routing-v1.test.mjs tests/save-social-reconciliation.test.mjs
node scripts/qa-reserve-canopy-legacy.mjs /tmp/reserve-intake-final-20261209/legacy-comparison.json 421688b0a9f614d7d25589a84ac86c98ffd0bbea --include-continuation
RESERVE_QA_CHROMIUM=/tmp/chromium RESERVE_INTAKE_QA_OUTPUT=/tmp/reserve-intake-post-lint-20261209/browser node --experimental-strip-types scripts/qa-reserve-intake-browser.mjs
```

L’environnement local utilisait Node `v24.22.3`. La CI utilise Node 22 et le Chromium sélectionné par la version verrouillée de `playwright-core`.

## Recette navigateur finale

Exécution du 9 décembre 2026, de **15:09:43 à 15:10:26, heure de Paris** (14:09:43 à 14:10:26 UTC), avec Chromium **158.0.8127.0** et le mode **`dev-shm`**. Résolutions : 1440 × 900 et 390 × 844. Les 866 empreintes de sources et les 80 empreintes de ressources natives demandées sont restées identiques pendant l’exécution.

Les [checkpoints joués](browser/played-checkpoints.json) consignent les prérequis déclarés et les actions préparatoires. Les [reçus navigateur](browser/browser-receipts.json) conservent les commandes, les décisions de persistance et les sauvegardes finales relues.

1. Sur grand écran : reprise d’une capture en cours, réponses aux signaux, prise au filet, reçu individuel, quota refusé, réessai exact, admission unique, rechargement, déploiement, recapture physique, retour et archivage du même individu.
2. Sur mobile : seize places occupées par des acquisitions jouées, nouvelle prise conservée à bord, motif de blocage visible, absence de débordement horizontal et conservation après rechargement.
3. Sur grand écran : lecture de confirmation perdue après écriture du primaire, puis rapprochement par le réessai exact sans seconde écriture primaire ni doublon.

### Captures brutes

- [Prise au filet](browser/desktop-capture-net.png)
- [Prise en attente d’admission](browser/desktop-pending-capture.png)
- [Refus et bouton de réessai](browser/desktop-admission-retry.png)
- [Panneau de sélection en stase](browser/desktop-stasis-selection.png)
- [Recapture physique avant la pause](browser/desktop-field-recapture.png)
- [Retour du même individu](browser/desktop-return-same-individual.png)
- [Stase pleine sur mobile](browser/mobile-full-stasis-pending.png)

La [revue visuelle](visual-review.md) distingue les éléments effectivement visibles, les limites du cadrage et la portée technique de cette inspection.

## Portée de la preuve

La source de capture est la rencontre Endgame à signaux existante de Nivalis-K. Le navigateur monte les composants de production et le writer dans une fixture isolée ; il ne monte pas l’application GameClient entière. Les harnais exécutent séparément les vraies déclarations de navigation et de persistance de GameClient. Cela ne remplace pas un parcours navigateur complet de l’application.

Le rang, l’honneur, le solde, les deux succès planétaires précédents et la prospection archivée sont des prérequis déclarés. La fondation du clan et l’acquisition du vaisseau V161 passent par leurs réducteurs réels avant l’ouverture de la page. La capture source et la sortie Réserve sont ensuite effectivement jouées.

Le pilote de recapture consulte l’état complet, y compris les coordonnées hors perception. Il modifie uniquement un clone privé de navigation, puis envoie de vraies touches à la simulation. Il ne valide pas la découverte humaine des pistes ou la perception des cibles. Aucun résultat, déplacement, dommage ou captif n’est injecté dans la simulation vivante.

Les protections de sauvegarde valident la cohérence locale des transitions et des imports ; elles ne constituent pas une signature cryptographique contre la réécriture extérieure d’une sauvegarde. L’identité consommée reste fermée après l’élagage de l’historique.

## Tentatives diagnostiques antérieures

La première tentative navigateur s’est arrêtée au bundling d’URLs CSS natives ; la recette traite désormais les URLs `/game/*` comme externes et sert les ressources suivies. La [tentative 02](diagnostics/browser-attempt02-report.json) s’est arrêtée sur `Target crashed` après sept contrôles : la cause de cet arrêt n’est pas établie. La [tentative 03](diagnostics/browser-attempt03-report.json) a révélé un défaut du pilote : le maintien prématuré de la touche partagée `E` déclenchait le retour. Le pilote attend maintenant l’action contextuelle de capture avant de maintenir cette touche ; les règles de jeu et les assertions n’ont pas été assouplies.

La recette complète précédente a ensuite passé 25 contrôles. Le présent rejeu final inclut le helper SSR actualisé et la capture du caisson sur le terrain avant l’ouverture de la pause. Les journaux diagnostiques sont conservés sans être présentés comme des preuves qualifiantes de l’état final.


## Raccords des callbacks partagés et limites locales

Le verrou de capture ajoute des dépendances aux vraies fonctions de GameClient. Les harnais qui extraient ces fonctions montent maintenant leurs vraies déclarations avec le [helper commun](../../../tests/helpers/game-client-capture-write-v1.mjs). Les assertions existantes sont conservées. Le stockage des hooks est fourni par les harnais ; le détecteur et le tracker ne sont pas remplacés par des fonctions inactives. La référence et l’état persistent pendant une session de test.

Le premier rejeu des deux harnais adjacents a obtenu 29/31, puis signalé deux restaurations `Object.assign` incompatibles avec une propriété en lecture seule. Le setter a été raccordé au vrai setter extrait. Le passage élargi a ensuite franchi les cas de retour régional et de compagnons, mais son résultat global reste en échec : **199 entrées TAP, 183 réussies, 14 références anciennes absentes et deux workers interrompus par SIGKILL**. Ces derniers correspondent aux flux de vaisseau et aux contrats Homeworld ; aucune cause n’est attribuée au signal. Le [journal](node-shared-callback-replay.log) et le [manifeste](shared-callback-verification.json) conservent les sources exécutées sans les réécrire en résultat final.

Les dépendances chronologiques et l’état de session manquants de BUILD5 et des soutiens existaient avant le verrou. Ils sont raccordés aux vrais modules. Le [rejeu ciblé](node-legacy-closure-replay.log) confirme les trois cas BUILD5 ; le worker des soutiens a été interrompu avant verdict. La CI consolide de nouveau les 18 fichiers complets sur le dernier commit.

Le [lint des 21 fichiers ajoutés](eslint-shared-callback-result.json) réussit, puis le [lint ciblé des quatre derniers changements](eslint-closure-and-culture-replay.log) réussit. Les interruptions locales du graphe complet ne sont pas requalifiées en succès. Les recettes culture réutilisent les mêmes déclarations extraites et ajoutent des destinations de sortie configurables pour conserver les preuves antérieures.

Deux recettes culture auxiliaires restent **non qualifiantes localement** : le premier lancement Endgame s’est arrêté avant assertion sur `Page crashed` ; après arrêt d’esbuild et sélection mesurée de `/dev/shm`, le [rejeu](diagnostics/culture-endgame-replay-report.json) a passé treize contrôles puis s’est arrêté au dernier rechargement mobile sur `Page crashed`. Sa cause n’est pas établie. La [recette du chef de clan](diagnostics/culture-leader-process.json) a été interrompue avec le retour 137 avant rapport. Ces limites ne sont pas masquées par le succès de la recette Réserve principale, qui reste documentée séparément. La factory de callbacks du script de cycle de chasse est vérifiée par le test de conservation ; son parcours physique complet n’a pas été rejoué dans ce lot.
