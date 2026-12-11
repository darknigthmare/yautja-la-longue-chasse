# V6 — vérification ciblée de la présentation physique

## Résultat

- 36 tests passent, aucun échec, aucune exclusion : 9 nouveaux scénarios V6,
  11 scénarios de présentation V1 et 16 scénarios de contact V4.
- ESLint passe sur les quatre sources modifiées et les deux nouveaux tests.
- `git diff --check` passe sur ce périmètre.
- Les empreintes des fichiers vérifiés sont identiques avant et après les
  commandes. Les détails figurent dans `verification.json`.

Les sorties brutes sont `regression.log`, `lint.log` et `diff-check.log`.
Une sortie vide de lint ou de diff-check correspond au code de sortie zéro
enregistré dans le fichier de vérification.

## Reproduction

```bash
node --max-old-space-size=550 --import tsx --test --test-reporter=spec --test-concurrency=1 tests/biomask-ground-presentation-v6.test.mjs tests/isles-ground-mask-presentation-v6.test.mjs tests/biomask-presentation-v1.test.mjs tests/biomask-ground-contact-v4.test.mjs
node --max-old-space-size=550 node_modules/eslint/bin/eslint.js app/game/biomaskPresentationV1.ts app/game/biomaskGroundContactV4.ts app/game/isles/islesGroundMaskGeometryV5.ts app/game/isles/islesSceneV1.ts tests/biomask-ground-presentation-v6.test.mjs tests/isles-ground-mask-presentation-v6.test.mjs
```

## Ce que ces preuves établissent

Les tests comparent les matrices natives, les coins et l’altitude des
interceptions. Ils parcourent plusieurs échelles, les deux facings et des
angles de repos positifs/négatifs. Ils utilisent le vrai cycle pour capturer
l’angle, transférer l’objet et restaurer l’opération depuis JSON. La matrice au
pickup reste identique à la matrice canonique du masque déposé, même pour le
chasseur orienté à gauche.

Le harnais Isles extrait la vraie closure `renderGroundMask` et ses helpers
depuis `islesSceneV1.ts`. Un plan Three déjà attaché reçoit 90 poses et yaws,
en vérifiant le grip, les bornes, le signe de rotation et l’indépendance à la
caméra. Un seul rendu de copie et une seule lecture d’alpha suffisent. Le test
suivant confirme qu’un changement de condition ou de vision invalide la
copie, contrairement au mouvement et au curseur du geste.

## Limites

La source alpha du harnais Isles est synthétique. Ce résultat valide les
transformations de la vraie closure et le cache ; il ne certifie pas les
textures artistiques, un rendu GPU, une interaction navigateur ou une mesure
de performance en jeu. Le runtime local est Node 24, tandis que le workflow
CI étudié utilise Node 22. Aucun build global ni contrôle TypeScript complet
n’a été lancé par ce lot. Les validations des hôtes et de la physique sont
suivies séparément par le lot d’intégration V6.

La note de conception est
`docs/gameplay/biomask-ground-presentation-v6.md`.
