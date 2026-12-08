# Complément V270 — catalogue humain et conservation

## Problèmes résolus

La première intégration autorisait le prélèvement humain sur quatre identifiants. Plusieurs combattants déjà présents dans les vagues et les catalogues V7/V8 recevaient donc un menu sans cette partie anatomique. La table est étendue à **34 identifiants explicites**, sans déduire une anatomie de la seule catégorie « humanoïde » ou d'un trophée V18.

Deux incohérences accompagnaient le rangement : le dépôt acceptait un nouveau spécimen `skull` sans reçu correspondant, et le normaliseur générique pouvait importer un « crâne » de synthétique ou des mesures altérées. Le nouveau type exige désormais son espèce connue, son libellé et ses mesures exactes, son identité `<sourceId>:skull` et, lors du retour de mission, le reçu `<runId>:harvest-skull:<corpseId>`. La réserve vérifie également l'espèce et le libellé. Les autres pièces et matériaux historiques conservent leur contrat.

Le menu de terrain et le panneau de conservation annonçaient toujours 5 points d'usure, alors que l'outil renforcé en consomme 4. Ils utilisent désormais le même calcul `fieldToolWearPerUseV112` que l'usure effective. Le menu reçoit le statut renforcé par `RiteRuntimeOptionsV111.reinforcedTool`.

## Admission fondée sur les données du jeu

Les rôles et comportements proviennent de `app/game/data.ts`, `app/game/enemyRosterV7.ts` et `app/game/ecologyV8.ts`. Il s'agit d'une décision de gameplay appuyée sur ces catalogues du projet ; elle ne prétend pas attribuer une validation canonique ou artistique aux ennemis originaux.

| Source | Identifiants admis | Justification dans le jeu |
| --- | --- | --- |
| Vagues historiques | `rifle-soldier`, `scout`, `heavy` | Patrouille, éclaireurs et garde de Vey : vagues hostiles armées, dégâts explicites, règle d'honneur sur les soldats ordinaires. |
| Humains V7 | `colonial-marine`, `owlf-commando`, `colonial-sniper`, `frontier-raider`, `corporate-heavy` | Fusilier, contre-chasseur, tireuse, pillard d'escarmouche et unité de suppression. Les cinq sont explicitement de type humain. |
| Oseris IV — V8 | `oseris-iv--vey-jungle-marine`, `oseris-iv--owlf-counterhunter`, `oseris-iv--canopy-sniper`, `oseris-iv--frontier-poacher`, `oseris-iv--corporate-juggernaut` | Fusil colonial, contre-traque militaire, tirs depuis la canopée, mines et arme lourde. |
| Nivalis K — V8 | `nivalis-k--ice-salvager`, `nivalis-k--cryo-prospector`, `nivalis-k--refinery-trooper` | Piolet motorisé et fusil, charges provoquant des effondrements sur le chasseur, défense armée de la raffinerie. |
| Naraka Delta — V8 | `naraka-delta--marsh-poacher`, `naraka-delta--mud-sniper` | Pièges et tirs depuis un bateau blindé ; tir de précision camouflé. |
| Serekh 9 — V8 | `serekh-9--dune-raider`, `serekh-9--silica-miner`, `serekh-9--caravan-guard`, `serekh-9--corporate-desert-ranger`, `serekh-9--fossil-archaeologist` | Pillard tireur, foreuse et explosifs, garde ripostant en rafales, ranger de contre-traque, archéologue explicitement armé d'un pistolet à impulsion. |
| Pelagos M — V8 | `pelagos-m--pelagic-diver`, `pelagos-m--rig-security`, `pelagos-m--abyss-harpooner`, `pelagos-m--tide-smuggler` | Fusil sous-marin, défense des plateformes, harpon et grenades flottantes. |
| Mycora V — V8 | `mycora-v--spore-cultist`, `mycora-v--quarantine-trooper` | Fusil rouillé du cultiste et armes de purification du soldat. |
| Acheron Sigma — V8 | `acheron-sigma--relic-raider`, `acheron-sigma--mercenary-guardian`, `acheron-sigma--ruin-zealot`, `acheron-sigma--combat-engineer` | Escarmouche par artefacts, mercenaire au fusil à impulsion, pièges offensifs, ingénieure de siège posant des charges. |
| Commun — V8 | `common--colonial-patrol` | Patrouille coloniale armée. |

Les 31 entrées V8 de catégorie `humanoid` se répartissent donc entre 26 admissions et ces cinq exclusions explicites :

