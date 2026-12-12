# Saignement natif dans les Îles — preuve du 10 décembre 2026

Le seul profil partagé de saignement est `samurai-katana-phg`, dans `weaponModelGameplay.ts`. Cette tranche réutilise `applyWeaponBleed` et `tickWeaponBleed` ; elle ne crée ni table de dégâts ni poison. Le profil de poison n’existe pas dans ce contrat natif.

## Autorité des dégâts

Un contact de lame non lancé propose un `bleedContactId`. L’hôte applique d’abord le véritable impact, puis appelle `confirmIslesWeaponHitV268(state, hit, {accepted, healthBefore, healthAfter, active?, dead?})`. Seule une baisse de santé réelle sur cible active et survivante applique la plaie. Un reçu est consommé une fois ; sans confirmation, il expire au prochain pas. Les lancers, coups bloqués, refus, victimes déjà mortes et effets périodiques ne créent pas de plaie.

Les impulsions reviennent par `out.hits` avec `status: "bleeding"`, arme et identité de plaie conservées, sans poussée ni immobilisation supplémentaire. La santé et les morts demeurent la propriété des fonctions natives d’hôte. Un retour létal supprime immédiatement la plaie. L’inactivité et la pause figent le délai ; la disparition ou la mort de la cible purge la plaie. Aucune immunité d’espèce n’est inventée.

Les boss exposent un callback optionnel `onHitApplied(index, healthBefore, healthAfter)` pour chaque baisse réelle du corps, avec les indices d’impacts originaux. Une pièce seule, un plafond de phase ou le choix narratif final n’en produisent pas. L’hôte doit confirmer après lecture du statut final du boss et suspendre les plaies d’un boss `awaitingChoice`.

## Compatibilité et tests exécutés

`modelSelections` absent garde la forme et les événements historiques : 20 familles natives × 240 images, 4 800 comparaisons d’état et d’événements, y compris JSON exact. `legacy-parity-run-01/summary.json` contient les empreintes des sources et bundles réellement comparés. La source boss exacte de `f92ec49e` est archivée sous `BOSS-BASELINE-SOURCE.txt` (extension neutre pour ne pas entrer dans tsconfig) ; son SHA Git et son SHA256 sont vérifiés par le test, puis les deux boss sont comparés sur 720 images sans callback.

`core-tests.log` conserve les 8 tests saignement, 4 tests de retour boss et 9 tests existants de modèles. `native-regressions.log` conserve les 25 tests chasse libre, 13 chasse inversée et 10 boss existants. Total : 69/69. Eslint ciblé est passé. Ces preuves sont des tests de logique ; elles ne remplacent pas une interaction navigateur ou une revue artistique. Aucun build ou typecheck global n’a été exécuté pour cette tranche.

## Rejouer depuis la racine du dépôt

```sh
node tests/isles-equipment-bleeding-v1.test.mjs
node tests/isles-boss-hit-feedback-v1.test.mjs
node tests/isles-equipment-models-v1.test.mjs
node tests/isles-free-hunt-v1.test.mjs
node tests/isles-reverse-hunt-v1.test.mjs
node tests/isles-boss-v1.test.mjs
npx eslint app/game/isles/islesEquipmentV268.ts app/game/isles/islesBossV1.ts tests/isles-equipment-bleeding-v1.test.mjs tests/isles-boss-hit-feedback-v1.test.mjs
node scripts/check-isles-fps-legacy-parity-20261210.mjs --output-dir outputs/fps-followup-bleeding-parity-replay-01
```

Le comparateur exige un nouveau dossier de sortie et ne réécrit pas les attestations précédentes. Les plaies appartiennent seulement à la session vivante ; cette tranche ne change ni campagne, ni sauvegarde, ni récompenses. Voir `provenance.json` pour les empreintes gelées.
