# V276 — continuité d’une ancienne carcasse suspendue

## Baseline et reproduction

Base examinée : `34d2ba9` (V275). Aucune preuve V275 modifiée.

Le format de sauvegarde accepte une carcasse encore attachée dont `hung` est absent ou faux, si sa géométrie, son acteur vaincu et son reçu `hang:<id>` sont cohérents. Après chargement, la disparition du support libère correctement `supportId` et `hangingAt`. L’ancien indicateur historique reste pourtant absent/faux ; la sauvegarde suivante contient alors un reçu de suspension sans état historique correspondant et sa restauration échoue.

Reproduction exécutée avant correction, à travers les fonctions natives de `HuntCanvas` :

```text
legacy attached accepted true
after native detachment {"supportId":null,"events":["analyze:body","flay:body","hang:body"],"restored":false}
```

Le nouveau test, exécuté avant la modification de production, a confirmé deux échecs (indicateur absent et faux) au contrôle « a former attachment must remain a valid saved trace after detachment ». Le contrôle des traces incohérentes passait déjà : 1 test réussi, 2 échoués.

## Correction

Dans `normalizeRitesOfHuntV77`, après les contrôles du propriétaire, des formes, des reçus, des spécimens et de l’opération, la copie validée d’une carcasse actuellement attachée reçoit `hung = true`. L’attache réelle et son reçu prouvent ce fait historique. Le comportement existant qui libère les anciens corps effacés est conservé.

La correction ne crée ni reçu ni spécimen, ne modifie pas l’honneur et ne crée pas de date `suspendedAtV270` : un chargement ancien ne déclenche pas une nouvelle phase de balancement ou de saignement. La validation d’exécution continue de contrôler l’acteur source et la géométrie du crochet après normalisation. Un reçu manquant, une attache inventée ou une valeur de forme invalide restent rejetés.

Fichiers possédés pour ce correctif :

- `app/game/systems/ritesOfHuntV77.ts`
- `tests/hunt-ritual-legacy-detach-v276.test.mjs`
- le présent rapport

## Parcours vérifié et limites

La fixture crée un acteur réel vaincu et exécute analyse, dépeçage, portage, suspension et prélèvement du crâne. Elle charge ensuite le registre ancien, retire le support, fait tomber le même acteur par `updateRegularEnemy`, capture le checkpoint natif et effectue son aller-retour JSON avec `restoreRitesRuntimeV77`. Le corps est repris puis suspendu à un nouveau crochet par les règles natives. L’unique acteur, les reçus, le crâne déjà prélevé, l’analyse, le dépeçage et l’honneur sont conservés.

Ce test exécute les fonctions natives assemblées depuis `HuntCanvas` ; il ne constitue pas un parcours DOM monté ni une validation artistique. La géométrie de la scène, l’absence d’autres ennemis et le retrait du support sont contrôlés par la fixture. La reprise vérifiée porte sur le registre de rites associé au checkpoint capturé, et non sur la totalité du désérialiseur d’archive de campagne.

## Commandes et résultats

```sh
node --test tests/hunt-ritual-legacy-detach-v276.test.mjs
```

Avant correction : 1/3 réussi, 2/3 échoués sur la restauration après détachement.

```sh
node --test tests/hunt-ritual-legacy-detach-v276.test.mjs tests/hunt-ritual-reattach-v275.test.mjs tests/hunt-ritual-lifecycle-v274.test.mjs tests/carcass-anatomy-v112.test.mjs tests/hunt-rites-v77.test.mjs
```

Après correction : **35/35 réussis**, aucune erreur. Ce périmètre couvre la nouvelle régression, la réattache V275, le cycle visible/saignement V274, les contraintes d’anatomie et les règles historiques des rites.

```sh
node_modules/.bin/eslint app/game/systems/ritesOfHuntV77.ts tests/hunt-ritual-legacy-detach-v276.test.mjs
git diff --check
```

Résultats : code de sortie 0 pour les deux commandes. Aucun build complet, commit ou push effectué par cet audit.
