# V274 — comparaison ciblée des pixels et des ombres

**Résultat : 106/106 paires d’empreintes RGBA identiques.** Les 24 états comprennent 24 scènes, 41 corps natifs et 41 couches optiques. Les sept contrôles passent avant et après. Les 638 sources exécutées sont stables pendant les captures ; seule `app/game/isles/islesSceneV1.ts` diffère entre les deux exécutions.

| Mesure de cette recette | V273 avant | V274 après |
| --- | ---: | ---: |
| Mises à jour réelles des matrices d’ombres | 40 | 24 |
| Appels réels de dessin dans la passe d’ombres | 183 | 108 |
| Captures PNG conservées | 36 | 36 |
| Erreurs / avertissements navigateur | 0 / 0 | 0 / 0 |

Les comptes proviennent de `LightShadow.updateMatrices` et des vrais appels `renderer.renderBufferDirect` pendant `shadowMap.render`. Ils ne constituent pas une mesure de FPS ou de temps GPU. La scène conserve l’anticrénelage de production, les ombres 2048 × 2048, le corps natif 384 × 512 et les ressources engagées du dépôt. Le cadrage de contrôle est 640 × 480 à DPR 1.

## Détail par état

| Scénario / état | Empreintes scène + corps + optiques | Mises à jour avant → après | Dessins d’ombres avant → après |
| --- | ---: | ---: | ---: |
| surface / first-allocation-remote-fallback | 1 + 2 + 2 | 2 → 1 | 34 → 17 |
| surface / two-native-cloaked-idle | 1 + 2 + 2 | 2 → 1 | 8 → 4 |
| surface / two-native-pulse | 1 + 2 + 2 | 2 → 1 | 8 → 4 |
| surface / entering-cloak | 1 + 2 + 2 | 2 → 1 | 8 → 4 |
| surface / leaving-cloak | 1 + 2 + 2 | 2 → 1 | 8 → 4 |
| surface / camera-move-run | 1 + 2 + 2 | 2 → 1 | 8 → 4 |
| surface / leap-flight | 1 + 2 + 2 | 2 → 1 | 8 → 4 |
| surface / leap-land | 1 + 2 + 2 | 2 → 1 | 8 → 4 |
| surface / animated-caster-a | 1 + 2 + 2 | 2 → 1 | 8 → 4 |
| surface / animated-caster-b | 1 + 2 + 2 | 2 → 1 | 8 → 4 |
| surface / native-accessory-visible | 1 + 2 + 2 | 2 → 2 | 9 → 9 |
| surface / native-accessory-hidden | 1 + 2 + 2 | 2 → 1 | 8 → 4 |
| surface / explicit-shadow-invalidation | 1 + 2 + 2 | 2 → 2 | 8 → 8 |
| surface / underground-entry | 1 + 2 + 2 | 0 → 0 | 0 → 0 |
| surface / return-surface | 1 + 2 + 2 | 2 → 1 | 8 → 4 |
| surface / thermal | 1 + 2 + 2 | 1 → 1 | 4 → 4 |
| surface / thermal-return-normal | 1 + 2 + 2 | 2 → 1 | 8 → 4 |
| surface / night | 1 + 2 + 2 | 2 → 1 | 8 → 4 |
| surface / last-refractor-disappears | 1 + 1 + 1 | 1 → 1 | 4 → 4 |
| surface / visible-next-frame | 1 + 1 + 1 | 1 → 1 | 4 → 4 |
| surface / all-hunters-departed | 1 + 0 + 0 | 1 → 1 | 4 → 4 |
| underground-first / first-allocation-underground | 1 + 1 + 1 | 2 → 1 | 6 → 3 |
| underground-first / underground-initialized | 1 + 1 + 1 | 0 → 0 | 0 → 0 |
| underground-first / first-return-surface | 1 + 1 + 1 | 2 → 1 | 6 → 3 |

## Revue du correctif

La garde inspecte les descendants visibles des personnages réfractants avant leur masquage. Un accessoire visible qui projette une ombre conserve les deux mises à jour. Le fond est rendu avant toute suspension ; la politique automatique est restaurée dans un `finally` extérieur et recalculée par `applyUnderground` à l’image suivante. Le rendu de fond possède son propre `finally` pour rétablir cible, samplers et visibilité. Aucun cache interimage, délai réseau, paramètre de vision, animation ou réglage de qualité n’est modifié.

Le cas d’invalidation pose **ensemble** `renderer.shadowMap.needsUpdate = true` et `sun.shadow.needsUpdate = true` entre les deux passes. Il prouve le respect d’une demande globale. Une demande par lumière seule n’est pas testée ; aucun producteur de ce type ni hook entre les passes n’existe actuellement dans Isles.

