# The Isles — limiter les transferts optiques inutiles, V275

## Problème et modification

La reprise de la PR #267 V274 conserve deux parcours multijoueurs incomplets : une voix reçue à 517,2 ms pour une fenêtre de 250 ms, et un flash reçu à 611,5 ms pour une impulsion de 560 ms. Les traces historiques montrent que la réception déclenche déjà le rafraîchissement audio immédiatement ; elles ne permettent pas d'attribuer tout le retard au transport ou au rendu. Ces deux critères restent ouverts.

Une source de travail inutile a cependant été confirmée dans `islesSceneV1.ts`. Le canvas optique séparé était marqué sale à chaque flash, même quand son chasseur était visible ou que la vision active n'utilisait pas la réfraction. Three peut transférer une texture liée à un sampler même lorsque le shader n'entre pas dans la branche qui la lit. L'image corporelle contient déjà les yeux lumineux dans la fraction visible du personnage.

La scène relie désormais le sampler et demande son transfert uniquement quand les quatre conditions du rendu optique sont réunies : une texture existe, son émission est positive, la vision est normale et la quantité réelle de camouflage dépasse 0,001. Toute autre image délie ce sampler. Dès le retour à une fraction camouflée visible, la texture optique de l'image actuelle est transférée, puis de nouveau à chaque image qui la lit. Aucun cache de pose, baisse de résolution ou changement de cadence des animations corporelles n'est ajouté.

Les horloges, la durée des flashs, la fenêtre de démarrage vocal et la consommation des anciens événements ne changent pas. Ce correctif n'est pas présenté comme la résolution des deux parcours sous charge.

## Vérification

La recette `scripts/qa-isles-optics-upload-v275.mjs` compare la scène V274 exacte au commit public `290284a2580baf1058cb027208977b5da9cd9639` à la scène modifiée. Les autres sources sont identiques et leurs empreintes sont enregistrées. Les deux bundles passent par le véritable rendu Three installé et WebGL2 dans Chromium ; un observateur transmet les appels et compte les callbacks réels de mise à jour des textures.

Les deux personnages utilisent volontairement des motifs géométriques Canvas, dont les lentilles se déplacent. Cela isole les usages du sampler et les transitions sans confondre ce test avec la vérification des sprites natifs ou de leur fidélité artistique.

| Contrôle | Résultat observé |
| --- | --- |
| Images avant/après | **12/12 empreintes RGBA identiques** |
| Transferts corporels sur les 12 images | **24 avant, 24 après** |
| Transferts optiques sur les 12 images | **22 avant, 10 après** |
| Cas sans prélèvement optique | Visible, thermique, électrique, technologique, flash éteint |
| Retour au prélèvement optique | Camouflage partiel/complet, retour en vision normale, nouveau flash |
| Nettoyage | Toutes les textures libérées une fois, ressources à zéro, canvases réduits à 1 × 1 |
| Erreurs JavaScript navigateur | **0** |
| Régressions Node ciblées | **59/59**, cinq fichiers |
| ESLint | Trois fichiers, aucune erreur ni avertissement |

Commandes exécutées :

```bash
node scripts/qa-isles-optics-upload-v275.mjs
node --experimental-strip-types --test tests/isles-render-resources-v270.test.mjs tests/isles-presentation-burst-v271.test.mjs tests/isles-vocal-protocol-v270.test.mjs tests/isles-remote-audio-v270.test.mjs tests/isles-remote-hunter-v269.test.mjs
node_modules/.bin/eslint app/game/isles/islesSceneV1.ts tests/isles-render-resources-v270.test.mjs scripts/qa-isles-optics-upload-v275.mjs
```

Les résultats, les empreintes des sources et les deux captures comparées figurent dans [le rapport](../../production/phg-mimicry-arsenal-20261209/isles-optics/verification.json). Les 12 transferts évités mesurent du travail supprimé dans ce scénario. Ils ne mesurent ni un gain de FPS, ni une durée GPU, ni l'amélioration de la latence des événements réseau.

Les preuves et échecs V274 restent intacts. Aucun build complet, parcours intégral de campagne ou certification artistique 1:1 n'est déclaré par cette recette.
