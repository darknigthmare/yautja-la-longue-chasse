# V284 — restauration du harness de sauvegarde

La CI V283 échouait dans huit cas de `hunt-exploration-save-runtime.test.mjs` parce que son contexte VM isolé ne recevait pas le helper réel `reconcileHuntMimicryNoiseV281`, appelé par `restoreCheckpoint`. Le bundle natif inclut maintenant ce helper dans un export existant. Aucun stub, changement de gameplay ou affaiblissement des assertions.

Après reconnexion effective de l’exécuteur, le même fichier a été exécuté avant puis après ce changement : **3/11 réussis avant (8 ReferenceError identiques), 11/11 réussis après**. Les deux exécutions utilisent le même HuntCanvas, dont les empreintes sont enregistrées dans les reçus. L’inversion du remplacement unique retrouve exactement l’empreinte initiale du fichier de test.

Commande des deux passes :

```sh
GOMAXPROCS=2 node --max-old-space-size=512 --experimental-strip-types --test --test-concurrency=1 --test-reporter=tap tests/hunt-exploration-save-runtime.test.mjs
```

`before.json` / `before.log` conservent l’échec reproduit ; `after.json` / `after.log` conservent le résultat corrigé ; `verification.json` décrit les 11 cas et les sources. Ce contrôle ciblé ne vaut pas qualification du build, du navigateur ni nouvelle exécution GitHub Actions. Aucun inventaire historique n’est modifié.
