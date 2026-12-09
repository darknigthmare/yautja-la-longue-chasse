# Harness GameClient ship-flow — raccord V276

Le fichier `tests/game-client-ship-flow.test.mjs` reçoit **7 lignes, sans aucune
suppression ni modification d’assertion** :

- la ref `mimicryWriteAttemptRefV276`, initialisée comme en production ;
- les vrais callbacks `reconcileMimicryAttemptV276` et
  `writeCampaignAfterMimicryV276`, extraits de l’AST courant de `GameClient` ;
- le vrai helper `retainUnchangedSaveReferencesV276`, ajouté au bundle du VM.

Les callbacks utilisent le vrai `reconcileSaveWrite` déjà présent dans ce VM.
Les fixtures durables du fichier conservent leurs vrais `durableSaveWrite` et
`loadSaveWithStatus`, avec les stockages qui simulent les refus d’écriture et de
confirmation. Aucun noop ni raccourci de réconciliation n’a été ajouté.

## Validation locale incomplète

La syntaxe du fichier et `git diff --check` passent. La suite complète a été
lancée deux fois, seule, après coordination avec les recettes navigateur des
autres agents.

| Tentative | Configuration | Résultat observé |
| --- | --- | --- |
| 01 | Concurrence 1, heap 1400 | Processus fichier en échec après environ 46 s ; reporter standard sans signal détaillé |
| 02 | Concurrence 1, heap 900, reporter TAP | Worker arrêté par **SIGKILL** après 6150,87 ms ; processus runner retourne 1 |

**Aucun cas individuel n’a été rapporté. La suite n’est pas déclarée réussie.**
Le signal de la deuxième tentative est établi ; sa cause externe précise ne
l’est pas. Les empreintes de `GameClient`, `save`, du helper et du test sont
inchangées pendant chacune des deux exécutions. Aucune troisième tentative n’a
été lancée et aucun processus n’est laissé actif.

Le fichier complet doit être validé en CI. Les résultats des tests indépendants
des nouveaux callbacks appartiennent à leur propre rapport ; ils ne remplacent
pas cette suite historique.

- [Statut et empreintes](status.json)
- [Rapport initial](attempt-01/verification.json)
- [Journal initial](attempt-01/game-client-ship-flow.log)
- [Rapport TAP](attempt-02/verification.json)
- [Journal TAP](attempt-02/game-client-ship-flow.log)

Seuls ce fichier de test et ces journaux ont été écrits pour cette tâche. Aucun
fichier de production, commit ou push n’a été modifié/effectué par cet agent.
