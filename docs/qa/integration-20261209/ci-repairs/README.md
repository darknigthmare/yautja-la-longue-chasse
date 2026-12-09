# Corrections CI et recettes ciblées — 9 décembre 2026

Les contrôles locaux réussis sont **30 tests du pipeline**, **11 tests des harnais d'équipement**, **17 scénarios du nuancier** et **6 familles de contrôles du gantelet**, comprenant 54 modèles et 24 configurations de rig. Le build de production et le nouveau déploiement Vercel restent à qualifier.

Les recettes ont utilisé l'arbre de travail local après l'intégration `8ede58f567779ba1f728babbff3266a0b33d5d14`, avec les corrections encore non commitées. Le `sourceCommit` du rapport gantelet identifie les **blobs des assets servis**. Les empreintes des fichiers réparés sont dans [manifest.json](manifest.json). Cette preuve locale devra être complétée par les checks du commit publié.

## Diagnostic distant antérieur

Le diagnostic conservé concerne la tête `b0c64bb598737da206af4458fe145f2de8c39362` de la [PR #291](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/291). À ce relevé, 73 workflows avaient terminé : 63 réussis et 10 échoués. Les extraits et identifiants sont conservés dans [remote-diagnostics-b0c64bb.json](remote-diagnostics-b0c64bb.json).

| Blocage observé | Preuve et cause | Correction locale |
| --- | --- | --- |
| Build GitHub, contrôle des raccords | [Job 147963216754](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48204016992/job/147963216754) : compilation Webpack réussie, puis `Running TypeScript` et épuisement du heap JavaScript sous le plafond de 3 GiB. Le même arrêt apparaissait dans les jobs d'intérieur du vaisseau, arrivée planétaire et voyage développeur. | La politique conditionnelle vise désormais 4 GiB d'old space lorsque la sonde confirme une réduction effective. Les budgets déjà inférieurs restent préservés. |
| Vercel | Déploiement `dpl_DQ8zWCdzMgQMJDarzrGy9RkNKVd1`, même tête : `out_of_memory`, Worker Next terminé par `SIGKILL` sur machine 2 cœurs / 8 Go. Clone de 27 min 11,731 s. La sonde avait ramené le heap effectif de 8 384 à 3 264 MiB. | Le parallélisme natif est borné séparément du parallélisme des modules Webpack. Son efficacité réelle sur ce déploiement reste à mesurer. |
| Régressions V94 ciblées | [Job 147963216608](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48204016968/job/147963216608) : deux tests chargent le vrai Worker Next, mais ce job n'installait pas les dépendances. | Ajout du lockfile au checkout et de `npm ci --ignore-scripts --no-audit --no-fund`. Les tests du Worker restent actifs. |
| Nuancier | [Job 147963215430](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48204016835/job/147963215430) : blocage après la première couleur. Le harnais attendait `data-user-part-colored`, marqueur de l'ancien composant ; le renderer courant utilise les surfaces composées V251. | Les identités des calques visibles et des surfaces composées attendues sont dérivées des API courantes. La recette attend chaque surface V251 prête et le décodage de toutes les images. |
| Gantelet V140 | [Job 147963213692](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48204016426/job/147963213692) : le harnais exigeait le SVG Jungle Hunter de 256 pixels, tandis que le renderer chargeait sa découpe PNG native enregistrée. | Résolution des sources via `hunterNativeAccessoryForSource`, dimensions depuis les blobs PNG/SVG, matrices ramenées au repère de l'avant-bras animé et contrôle des charnières. |

Les échecs historiques de temps limite et de mémoire sont distincts. Les résultats locaux ci-dessous ne remplacent pas ces anciens résultats distants et ne les transforment pas rétroactivement en succès.

## Politique mémoire conservant les étapes de production

`scripts/build-production-v94.mjs` conserve la vérification TypeScript, la minification et les huit étapes de production. Les options non liées à la mémoire, les préchargements et la priorité des arguments Node restent testés. Aucun contrôle n'a été désactivé.

Le minificateur installé de Next 16.3.5 soumet ses tâches indépendamment de la limite des modules Webpack. Les liaisons natives utilisent une tâche N-API asynchrone, comme le montre la [source Next 16.3.5 du minificateur](https://github.com/vercel/next.js/blob/v16.3.5/crates/next-napi-bindings/src/minify.rs). Le processus Next reçoit donc `UV_THREADPOOL_SIZE=1` par défaut, avec conservation d'une valeur explicite 1 ou 2. Les autres étapes gardent leur environnement. Il s'agit d'une correction à qualifier par un build mesuré, sans promesse préalable de durée ou de RSS.

Le premier diagnostic TypeScript local, exécuté avec 4 GiB d'old space, s'est terminé sans OOM : pic RSS de **4 080 180 KiB**, heap utilisé final de **3 814 438 056 octets**. Son code de sortie est toutefois **2** : 24 erreurs provenaient des JSON The Pit et des fichiers de configuration encore absents du checkout partiel, puis de leurs erreurs de types en cascade. Le [journal de ce diagnostic](typecheck-memory-diagnostic.log) est conservé comme mesure mémoire, **pas comme validation TypeScript**. Une nouvelle exécution isolée sur les sources entièrement présentes reste nécessaire.

## Résultats locaux conservés

| Contrôle | Résultat observé | Portée |
| --- | --- | --- |
| [Pipeline](pipeline-30-tests.log) | 30 tests réussis, aucun échec ni test ignoré | Politique de mémoire, propagation au vrai Worker Next, options conservées, arrêt sur erreur et ordre des étapes. |
| Harnais d'équipement | Poignets : 5/5 ; Golden Angel : 6/6 | 64 configurations Viper, 128 configurations de caster et 384 matrices de pièces ; 24 configurations du fourreau et 24 combinaisons Feral/Golden/arme active, plus chargement, persistance et travail de terrain. |
| [Nuancier](pigments-browser-report.json) | 17/17 scénarios ; 60 assets ; aucun asset manquant ; aucune source modifiée pendant la recette | Pixels et alpha, géométrie, sélection des références, exceptions locales, persistance/rechargement, clavier, contrôles verrouillés et mobile. |
| [Gantelet](gauntlet-browser-report.json) | 54 modèles ; 118 sources de gantelets distinctes ; 24 configurations ; 397 assets natifs servis ; aucune erreur JavaScript ni source manquante | Six morphologies, six poses choisies, deux orientations et deux types de sources — découpe native Jungle Hunter et vecteur Wolf — avec charnières, lames indépendantes et viewport mobile de 390 pixels. |
| [ESLint](eslint.log) | Code de sortie 0 ; aucune erreur ; trois avertissements préexistants dans la déstructuration du comparateur de géométrie du nuancier | Les cinq fichiers JavaScript/TypeScript réparés. |
| Diff ciblé | `git diff --check` réussi | Les six fichiers de correction et les preuves ajoutées. |

Les matrices du gantelet sont comparées à la référence calculée puis sérialisée par le même CSSOM. Cette étape absorbe uniquement l'arrondi du navigateur sur les pourcentages, y compris au-delà de 100 % dans les poses miroir. Les erreurs admissibles dans le repère du bras sont dérivées de cet arrondi mesuré. Les contrôles de source, de dimensions, de pivot et d'immobilité du boîtier lors de l'ouverture restent imposés.

Les deux harnais d'équipement ont été exécutés séquentiellement avec un heap de 768 MiB. Le [premier passage](render-harness-initial-diagnostic.log) contient les cinq succès du test de poignets et trois succès sur six pour Golden Angel ; les trois erreurs Golden révélaient le même export manquant `modularWeaponMeleePose`. Après son raccordement au véritable module, [Golden Angel seul a passé ses six tests](golden-harness-6-tests.log). Le premier journal reste un diagnostic intermédiaire, avec ses échecs visibles.

`produced-arsenal-wrist-side.test.mjs` expose désormais les fonctions réelles du sac dorsal Feral. `golden-angel-scabbard-render-v252.test.mjs` suit la chaîne actuelle des renderers, visions, expressions faciales, mouvements et gestes. Ses anciens substituts de travail de terrain ont été retirés : la fixture enregistre une proie, réalise l'analyse puis démarre un dépeçage à pas de 1/60 s par les règles de production. Les peintures du corps restent les marqueurs d'observation déjà présents dans ce test de matrices ; les contrôles d'ordre, de clips, d'alpha et de libération des mains sont conservés.

Le serveur du gantelet vérifie les modes et empreintes des blobs Git. Le préchargement local de 397 blobs uniques correspondant aux 471 chemins V3 du rig a ajouté environ 4 MiB à Git et a évité de compter les téléchargements à froid comme du temps d'interface. Aucun pixel de remplacement n'est servi.

## Captures inspectées

Les deux captures copiées ici ont été ouvertes et inspectées visuellement le 9 décembre 2026. Les originaux complets et les autres étapes restent dans les sorties locales de la recette.

- [Nuancier Hydra appliqué au plastron](pigments-hydra-armour.png) : panneau de pigments lisible, personnage conservé visible en entier dans son cadre, changement de couleur visible sur le plastron, masque et cape conservés. Les contrôles automatisés établissent séparément la conservation de l'alpha et de la géométrie.
- [Gantelet Jungle Hunter natif ouvert](gauntlet-native-open.png) : avant-bras et capot ouvert visibles dans le banc de poses, personnage et équipement effectivement chargés. Cette capture est centrée sur le montage du gantelet ; le bas des pieds arrive à la limite du viewport. La correspondance exacte avec les accessoires des films n'est pas certifiée par cette inspection.

## Qualification encore attendue

Le build Next complet, les mesures mémoire et durée sur Vercel, et les checks GitHub de la nouvelle tête restent attendus. La fidélité artistique 1:1, la totalité de la campagne et l'intégration finale des PR sont des validations distinctes.

Le nouvel inventaire doit être produit par le générateur officiel puis admis indépendamment selon [la règle current-integration](../../current-integration-20261208/README.md). Les captures, les tests locaux et un inventaire conforme ne remplacent pas le build. Les preuves historiques et leurs empreintes restent conservées.
