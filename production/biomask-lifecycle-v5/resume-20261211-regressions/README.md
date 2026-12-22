# Reprise V5 — attentes de mêlée des équipements de support

Le 11 décembre 2026, reprise sur `37ffd25699eb3b4a29ef3971822e6f19f207a86b`
avec la V5 locale préparée. Les quatre échecs historiques de
`tests/isles-parity-v268.test.mjs` ont été reproduits : **39/43 réussis**.
Le journal [before.log](before.log) conserve les assertions et traces exactes.

## Cause

Le test assimilait une vitesse de projectile nulle à une arme de mêlée qui
devait infliger ses propres dégâts. Or les quatre familles `wrist-gauntlet`,
`wrist-shield`, `articulated-arm` et `recon-drone` sont des équipements de support.
Leurs entrées de `HUNTER_WEAPON_IDENTITIES` ont une portée de mêlée nulle.
`hunterMeleeWeaponFor` choisit donc les `wristblades` pour la commande de mêlée
ordinaire. `data.ts` décrit leurs rôles distincts et le test préexistant
« support activation expires in game time while ordinary melee remains available »
exige déjà explicitement ce comportement pour les quatre identifiants.

## Correction et portée

Seul `tests/isles-parity-v268.test.mjs` a changé. Chaque scénario reste exécuté,
avec une liste explicite des quatre supports et une identité de coup attendue
`wristblades`. Les contrôles exigent toujours un contact réel et des dégâts positifs.
Ils vérifient également la dépense d'endurance, l'absence de dépense d'énergie
d'activation, de consommation de munitions et de projectile, ainsi que la
conservation du chargement et du créneau sélectionné.

Aucun module produit n'a été changé pour cette correction. Ce contrôle concerne
la mêlée ordinaire avec un support sélectionné ; il ne valide pas l'activation
propre de chaque équipement dans les Îles.

| Vérification | Résultat |
| --- | --- |
| Sept suites de régression Îles | **125/125** |
| Contrats indépendants `weapon-model-gameplay` | **20/20** |
| ESLint du test modifié | Aucun diagnostic |
| `git diff --check` du test modifié | Aucun diagnostic |

Commandes, environnements, comptes exacts, empreintes des sources et journaux :
[verification.json](verification.json).

Les rapports historiques et leurs échecs restent inchangés. Le premier lancement
de reprise s'est arrêté avant les tests parce que le lien `node_modules` visait
un ancien répertoire temporaire absent ; son journal est conservé dans
[initial-runtime-unavailable.log](initial-runtime-unavailable.log). Le parent a
rétabli les dépendances avant les reproductions ci-dessus.

Cette preuve ne comporte ni build global, ni parcours navigateur, ni revue
artistique. Les résultats navigateur de la V5 sont documentés séparément.
