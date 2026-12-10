# Complément V15 — correction du rétrécissement TypeScript

Le [workflow d’abordage 48111756888](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48111756888) du commit `ccc8a2fe3eef6db16cdea41c32c177e65c214e2a` a réussi les **282 tests** et **ESLint sur les neuf fichiers**, puis a signalé deux diagnostics TypeScript dans le nouveau module de règlement : `TS2339` sur `resolution.result` et, par conséquence, `TS7006` sur un identifiant d’acolyte. Ce contrôle distant a donc révélé une erreur de code, distincte des limites mémoire locales documentées dans le rapport initial.

## Correction

L’appel devient `isBoundedJsonValue(resolution as unknown)`. Le prédicat vérifie toujours la même valeur et conserve les mêmes limites JSON. Il ne rétrécit plus l’union déclarée de `SpaceTravelContactResolutionV1` vers `JsonValue`, ce qui éliminait sa branche contenant l’interface de résultat. Aucun contrôle à l’exécution, aucune règle ESLint ni aucune option TypeScript n’est supprimé.

## Vérification après correction

- **22/22 tests V15** du règlement et des callbacks exacts de GameClient réussis : [journal](typecheck-followup-tests.log).
- **ESLint du seul fichier modifié** réussi, code 0 et sortie vide.
- JavaScript émis pour le module **identique octet pour octet** avant et après correction.
- Bundle JavaScript complet du parcours navigateur (**8 490 436 octets**) et CSS (**49 849 octets**) **identiques octet pour octet**, construits avec les options exactes du parcours V15.
- Parmi les 28 sources enregistrées par le parcours navigateur, 27 sont inchangées. La seule différence de source est l’assertion TypeScript, effacée du code exécuté.

Les empreintes avant/après, les options de construction et les commandes exécutées figurent dans [typecheck-followup.json](typecheck-followup.json). Pour la comparaison, la version initiale exacte du module est chargée depuis `git show ccc8a2fe3eef6db16cdea41c32c177e65c214e2a:app/game/systems/shipBoardingCampaignSettlementV15.ts`, puis substituée à ce seul fichier par un plugin `onLoad` d’esbuild. La construction corrigée charge les fichiers courants. Tous les fichiers JavaScript et CSS produits sont comparés en mémoire.

## Portée des preuves

Le [rapport navigateur brut](result.json), ses dix captures et l’index initial restent inchangés et rattachés à leurs empreintes originales. Ce complément atteste l’identité du code exécutable après la correction de type ; il ne prétend pas qu’un nouveau parcours navigateur a été lancé. Les limites de rendu logiciel et de scénario contrôlé restent celles du [rapport V15](../../../docs/ship-boarding-v15-validation-20261208.md).

La qualification finale exige toujours le passage des **282 tests**, d’**ESLint sur les neuf fichiers** et de **`npm run typecheck` complet** dans le workflow d’abordage du commit corrigé. Son résultat est à lire sur cette exécution GitHub Actions et dans la description de la PR ; le succès n’est pas anticipé dans ce document.
