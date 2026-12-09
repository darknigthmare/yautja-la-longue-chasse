# Diagnostic multiclient 06 — Chromium

## Résultat

Un seul essai, commande et paramètres Chromium inchangés, avec `DEBUG=pw:browser`.
Résultat : **FAIL**, un contrôle réussi et deux captures normales du parcours.
Le crash survient dans `peerB()` (runner ligne 97), appelé avant la troisième capture.
Aucun mode spectral n’avait encore été activé. Les sorties et captures de cet essai
restent dans ce dossier séparé ; les captures précédentes n’ont pas été écrasées.

## Chronologie observée (UTC)

- 13:50:41.290 : `Could not create NETLINK socket: Operation not permitted (1)` au démarrage.
- 13:50:57.483 et 13:50:59.744 : `SyncReader::Read timed out, audio glitch count=10`.
- 13:51:07.273 et 13:51:09.870 : même timeout audio, compteur 20.
- 13:51:09.873 : `ASR: No room in socket buffer.: Broken pipe (32)`.
- Le processus enfant Chromium PID 85 est encore présent au relevé 13:51:09.337,
  mais n’apparaît plus au relevé 13:51:11.339.
- 13:51:12.074 : `SharedImageManager::ProduceSkia: Trying to Produce a Skia representation from a non-existent mailbox.`
- L’appel Playwright suivant retourne `page.evaluate: Target crashed`.
- 13:51:17.165 : le navigateur parent, fermé par le `finally` du runner,
  termine avec `exitCode=0, signal=null`. Ce n’est pas le statut de sortie du renderer.

Le message de mailbox GPU arrive après la disparition observée de l’enfant : il
peut être une conséquence de sa perte. Il ne prouve pas une cause dans le pilote,
le rendu spectral ou le shader de camouflage. Les timeouts audio et le broken pipe
ne suffisent pas non plus à établir le mécanisme initial.

## Mémoire et limites

- Mémoire disponible initiale : 1 606,28 MiB.
- Minimum disponible mesuré : 1 227,11 MiB.
- Pic RSS agrégé Chromium : 1 808,88 MiB.
- PID 85 : dernier RSS relevé 653 344 kB, maximum relevé 660 868 kB.
- Les limites mémoire résident/data/address-space des processus observés sont `unlimited`.
- Limite des fichiers ouverts : 16 384 ; limite des processus : 39 792.
- Compteurs cgroup/OOM non exposés dans ce namespace.

La sortie complète ne contient aucun `FATAL`, échec explicite d’allocation/OOM,
signal de sortie du renderer ni rapport crashpad. Le signal exact de l’enfant n’est
pas accessible par les éléments collectés. Aucune cause certaine n’est attribuée.

## Pièces conservées

- `browser-stdout-stderr.log` : sortie intégrale stdout/stderr avec diagnostics Chromium.
- `process-memory.jsonl` : relevés des RSS et de `/proc/meminfo` toutes les deux secondes.
- `process-*-limits.txt` : limites des processus Chromium et Node observés.
- `report.json` : résultat, erreurs de page, empreintes et captures du parcours.

Aucune modification de l’application, des tests, des scripts ou des paramètres du
navigateur. Aucun nouvel essai lancé après celui-ci. Tous ses processus sont terminés.
