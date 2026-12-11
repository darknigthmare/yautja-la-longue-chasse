# Quatre échecs de parité d’armes déjà présents

Ce dossier conserve la comparaison ciblée des assertions d’identité pour `wrist-gauntlet`, `wrist-shield`, `articulated-arm` et `recon-drone`. Les deux exécutions échouent aux quatre mêmes tests, sur la même assertion :

```js
assert.ok(hits.every(h => h.amount > 0 && h.weapon === weapon.id));
```

Le statut `MATCHED_KNOWN_FAILURES` dans `comparison.json` signifie que ces échecs concordent. Il ne signifie pas que la suite de parité passe, ni que ces quatre défauts ont été corrigés.

## Évidence conservée

- `baseline-parity.harness.mjs` reprend les assertions du test existant et charge tous ses modules de jeu et ses trois fixtures depuis le commit **7871035149e067f958bbaf3872e222ba8e450644**. Le suffixe du harness évite sa découverte automatique par une suite générale.
- `baseline-head.tap` contient la sortie complète de cette exécution épinglée, qui termine avec le code 1.
- `current-worktree.tap` contient la sortie complète des quatre tests sélectionnés du fichier courant `tests/isles-parity-v268.test.mjs`, qui termine aussi avec le code 1.
- `baseline-sources.json` conserve les empreintes des modules effectivement chargés depuis le commit et du bundle exécuté.
- `comparison.json` conserve les commandes, les noms et signatures d’assertion, les codes de sortie, les compteurs, les empreintes des deux logs et des fichiers de test, ainsi que l’empreinte du moteur d’équipement courant.

Le test courant appartient au dépôt et sa version exécutée est identifiée dans `comparison.json`. Le baseline utilise le SHA explicite et continue donc à lire le même code après publication de la modification biomask ; il ne suit pas le prochain `HEAD`.

## Reproduction

Exécuter depuis la racine du dépôt avec ses dépendances installées. Chaque commande ci-dessous est censée produire quatre échecs et un code de sortie 1 :

```bash
node --test --test-reporter=tap \
  --test-name-pattern='equipped (wrist-gauntlet|wrist-shield|articulated-arm|recon-drone)' \
  production/biomask-lifecycle-v2/isles/known-baseline/baseline-parity.harness.mjs

node --test --test-reporter=tap \
  --test-name-pattern='equipped (wrist-gauntlet|wrist-shield|articulated-arm|recon-drone)' \
  tests/isles-parity-v268.test.mjs
```

Le premier parcours réécrit uniquement son manifeste de sources dans ce dossier. Aucune source du jeu n’est modifiée par le harness.
