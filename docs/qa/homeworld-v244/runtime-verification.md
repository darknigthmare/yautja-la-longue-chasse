# V244 — vérification du moteur et de la sauvegarde

## Résultats archivés

| Rapport | Résultat | Portée |
| --- | --- | --- |
| `quest-runtime-v244.tap` | 13 réussis, 0 échec | Catalogue, progression, choix, points physiques, combat natif, sauvegarde, reprise, secours et restitution |
| `quest-regression-v236-v243.tap` | 69 réussis, 0 échec | Sauvegardes V236, instances V241, combats et campagnes V242/V243, anciens rejeux |
| `quest-final-catalogue-points-branches.tap` | 3 réussis, 0 échec | Vérification du catalogue final de 200 quêtes et 1 140 actes, de tous ses points et de toutes ses alternatives |

Le passage complet de 13 tests a commencé le 5 décembre 2026 à 07:32:53, heure de Paris. Les deux actes supplémentaires de `glass-desert-q04` et `storm-chain-q16` ont été enregistrés à 07:33:28, heure de Paris. Le passage final ciblé a commencé à 07:35:34, heure de Paris, après ces dernières modifications. La quête `ash-marches-q01`, utilisée par le parcours intégral et ses rejeux, n'a pas changé entre les passages. `runtime-audit-result.json` conserve les horodatages, les comptes et les empreintes SHA-256 des dix fichiers définitifs.

Les 82 tests distincts ont donc réussi ; les 3 tests de catalogue, de géométrie et de branches ont également été rejoués sur les données finales.

## Commandes reproductibles

```bash
node --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/homeworld-quests-v244.test.mjs > docs/qa/homeworld-v244/quest-runtime-v244.tap 2>&1
```

```bash
node --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/homeworld-checkpoint-v236.test.mjs tests/homeworld-instances-v241.test.mjs tests/homeworld-hunts-v242.test.mjs tests/homeworld-hunt-campaign-v242.test.mjs tests/homeworld-hunt-discovery-v243.test.mjs tests/homeworld-hunt-content-campaign-v243.test.mjs > docs/qa/homeworld-v244/quest-regression-v236-v243.tap 2>&1
```

```bash
node --experimental-strip-types --test --test-reporter=tap --test-name-pattern='supplies twenty|every act has|each choice' tests/homeworld-quests-v244.test.mjs > docs/qa/homeworld-v244/quest-final-catalogue-points-branches.tap 2>&1
```

```bash
npx eslint app/game/systems/homeworldQuestsV244.ts app/game/systems/homeworldOpenWorldV225.ts app/game/systems/homeworldInstancesV241.ts app/game/systems/homeworldHuntsV242.ts app/game/systems/homeworldHuntIntegrationV242.ts app/game/systems/homeworldTraversalCheckpointV236.ts app/game/save.ts app/game/types.ts tests/homeworld-quests-v244.test.mjs
git diff --check
```

Les deux dernières commandes ont terminé avec le code de sortie 0.

## Parcours et limites de la preuve

Le test intégral joue les six actes de **Le traîneau revenu vide** par commandes natives : départ, route de surface, galerie haute, chambre profonde, remontée et salle du clan. Il enregistre la seconde décision puis vérifie la reprise exacte d'un examen interrompu, de cette décision et de l'état final. Le parcours représente 29 206 pas, soit 486,77 secondes de simulation, 64 636,16 unités parcourues et 100 points de santé restants. C'est un trajet automatisé sans temps de lecture ; il ne mesure pas une durée humaine de 25 à 45 minutes.

Toutes les quêtes sont contrôlées pour leurs actes et leurs alternatives. Tous les points de surface sont routables depuis la capitale et vérifiés contre les bâtiments physiques ; tous les points locaux sont routables depuis l'entrée de leur zone. Les vingt amorces d'une région sont distinctes dans un même lieu, et les vingt réceptions de son hall le sont aussi. Les chasses proposées par les branches font apparaître une proie native valide. Cela ne représente pas deux cents parties intégrales jouées par un humain.

Le maintien de E ne peut pas valider un second acte, ouvrir un portail ou continuer sur une piste V243 sans relâchement. Les actes partiels et choix se conservent après retour sûr. Le secours et la mort n'accordent aucune nouvelle récompense V244. Les marques ne sont remises qu'une fois, après rejeu de la sortie et contrôle du retour physique.

## Diagnostic de la recette navigateur

`garage-resume-diagnostic.json` compare le HUD affiché au checkpoint rejoué. Sans freinage, le HUD précédant le rechargement avait cinq pas de retard sur le checkpoint, soit 10,758 unités : cela suffisait déjà à invalider le seuil de 10 unités du test. La reprise conserve la vitesse et la simulation poursuit son inertie avant la pause suivante. Avec freinage natif jusqu'à vitesse nulle avant la pause, l'écart de position après reprise est exactement nul. Aucun composant ni moteur de production n'a été changé pour ce diagnostic.
