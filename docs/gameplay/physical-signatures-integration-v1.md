# Signatures physiques après intégration — 9 décembre 2026

La revue des raccords de PR a repéré deux nouveaux dessins qui ne reprenaient pas la classification physique déjà utilisée par leurs systèmes :

- Le sac Feral V253 remplace le slot modulaire `backpack`, classé `device` par `userHunterSlotVisionV269`. Ses passages natif et modulaire dans `HuntCanvas` utilisent désormais ce même scope de vision. Le sac n’hérite plus de la chaleur organique du chasseur. L’alpha reçu, les ancrages, le clipping et la composition du camouflage restent sous leur propriétaire existant.
- La pose protégée de la captive V17 utilise désormais la signature `fauna` vivante du renderer V16. Cette pose est admise uniquement pour la captive extraterrestre libre, vivante et au sol. Les corps morts, autres espèces et textures absentes restent traités par le fallback V16. La pose ne modifie ni collision, ni dégâts, ni état de sauvetage.

Ces valeurs sont les signatures de jeu existantes. Aucune nouvelle température canonique ou propriété de technologie Yautja n’est attribuée et aucun matériau d’atmosphère n’est modifié.

## Preuve ciblée

`tests/hunt-physical-signatures-integration-v1.test.mjs` reprend le harnais de module de `hunt-rituals-feedback-v270` et exécute les vrais dessins de `HuntCanvas` et de la captive V17, ainsi que l’adaptateur spectral réel. **3/3 tests passent**, couvrant les deux corps natif/modulaire et les modes naturel, thermique, électromagnétique et technologie Yautja. Les assertions portent aussi sur l’unicité du sac, son alpha, la restauration de la signature englobante et du contexte Canvas, ainsi que le fallback vivant/mort de V16.

Le raster final est un échantillon de pixel contrôlé. Cette recette vérifie les scopes de matériau et leur conversion ; elle ne certifie ni les pixels des PNG originaux, ni la fidélité artistique, ni un parcours navigateur complet. Les ressources et calibrations artistiques conservent leurs statuts antérieurs.

Les résultats et empreintes sont dans [evidence/physical-signatures-20261209](evidence/physical-signatures-20261209/).

```bash
node --max-old-space-size=768 --experimental-strip-types --test --test-concurrency=1 \
  tests/hunt-physical-signatures-integration-v1.test.mjs
```