| Identifiant exclu | Motif |
| --- | --- |
| `nivalis-k--xenobiologist-field` | Soutien tactique ; aucune arme personnelle attestée dans son rôle ou son comportement. |
| `naraka-delta--delta-surveyor` | Géomètre et éclaireur technique ; pas de combat armé attesté. |
| `naraka-delta--field-medic-naraka` | Médecin de soutien et réanimation. |
| `mycora-v--infected-colonist` | Hôte colonisé, contrôlé par le réseau fongique ; pas d'anatomie humaine standard supposée. |
| `acheron-sigma--corporate-archaeologist` | Technicien défendu par des gardes et sentinelles ; distinct de l'archéologue armé de Serekh. |

Les synthétiques et automates, les Yautja, les espèces non répertoriées et les autres catégories restent exclus. Une entrée admise ne contourne pas les preuves `kind: human`, `worthy: true` et `protectedPrey: false`, ni les conditions d'outil, de portée, d'appui, de chantier libre et de capacité de transport.

## Identité et cycle de conservation

La nouvelle prise reste **Crâne et colonne**, 2,4 kg et 3 volumes, avec une durée de base de 4,2 secondes et une fragilité de .55. Son identifiant anatomique `skull` ne transforme aucun objet d'équipement du catalogue V18. Les plaques d'unité, viseurs, balises et noyaux de servomoteur gardent leurs définitions, leurs chemins d'image et leur collecte propres. Les étiquettes V18 historiques atypiques restent inchangées.

Le cycle vérifié utilise les fonctions réelles du jeu : analyse, prélèvement fini, reçu d'outil, retour réussi, nettoyage, traitement, séchage, montage et réserve permanente. L'analyse et l'intégrité de la proie déterminent une qualité unique conservée jusqu'à la réserve. Les quatre étapes coûtent ensemble 14 marques et 15 gestes manuels. Les sauvegardes sont relues à chaque geste du test ; le résultat ne repose pas sur une simple construction de cartes déjà montées.

Après extraction, le menu marque la partie « Déjà prélevé » et son stock restant passe à zéro. L'atelier conserve le nom de l'espèce, la qualité, les dimensions et le stade. Après archivage, la carte et les reçus de travail quittent l'atelier tandis que la réserve garde le nombre de prises et la qualité moyenne. Rejouer le même retour ne recrée pas une prise archivée, ne consomme pas l'outil et n'attribue pas un second bonus.

## Contrôles effectués le 8 décembre 2026

```sh
node --experimental-strip-types --test --test-reporter=spec tests/human-skull-conservation-v270.test.mjs tests/carcass-anatomy-v112.test.mjs tests/harvest-inventory-v112.test.mjs tests/hunt-catalogue-contract-v112.test.mjs
```

**105 tests réussis, aucun échec.** Les six nouveaux scénarios vérifient le relevé des 34 sources, la séparation des trophées V18, le cycle réel complet, les imports invalides, les reçus exacts et l'accord de l'usure standard/renforcée entre les écrans et le dépôt. Les suites existantes conservent leurs contrôles de protection, d'interruption, d'emport, de sauvegarde et des 39 espèces de faune V112.

Les parcours existants de récompense coopérative et d'échange de trophées sont aussi vérifiés après le changement du normaliseur partagé :

```sh
node --experimental-strip-types --test --test-reporter=spec tests/campaign-coop-rewards.test.mjs tests/trophy-usages-v147.test.mjs
```

**19 tests réussis, aucun échec.** Ces scénarios de compatibilité conservent les contenus et attributions qu'ils vérifiaient déjà ; ils ne constituent pas une nouvelle partie coopérative graphique.

Les libellés de l'atelier sont rendus avec le véritable composant React via `renderToStaticMarkup`. Ce contrôle HTML ne remplace ni un parcours de clics dans un navigateur ni une revue artistique humaine du rendu Canvas. La présente passe ne revendique aucune nouvelle mesure de performance ni validation visuelle humaine.

Le contrôle TypeScript strict ciblé sur `anatomyHarvestV112.ts`, `harvestInventoryV112.ts`, `huntRitesRuntimeV77.ts` et `ConservationPanelV112.tsx`, avec les dépendances réelles du projet, ne produit aucun diagnostic. Il ne constitue pas un `tsc` complet du dépôt.

Les références externes épinglées `custom-engines.md` et `save-systems/SKILL.md` n'étaient pas accessibles lors de cette passe. Les décisions ont été prises à partir des consignes locales, des sources exécutées et des tests du projet. Les preuves historiques V112 et le manifeste V18 n'ont pas été réécrits.
