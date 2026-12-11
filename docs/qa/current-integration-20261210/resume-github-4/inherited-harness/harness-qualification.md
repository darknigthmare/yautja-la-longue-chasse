# Qualification locale des harness — reprise 4

## Ship flow : 64/64 cas nommés

Les 64 cas passent dans des processus séparés, sans omission ni saut. Les essais locaux du fichier complet se sont arrêtés sur SIGKILL ; aucun succès monolithique ni succès de CI distante n’est déclaré. Le détail exhaustif nom → log figure dans `ship-harness-coverage.json`.

Les callbacks et validateurs proviennent des modules de production. Les instantanés et rapports biomask portent le bail réel, un état physique cohérent et le checksum du checkpoint. Les gardes cliniques, Enforcer et apprenti sont conservés.

Une attente a été mise à jour : le lancement puis replay effectuent exactement 9 écritures de campagne au lieu de 7, car chacun des deux checkpoints enregistre son reçu biomask. Le test vérifie aussi la séquence et le bail du second reçu. Aucun correctif de gameplay.

| Log | Cas passés |
| --- | ---: |
| `ship-harness-single.tap` | 1 |
| `ship-harness-wolf-failures.tap` | 2 |
| `ship-harness-resume-roster.tap` | 7 |
| `ship-harness-group-05-08.tap` | 4 |
| `ship-harness-group-09-14.tap` | 6 |
| `ship-harness-group-15-17.tap` | 3 |
| `ship-harness-group-18-20.tap` | 5 |
| `ship-harness-group-21-25.tap` | 5 |
| `ship-harness-group-26-31.tap` | 6 |
| `ship-harness-group-32-32.tap` | 1 |
| `ship-harness-group-33-34.tap` | 2 |
| `ship-harness-group-35-37.tap` | 3 |
| `ship-harness-group-38-42.tap` | 5 |
| `ship-harness-group-43-47.tap` | 5 |
| `ship-harness-group-48-53.tap` | 6 |
| `ship-harness-group-54-56.tap` | 3 |

## Gauntlet V142

`gauntlet-harness-corrected.tap` contient la relance autonome des sept cas. Les dépendances absentes du contexte VM sont raccordées à leurs véritables exports.

## Traces de diagnostic conservées

`ship-harness-serialized.tap`, `ship-harness-heap384.tap` et les autres traces SIGKILL restent des échecs d’exécution locale. `ship-harness-first-launch-diagnostic.tap` contient la divergence numérique 9 ≠ 7 avant correction. Les journaux `run-…excerpt.log` et `jobs-summary.json` décrivent les échecs historiques de d361, pas les résultats du nouveau SHA.
