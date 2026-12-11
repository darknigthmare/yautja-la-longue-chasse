# Reprise V9 — composition de V8 avec main

> Cette note décrit la préparation historique du commit de fusion `6b7c9e08`. L'exécuteur a ensuite été rétabli et le générateur officiel a été exécuté pour la continuation V9. Les résultats ultérieurs, les changements de gameplay et leurs limites sont consignés dans la [qualification V9](qualification.md) ; les instantanés et constats ci-dessous gardent leur portée initiale.

## Objet et état

Le 10 décembre 2026, la branche des parcours de vie V8 est composée avec le main publié après la PR #313. Cette opération résout le conflit Git de l'inventaire et conserve les deux parents. Elle ne modifie aucun comportement V8 et ne vaut ni admission runtime, ni résultat TypeScript, ni qualification navigateur, ni déploiement.

L'exécuteur local étant hors ligne, l'opération utilise les objets Git déjà publiés et les trois inventaires lus par l'API GitHub. **L'inventaire résultant est composé à partir de snapshots ; le générateur officiel n'a pas été exécuté pour cet arbre.** Sa génération/reproduction et les vérifications d'intégration restent à effectuer en CI sur la tête exacte après publication.

## Sources immuables

| Rôle | Commit | Inventaire Git blob |
| --- | --- | --- |
| Ancêtre commun | `c8345f74a01ef491f1145fd20d71f72c0cf04766` | `0a0b9564592ef029549f930abaf7eed107316787` |
| Premier parent, parcours de vie V8 | `f24ccb7398c66593f54a0d544f36fe1d0ad04fee` | `4d4cba75f1b160a092297698a03f9c32a3baa9c5` |
| Second parent, main après #313 | `47e43fe35612d761af98f25980b3b424db43290c` | `2091d60d9c7d5977767e55cbfec5b2a48c8d2ca1` |

L'arbre de départ est celui de V8 : `404bc9f686ea8d56720351223f157a8fcfb9e84f`.

## Contrôles de composition

La comparaison de main à l'ancêtre commun comporte **76 chemins**. La revue de préparation du parent a comparé chacun de ces chemins à V8 : **76/76 contrôles**, avec un seul chevauchement de modification, `docs/qa/current-integration-20261208/runtime-inputs.json`. La lecture locale antérieure par `git merge-tree` trouvait le même conflit, limité aux compteurs d'en-tête. Les 75 autres chemins sont incorporés avec leurs SHA de blobs exacts fournis par la comparaison GitHub. Les fichiers binaires existants ne sont ni téléchargés, ni réencodés.

Les trois inventaires ont été relus intégralement. Les contrôles vérifient pour chacun : nombre d'entrées égal à `files`, somme des octets égale à `bytes`, chemins uniques, tri ASCII, métadonnées `scope` et `baseline` strictement identiques et format `JSON.stringify(value, null, 2) + newline` identique au texte publié. Aucun garde n'est assoupli.

Les deltas d'entrées sont calculés par chemin depuis l'ancêtre commun. Le delta V8 comprend 78 ajouts et 57 modifications ; celui de main comprend cinq ajouts et six modifications. Aucun des onze chemins modifiés/ajoutés par main ne figure dans le delta V8 : **zéro chevauchement, zéro conflit divergent, zéro suppression**. L'application du delta main sur V8 conserve tous les ajouts V8, trie les entrées avec le même ordre ASCII, puis recalcule les deux totaux.

| Inventaire | Fichiers | Somme des octets |
| --- | ---: | ---: |
| Ancêtre commun | 6686 | 2760850042 |
| V8 | 6764 | 2761939162 |
| Main | 6691 | 2760878091 |
| Composition | 6769 | 2761967211 |

Ces sommes décrivent les tailles déclarées des entrées déjà qualifiées dans leurs snapshots respectifs ; elles ne constituent pas une nouvelle relecture de 2,76 Go d'assets. La présente note et les preuves ne sont pas ajoutées artificiellement au périmètre de l'inventaire.

### Onze entrées de main appliquées à V8

