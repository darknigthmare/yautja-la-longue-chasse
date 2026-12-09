# V276 — raccords des anciens harness de sauvegarde

## Périmètre figé

Base : `6e5fe8425475c31ea013ddad942d317aacb4e7b5` (PR 302).
22 fichiers de harness corrigés : 17 fichiers de tests, le helper compagnon et 4 recettes navigateur. Aucun fichier de production modifié. Toutes les assertions et tous les tests existants sont conservés.

Les harness extraient désormais les vrais `reconcileMimicryAttemptV276` et `writeCampaignAfterMimicryV276` selon leur mécanisme AST existant, avant les callbacks consommateurs. Ils fournissent la référence initiale `mimicryWriteAttemptRefV276.current = null`, l’identité de campagne et le vrai `retainUnchangedSaveReferencesV276`. Les fixtures de stockage réel conservent leurs vrais writer/reconciler. Les tests qui isolaient déjà une frontière d’UI avec un résultat de stockage contrôlé conservent cette frontière ; aucun nouveau noop ne remplace la garde mimicry.

Le harness d’atelier, qui n’extrait que `retryTrophyWorkshopSave`, reçoit le vrai callback de réconciliation requis. Les tests de garde d’atelier conservent l’absence volontaire des dépendances de mutation : atteindre une écriture avant le refus reste une erreur.

Une dernière référence manquait aussi à `persist` dans le harness exploration : `reserveCapturePendingUpdateRefV1`. Après cinq erreurs démontrées, sa valeur initiale réelle `{ current: null }` a été ajoutée. Les six harness qui exécutent le vrai `persist` ont été relus ; les cinq autres fournissaient déjà cette référence.

## Vérification locale et limites

- Syntaxe : **22/22 fichiers valides**, puis nouveau contrôle de syntaxe valide après l’ajout de la référence exploration.
- `git diff --check` : valide.
- Une seule passe ciblée de 19 fichiers a été lancée en série, heap Node 900 MiB, puis arrêtée à la demande de l’agent racine. Son code de sortie est **130**, sans résumé final complet.
- Le TAP partiel contient **40 cas individuels réussis**, **5 erreurs individuelles** (toutes la référence réserve manquante dans exploration), et **3 workers tués par SIGKILL** avant de produire un cas : escorte de retour du clan, départ des compagnons et solo V70.
- Les résultats individuels observés sont : récupération compagnon **9/9**, conservation **12/12**, achat outil **6/6**, exploration **13/18** avant la correction de la référence réserve. Les autres fichiers ne disposent pas de résultat complet dans cette passe.
- Le premier cas conservation a généré le vrai module virtuel de la recette lifecycle, vérifié ses identifiants avec `no-undef`, puis exécuté le writer réel. Cela ne constitue pas un lancement navigateur.
- Une relance du **seul fichier exploration**, explicitement autorisée après la correction, s’est terminée avec code **1** : son worker a reçu **SIGKILL avant tout cas individuel**. La validation comportementale de cette dernière ligne reste donc **incomplète**. Aucune autre relance n’a été faite.
- La cause externe des SIGKILL n’est pas établie par ces journaux. Aucun résultat de suite globale ni de navigateur n’est revendiqué ici.

Les deux TAP sont conservés séparément. `status.json` contient la commande exacte, les codes retour, les signaux, les empreintes des fichiers lors de chaque passe et les empreintes finales gelées. Aucun worker local ne reste actif.

## Erreurs distantes visées

Diagnostics communiqués par l’agent racine sur le commit initial :

| Workflow / job | Catégorie unique observée | Raccord |
| --- | --- | --- |
| Compagnons, run `48337397724`, job `148422106213` | 20 `ReferenceError: writeCampaignAfterMimicryV276` dans les suites départ/récupération | `tests/helpers/companion-care-session-v28.mjs` |
| Réserve, run `48337397788`, job `148422106528` | 11 mêmes erreurs ; bilan distant 394/405 | `tests/save-social-reconciliation.test.mjs` |
| Homeworld V243, run `48337397825`, job `148422107122` | 10 mêmes erreurs ; bilan distant 101/111 | `tests/homeworld-region-return-game-client-v1.test.mjs` |

Ces diagnostics motivent les corrections. Ils ne sont pas un résultat de CI du nouveau patch.

## Liste exacte des sources et suites concernées

Les chemins de workflows ci-dessous désignent des commandes exécutées, pas seulement des filtres de déclenchement.

| Fichier corrigé | Workflow ou utilisation |
| --- | --- |
| `tests/helpers/companion-care-session-v28.mjs` | `yautja-companion-melee-kit-v27.yml`, via `companion-departure-session-v29` et `companion-recovery-session-v28` |
| `tests/save-social-reconciliation.test.mjs` | `reserve-hunt-tactics.yml`, `audit-v94.yml` |
| `tests/homeworld-region-return-game-client-v1.test.mjs` | `homeworld-hunts-v243.yml` |
| `tests/clan-ship-return-escort-ui.test.mjs` | `clan-ship-docking.yml` |
| `tests/conservation-persistence-ui-v112.test.mjs` | `hunt-closure-v112.yml`, `gameplay-cloud-v94.yml`, `ship-boarding-v2.yml` |
| `tests/field-tool-purchase-ui-v111.test.mjs` | `gameplay-cloud-v94.yml` |
| `tests/game-client-exploration-persistence.test.mjs` | `audit-v94.yml` |
| `tests/game-client-solo-v70-integration.test.mjs` | `audit-v94.yml` |
| `tests/game-client-solo-v90-integration.test.mjs` | `audit-v94.yml` |
| `tests/homeworld-contracts-v68-integration.test.mjs` | `audit-v94.yml` |
| `tests/homeworld-region-return-v68.test.mjs` | `audit-v94.yml` |
| `tests/player-prosthetics-return-v1.test.mjs` | `player-prosthetics-v1.yml` |
| `tests/ship-boarding-campaign-owner-v15.test.mjs` | `ship-boarding-v2.yml` |
| `tests/trophy-workshop-commit-v94.test.mjs` | `persistence-v94.yml` |
| `tests/homeworld-build5-origin-residence-integration.test.mjs` | Suite générale `npm test` / `npm run qa` ; aucune commande CI littérale trouvée |
| `tests/hunt-support-game-client-v2.test.mjs` | Suite générale `npm test` / `npm run qa` ; aucune commande CI littérale trouvée |
| `tests/hunt-support-recovery-v2.test.mjs` | Suite générale `npm test` / `npm run qa` ; aucune commande CI littérale trouvée |
| `tests/open-travel-settlement-v229.test.mjs` | Suite générale `npm test` / `npm run qa` ; aucune commande CI littérale trouvée |
| `scripts/qa-hunt-lifecycle-browser-v112.mjs` | `hunt-closure-v112.yml`, import/recette de `ship-boarding-v2.yml`, module exécuté par le test conservation |
| `scripts/qa-workshop-save-browser-v94.mjs` | `persistence-v94.yml` |
| `scripts/qa-culture-leader-v20-20261206.mjs` | Recette manuelle existante ; aucune commande CI littérale trouvée |
| `scripts/qa-culture-endgame-v20-20261206.mjs` | Recette manuelle existante ; aucune commande CI littérale trouvée |

La référence à `launchMission` dans `gauntlet-mission-resume-v142` est une inspection de source ; aucun callback affecté n’y est exécuté. Ce fichier n’a pas été modifié.
