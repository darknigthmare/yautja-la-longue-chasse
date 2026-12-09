# Complément V15 — fixtures du retour planétaire et du propriétaire de campagne

Après la correction TypeScript V15, deux échecs déjà présents dans les workflows V14 réapparaissaient dans les tests voisins du retour. Ce complément corrige uniquement les deux fixtures et ne modifie aucun fichier de production.

## Dépendance réelle de GameClient

La suite `game-client-ship-flow.test.mjs` extrait le callback de production `completeMission` dans une VM. Ce callback appelle `huntCargoWasExtractedV1`, mais le bundle de dépendances de la fixture ne l’exportait pas. La correction ajoute l’export de la fonction réelle depuis `huntRetreatV1.ts`. Aucun comportement simulé ne remplace cette fonction.

## Extraction obtenue par le moteur natif

La suite `hunt-insertion.test.mjs` imposait directement la phase `extraction` sans trophée acquis ni demande de repli. Le décodeur de checkpoint refusait correctement cet état contradictoire.

Le test concerné prépare maintenant des corps à portée dans son arène contrôlée, puis appelle les fonctions de production : `damageEnemy` produit la mort de la cible, `interact` commence le rituel, et `updatePlayer` reçoit les gestes de la séquence réelle dans leurs fenêtres normales. Les frames natives terminent la victoire et l’approche du transport. Aucun drapeau de trophée ou de victoire n’est forcé.

Le test conserve ses assertions précédentes : la triade éloignée est refusée, les compagnons doivent embarquer, les archives sont capturées, sérialisées, décodées puis restaurées pendant **boarding** et **departure**, et le nouveau `insertionRunId` reste intact. Le moteur produit ensuite un seul résultat **success** avec les deux compagnons extraits. Les nouveaux contrôles vérifient également le trophée obtenu, son identité et l’absence de résultat avant l’extraction.

## Vérification exécutée

| Contrôle | Résultat |
| --- | --- |
| Propriétaire de campagne et flux du vaisseau | **56/56** tests |
| Insertion et extraction natives | **32/32** tests |
| Total de cette passe | **88/88**, zéro échec, ignoré ou annulé |
| ESLint des deux fichiers, `--max-warnings=0` | Code **0**, sortie vide |

Le [journal brut](ci-fixture-repairs.log) et les [commandes et empreintes](ci-fixture-repairs.json) conservent les résultats exacts. Ces 88 tests forment une passe supplémentaire distincte des 294 tests initiaux et des 22 tests ciblés après correction TypeScript ; les résultats de passes différentes ne sont pas présentés comme une seule exécution.

Le code de production reste celui du commit `5555d6f74bf0890b97be8162c8ed08fcd6d27874`. Les [preuves navigateur V15](result.json) et le [complément de typage](typecheck-followup.md) restent inchangés. Cette vérification n’est pas un nouveau parcours navigateur complet ; les conditions d’arène contrôlée et les limites déjà documentées restent explicites.

La description de la PR et les workflows du dernier commit publié indiquent séparément les résultats distants finaux.