| Chemin | Opération | Octets résultants | SHA-256 conservé |
| --- | --- | ---: | --- |
| `app/dev/client.tsx` | Modification | 12301 | `b8c44181e7fc3cb3f8e3c19b59b6872569462a48b72e668cccc2e1ae70694f3e` |
| `app/dev/exercise-fixtures.ts` | Modification | 13587 | `d154da371db5310413ce5ad88e2dab457078af5d6c30d732aef62d61e8c8b453` |
| `app/dev/exercise.tsx` | Modification | 13447 | `8e8c58171fc6ad48fec44d7b7e4ccba7de69bd07a2038500389062927de40e21` |
| `app/dev/recent-additions-panel.tsx` | Ajout | 3564 | `5b7d07a8590b61e336e4a8225879f9afd187f1e4b6a26ee25e89bdae7b8a9cd7` |
| `app/dev/recent-additions.module.css` | Ajout | 3531 | `18b0bb4eac0e743ca3ac4db0a4a5fdaa58eb5baaf4802bd356368e8dba7e7690` |
| `app/dev/recent-additions.ts` | Ajout | 14184 | `02971df154e59d977f7a8d3d9c9455bedaf9b4e48950448923f0918d6b8ab5dc` |
| `app/dev/reserve-exercise.tsx` | Ajout | 2826 | `6c52dd05b7df28844c9d99073422a896975c6f05a921a929ed245212f14a7e24` |
| `app/dev/reserve-fixture.ts` | Ajout | 707 | `5f764b1cce3ceb68ed391b3dba13847e62fcdc62f501ffdbbd362f73bdf41894` |
| `app/dev/updates.ts` | Modification | 27767 | `34eca43a98f6934080ec645e726e6fa8ab2fb024c8b3f136fc130ad721053c52` |
| `app/game/ReserveHuntCommandV1.tsx` | Modification | 49307 | `31fb245140ce053c35b574845e6bcfd3fd5fd9fb6df162951c326d2986b35a5a` |
| `app/game/ReserveHuntFieldV2.tsx` | Modification | 104197 | `441d1fa00ad773c8e46c0efc2128e5a50dd846d492df9d1338eace46396fe9df` |

## Conservation des preuves et des admissions

L'arbre V8 sert de base et aucun chemin n'est supprimé. Les 75 objets de main incluent ses archives historiques et reçus officiels, conservés à leurs octets publiés. Les anciennes admissions conservent leurs références d'origine : elles n'admettent pas ce nouvel arbre par la seule fusion. L'inventaire V8 exact reste accessible au premier parent ; l'inventaire main exact reste accessible au second parent. Les rapports V6, V7 et V8 ne sont pas réécrits en preuves d'une exécution qui n'a pas eu lieu.

Les workflows applicables, dont `life-paths-v3.yml` et son `npx tsc --noEmit --incremental false`, restent inchangés. La génération officielle, la reproduction indépendante, l'éventuelle admission et les tests comportementaux devront porter sur le commit composé ou sur son successeur précisément identifié.

## Objets main incorporés à l'identique

