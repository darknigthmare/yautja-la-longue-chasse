# Relecture indépendante du lot de 61 kits — 8 décembre 2026

## Verdict

**Aucun défaut bloquant démontré** dans les changements ciblés. Aucun code de production ni test n’a été modifié par cette relecture.

La relecture porte sur les fichiers non commitées de la continuation au-dessus de `bf2f02d3065eff26a3b18f3d08935a9fa339530e`. Les empreintes de vingt entrées relues sont consignées dans [independent-review.json](independent-review.json). Elles correspondent à la copie de reprise au moment de ce reçu. Cette liste ne constitue pas l’empreinte de tout le graphe de dépendances.

## Contrôle exécuté

```bash
node --test --test-reporter=spec \
  tests/weapon-model-reaction-physics.test.mjs \
  tests/modular-weapon-inspection.test.mjs \
  tests/modular-weapon-catalogue-reuse.test.mjs \
  tests/produced-arsenal-hunt-runtime.test.mjs
```

Résultat observé sur le checkout de travail original : **44 tests réussis, zéro échec, zéro annulation, zéro test ignoré**, en 10 708,56126 ms. Le journal complet de cette exécution n’a pas été conservé dans le dépôt. La copie de reprise n’a pas fait l’objet d’une seconde exécution par ce relecteur ; les vingt entrées contrôlées sont identiques. Ces tests recouvrent des suites existantes et ne doivent pas être additionnés aux totaux déjà annoncés.

Les contrôles exercent le repérage Feral et ses blocages d’avant-bras, les collisions de projection et checkpoints, l’identité sauvegardée commune à plusieurs vues, la réutilisation des catalogues ainsi que le cadrage des pièces et des pivots. Aucun nouveau contrôle navigateur ou artistique n’est revendiqué ici.

## Limite observée : volant reçu sur un appui intermédiaire

Dans `stepEnemyMeleeHitReaction`, une réception réelle fait passer `knockbackRestY` à la hauteur du contact, y compris pour une espèce volante. Le retour libre et le contact avec un plafond sont couverts par les tests et préservent l’altitude capturée ; cette affirmation ne doit pas être généralisée à toutes les réceptions sur plateforme.

Une invocation directe du vrai contrôleur compilé, avec `oseris-iv--canopy-razorwing`, reproduit le cas suivant : acteur haut de 20 pixels, altitude initiale `y = 200`, impulsion verticale `−300 px/s`, plateforme traversable à `y = 210`. Après projection puis réception, l’acteur se stabilise à `y = 190` et son `knockbackRestY` vaut également 190. Le retrait du support une fois la réaction terminée ne rétablit pas l’ancienne altitude dans ce contrôleur. Les paramètres et observations sont enregistrés dans le reçu JSON.

Cette observation justifie une **qualification du bilan**, sans correction aveugle de la physique. Préserver systématiquement l’ancien `restY` pourrait maintenir le volant indéfiniment en réaction contre le support qui empêche ce retour. Le comportement complet de reprise du vol au contact d’un appui serait un travail dédié. Aucun changement de solveur n’est recommandé pour cette livraison sur la seule base de ce cas.

Les preuves historiques restent inchangées. Aucun build global ni parcours complet de campagne n’a été exécuté dans cette relecture.