## Exceptions et nettoyage

La baseline V273 conserve son défaut observé après une exception du fond : cible hors écran encore active, groupes natifs masqués et samplers non restaurés. V274 restaure ces trois états. Une exception de la passe principale restaure aussi la politique des ombres. Chaque résultat est relevé avant une récupération explicite appartenant au harnais. Les deux scénarios libèrent les ressources suivies et réduisent les toiles natives à 1 × 1 après leur destruction.

## Captures inspectées

- `production/continuity-20261209-v274/shadow-reuse/baseline-01/surface-two-native-pulse-scene.png` : Deux silhouettes camouflées et leurs lentilles apparaissent dans la scène ; le caster Three projette une ombre visible au sol.
- `production/continuity-20261209-v274/shadow-reuse/after-01/surface-native-accessory-visible-scene.png` : L’accessoire visible ajouté par la fixture et son ombre sont présents ; la garde conserve les deux mises à jour.
- `production/continuity-20261209-v274/shadow-reuse/after-01/surface-leap-flight-local-body.png` : Le corps natif complet est visible dans sa pose de bond, avec le masque, l’équipement et les dreadlocks.

Le caster animé de la fixture est un véritable Mesh Three avec AnimationMixer. Cette inspection technique ne valide pas artistiquement les assets ni une fidélité 1:1 à la franchise.

## Provenance

- Baseline : `production/continuity-20261209-v274/shadow-reuse/baseline-01/verification.json` — SHA-256 `2ccfb53b49b373a51da5a1345c05266b7b32f522f87e8c82ef56a34eb491c7e3`.
- Après : `production/continuity-20261209-v274/shadow-reuse/after-01/verification.json` — SHA-256 `cf4ab4184f4a2879c26f8748401802c94d1e8110717562f805e8bd38988941f3`.
- Scène avant : `a61bf36b9f0d24bdcb8b7a18b770e67e1f6b2eac0383fdf983d103dcc5853113`.
- Scène après : `97086f9af7e445b9a1f083239b2e0fc5eacf6bc50dd542cba10b070d0f909a77`.
- Observateur identique : `f9aab82a03b5f373c438cba37fd6af13c79c56bf9a99106fb3cfe89918e1d19c`.
- Les journaux stdout/stderr et les messages navigateur sont conservés sans filtrage dans chaque dossier de capture.

## Recettes de continuité complémentaires

Ces commandes conservent les runners V272. Elles doivent être exécutées séquentiellement, une seule fois chacune, après libération des tâches de profilage/TypeScript. Les scripts définissent déjà `NODE_ENV=production` et `NEXT_PUBLIC_ISLES_V1_QA=1` lors du bundling ; aucun service externe ou secret n’est requis. Les ressources publiques et audio sont lues dans les blobs du HEAD courant. Si `SHIP_TRAINING_SOURCE_COMMIT` existe dans l’environnement, il doit correspondre à ce HEAD.

### receiver13 — 13 contrôles

Un IslesMode complet et un émetteur léger au protocole réel. Fenêtre 1000 × 760, DPR 1. Délai générique 15000 ms ; préparation jusqu’à 240000 ms selon les étapes.

```bash
CHROMIUM_PATH=/tmp/chromium ISLES_VOCAL_REPORT_DIR=production/continuity-20261209-v274/isles-receiver13-after-01 node scripts/qa-isles-vocal-v272.mjs
```

### multiclient21 — 21 contrôles

Deux scènes IslesMode complètes, relais Phoenix loopback puis vrai serveur WS local. Fenêtre 1100 × 800, DPR 1. Délai générique 45000 ms ; préparation jusqu’à 240000 ms selon les étapes.

```bash
CHROMIUM_EXECUTABLE_PATH=/tmp/chromium ISLES_MULTICLIENT_REPORT_DIR=production/continuity-20261209-v274/isles-multiclient21-after-01 node scripts/qa-isles-multiclient-v272.mjs
```

Conserver le code de sortie, stdout/stderr complets, rapport, captures, traces et diagnostics. Un échec arrête sa recette ; les étapes suivantes sont non atteintes et ne deviennent jamais PASS. Les fenêtres produit restent 250 ms pour l’admission vocale, 750 ms pour la fraîcheur de pose et 560 ms pour la durée optique. Aucune conclusion réseau, nettoyage global ou performance de scène complète n’est transférée automatiquement depuis la présente recette ciblée.