| Chemin | Blob Git |
| --- | --- |
| `app/dev/client.tsx` | `f8427745e139230209b08ba1945eae31f07bcda4` |
| `app/dev/exercise-fixtures.ts` | `d6faaa696c713cd59dd6ee587458b2da625f59fa` |
| `app/dev/exercise.tsx` | `0b62b00592693faebe5462f0b3d2d5d46e6f0297` |
| `app/dev/recent-additions-panel.tsx` | `92f2ec971edc99887e608f0d700fc558a2181937` |
| `app/dev/recent-additions.module.css` | `bd3f2317b19d95471d77ef1825dc81ed21f0b05e` |
| `app/dev/recent-additions.ts` | `476f5317673619faa101d281b9c5bbfe8ac0353a` |
| `app/dev/reserve-exercise.tsx` | `edfab7cc756cb8df64af4f178e46e388e7052bb4` |
| `app/dev/reserve-fixture.ts` | `dc01e5973e06f8f76d9f47f15bfbe67957dfcf94` |
| `app/dev/updates.ts` | `eebc81690fd4800c9b50d150aeddf813c0670a4d` |
| `app/game/ReserveHuntCommandV1.tsx` | `f83ad344be91d64c786d507d2415e58e85a0fdca` |
| `app/game/ReserveHuntFieldV2.tsx` | `b1ae80656bd51548d4923b05b03a8ef487ba5e1d` |
| `docs/dev-travel.md` | `e83d33cb036eb3f60707ac4fe7415f08c03a4e35` |
| `docs/qa/current-integration-20261208/README.md` | `5dff9f5e20bf8cf47d38f68b6f79f2d885a38177` |
| `docs/qa/current-integration-20261208/admission.json` | `16f0d3bc52d298cabb8d952758be9a9d6339aa67` |
| `docs/qa/current-integration-20261208/candidate-review.json` | `6c535f57eae1b4131a302731a7db3a82801ea25a` |
| `docs/qa/current-integration-20261208/history/daca980d/README.md` | `1c4e822b846fa4d0d77027ba2bf850f9e762054f` |
| `docs/qa/current-integration-20261208/history/daca980d/admission.json` | `21afb3c942654bad9de318edbf4736e587faa0ef` |
| `docs/qa/current-integration-20261208/history/daca980d/ancestry-f10d72cb-addendum.json` | `4973659a701b299b75012fea6690ba99d8d0efd4` |
| `docs/qa/current-integration-20261208/history/daca980d/candidate-git-byte-review.json` | `4070508b7420a1f3e6d6725db8d0e350a6a3939c` |
| `docs/qa/current-integration-20261208/history/daca980d/candidate-review.json` | `081fe0a57d1f9a2524c3aed40cdabd261f9bbc51` |
| `docs/qa/current-integration-20261208/history/daca980d/consolidation-regressions.log` | `8e8e4489ec82d316259c568333732c4f7d734812` |
| `docs/qa/current-integration-20261208/history/daca980d/current-source-check.log` | `5f9dd8ac666f3ef5dc6642b515f20e59877a2300` |
| `docs/qa/current-integration-20261208/history/daca980d/incoming-pr307-5cbc1dbf.json` | `814b7e5e52a26bb929bdf3c84d900257bf9ba02e` |
| `docs/qa/current-integration-20261208/history/daca980d/official-artifact-11ddb605.zip` | `83389ca8e3501099d2de95a3573685bea55c21e6` |
| `docs/qa/current-integration-20261208/history/daca980d/official-artifact-1c60a7b9.zip` | `f77d48b5bec8fbcf48ce6307c109b5449e8f0ed5` |
| `docs/qa/current-integration-20261208/history/daca980d/official-artifact-1e3f1ed4.zip` | `569fa283b4ac8cb388e6294f5dc4aa71d242a8e8` |
| `docs/qa/current-integration-20261208/history/daca980d/official-artifact-2bb340e4.zip` | `f25831ff4e2db5319830c00551f180da49d7d8d6` |
| `docs/qa/current-integration-20261208/history/daca980d/official-artifact-5397f06e.zip` | `9a0e64805c8627863a644cfc764dc9032095c133` |
| `docs/qa/current-integration-20261208/history/daca980d/official-artifact-5ad1aa6b.zip` | `263ed2726d284911f30ac53a82abd1f8cb0b813f` |
| `docs/qa/current-integration-20261208/history/daca980d/official-artifact-75986d47.zip` | `6b80232249d9777ce08e6924ba8bc12c3cd3e321` |
| `docs/qa/current-integration-20261208/history/daca980d/official-artifact-9a09e65a.zip` | `3ca6dd2f28c17080e13f39b2bf1e584900c5c51f` |
| `docs/qa/current-integration-20261208/history/daca980d/official-artifact-b03ae7f0.zip` | `688160a1eb34e342bd2f8e7846b0738a24289dd3` |
| `docs/qa/current-integration-20261208/history/daca980d/official-artifact-bb237ada.zip` | `ecff2ff51fb699f841c1be6a953954d7e5129435` |
| `docs/qa/current-integration-20261208/history/daca980d/official-artifact-daca980d.zip` | `c2bccb0aa06d3f7ab175a7aa41a2119a7da7a264` |
| `docs/qa/current-integration-20261208/history/daca980d/official-artifact-f33a2902.zip` | `288d1847e24654d44c26059aa9d871aba7e72f4f` |
| `docs/qa/current-integration-20261208/history/daca980d/official-job.log.gz` | `6d8695b63cfbff86faa462b6ace49bdcf8f63fe4` |
| `docs/qa/current-integration-20261208/history/daca980d/official-job.receipt.json` | `aea1072f0467d62eeb7c81641a1debb578b00a2f` |
| `docs/qa/current-integration-20261208/history/daca980d/official-jobs.json` | `f8cd4893aa3a03ada2758e4902b55083206f752c` |
| `docs/qa/current-integration-20261208/history/daca980d/previous-admission-archive.json` | `f15210d4da3919b474b3ba78cd96fb7234a23682` |
| `docs/qa/current-integration-20261208/history/daca980d/recovery-proof-attachment.json` | `c17c9d1764f61625b50f1c3eb0b2c76dacc85bf0` |
| `docs/qa/current-integration-20261208/history/daca980d/recovery-provenance.json` | `c9ba8b28a1c95d2bae1edd04f31be01f19382c96` |
| `docs/qa/current-integration-20261208/history/daca980d/recovery-published-admission.json` | `e30865c16755bbf4b8ac963b6d24431cd261954f` |
| `docs/qa/current-integration-20261208/history/daca980d/recovery-spec.json` | `e2a6aceebe2c589d089f9493dcf1bdc9193b3d81` |
| `docs/qa/current-integration-20261208/history/daca980d/remote-evidence.json` | `f41a0927fea32a4c87c659048cc617f959fe960b` |
| `docs/qa/current-integration-20261208/history/daca980d/root-review.json` | `06a7568922792b50871d9e504cc0955499b18a2c` |
| `docs/qa/current-integration-20261208/history/daca980d/runtime-generator-receipt.json` | `2287c942d88a90d3a9c786cbcaccceac302cb625` |
| `docs/qa/current-integration-20261208/history/daca980d/runtime-generator.log` | `bf295e0f57064a17725ec66ac9e0b01aa45547af` |
| `docs/qa/current-integration-20261208/history/daca980d/runtime-inputs.json` | `0a0b9564592ef029549f930abaf7eed107316787` |
| `docs/qa/current-integration-20261208/history/daca980d/runtime-reproduction.log` | `485b6f7c136e0b9a4990721b1ad2f42c94bfe7cd` |
| `docs/qa/current-integration-20261208/history/daca980d/secondary-current-source-check.log` | `5bc031ece2d157880ae034cf616d11c721be7389` |
| `docs/qa/current-integration-20261208/history/daca980d/secondary-delta-git-byte-checks.json` | `ac2f7fbabbe75f29d9b43ef87ec9a0653ca1c1fc` |
| `docs/qa/current-integration-20261208/history/daca980d/secondary-generator-receipt.json` | `c55e12f831cee19a0e4dc71c0da09cbc888c8a2f` |
| `docs/qa/current-integration-20261208/history/daca980d/secondary-runtime-reproduction.log` | `40695cfc8caa51bdea01dcb66c84e8db4795498d` |
| `docs/qa/current-integration-20261208/history/daca980d/secondary-source-inputs.json.gz` | `f2a4c98a6fd5927c7dac2fc5381aca2f2886f177` |
| `docs/qa/current-integration-20261208/history/daca980d/source-check-recovery.log` | `5bc031ece2d157880ae034cf616d11c721be7389` |
| `docs/qa/current-integration-20261208/official-artifact-74a20326.zip` | `4244871786227aa122bad5e6e926d852a9868fd6` |
| `docs/qa/current-integration-20261208/official-evidence-74a20326.json` | `4955f70f3e8abc5988a5669073ca4ddadcad2b61` |
| `docs/qa/current-integration-20261208/official-job-74a20326.log.gz` | `f3c5f13bb5f495af3d322af5cc7b2bc642ca277e` |
| `docs/qa/current-integration-20261208/previous-admission-archive.json` | `d19c6ba8141f18ee1e8a1a1a1e5c35839d814faf` |
| `docs/qa/current-integration-20261208/root-review.json` | `31c98d53de2589375a5420851c8173d3b671e1de` |
| `docs/qa/current-integration-20261208/runtime-generator-receipt.json` | `405ed4cafe85a55ca1cf493c798a1b9fe65047d1` |
| `docs/qa/current-integration-20261208/runtime-generator.log` | `e17e889c73e3fbb6529085604d78e0b4e15f267f` |
| `docs/qa/current-integration-20261208/runtime-reproduction.log` | `1c0620e0031700c805d81a1de4a65f0ffa78efc5` |
| `docs/qa/dev-recent-20261210/README.md` | `2222c506f820997891087db4b85d254f88c2b783` |
| `docs/qa/dev-recent-20261210/browser-harness.mjs` | `6cf01436420c0789de3fb8b3bb27c6acd14efd7b` |
| `docs/qa/dev-recent-20261210/browser-report.json` | `5e746f5264ce4673d8086b5e5ad83eb344d0f003` |
| `docs/qa/dev-recent-20261210/ci-targeted-tests.log` | `5b49e4a9bc7680d6bd12c98716484343d2e8829b` |
| `docs/qa/dev-recent-20261210/recent-desktop.png` | `12bfa059ceb5477ced71f023cc79474b14dbfbc5` |
| `docs/qa/dev-recent-20261210/recent-mobile.png` | `ba7236fc7d8e70866db72de8f9b2605c2470231d` |
| `docs/qa/dev-recent-20261210/tests.log` | `64c89169404cddb2f3cd30bca0ce90af1109e54e` |
| `docs/qa/dev-recent-20261210/typecheck-targeted.json` | `929c95899f3ada3581017a99351e744887ca8297` |
| `docs/qa/dev-recent-20261210/typecheck-targeted.log` | `e1c8f635e9c2a8cb2747998d67ee6243e5164e1e` |
| `docs/qa/dev-recent-20261210/typecheck-targeted.mjs` | `15ad4cd4133645f3697085026552f0c5e68a7195` |
| `tests/dev-travel-hydration.test.mjs` | `c0ca7f56dab75072969923b97bb57a8d51e49f2b` |
| `tests/dev-travel-recent-additions-20261210.test.mjs` | `20551e4692e0114907c4869d2456b9881b4e5ff3` |
