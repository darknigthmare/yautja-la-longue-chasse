# Sources de mobilité au comptoir · 2 décembre 2026

Les 40 sources HD 01–40 sont relues à partir de main `0a56eb56ed0a59a531c86ce228523ef9488e6b88` et du manifeste historique `docs/campagne/mobilite/LIVRAISON_HD_31_40_20261106.json`. Le nouveau registre `app/game/systems/mobility/source-art-20261202.json` lie chaque ID de modèle à sa source, ses dimensions et ses empreintes.

## Intégration dans le parcours existant

Le joueur ouvre le comptoir physique des Forges puis le registre de mobilité. Le bouton du modèle sélectionne sa fiche réelle ; `MobilityGarage` monte `MobilitySourcePreview` avec cet ID. Le catalogue emploie la même résolution `mobilitySourceArt` pour `previewPath`. Il ne s'agit pas d'une galerie séparée.

- **28 sources machines supplémentaires** sont exposées sous `public/game/mobility/v2/catalogue/`, avec les mêmes identifiants de blobs Git que leurs originaux.
- Les quatre aperçus V1 pilotables et les six sources HD de montures déjà publiques sont réutilisés sous leurs chemins existants.
- **38 vues HD** sont ainsi disponibles dans les fiches ; elles restent des poses statiques de conception.
- Les modèles 01 Blade Fighter K-93 et 06 Hunter Speeder conservent une description textuelle et le motif de correction. La mâchoire Kenner et la posture du pilote sont incompatibles avec leurs briefs ; ces études ne sont pas promues.
- Les dix montures 41–50 conservent leur parcours et leurs représentations existants. Cette passe ne prétend pas produire leurs HD manquantes.

Le composant garde la source entière, son rapport natif et ses marges, sans découpe, miroir, réencodage ou nouvelle emprise physique. Les fonds et halos d'origine restent des éléments de la fiche de conception ; ces images ne sont pas employées comme unités sur le terrain.

Les réserves historiques demeurent visibles dans « Vue et limites de conception » : référence primaire Viper, croix humaines du Medivac, états/VFX inclus, véhicules vides, équipages absents, projecteur Enforcer de mauvaise couleur, anatomie des montures, etc. Les créations originales restent originales du jeu ; aucune fidélité canonique 1:1, revue artistique humaine, animation ou aptitude nouvelle n'est déduite d'un chargement réussi.

## État et erreurs

Chaque sélection réinitialise son chargement par ID. Les dimensions décodées doivent être exactement 1536 × 1024. Un échec ou une dimension inattendue affiche une erreur dans la même fiche et une commande pour recharger la même image. Aucun autre modèle ne sert de remplacement. Le registre de propriété, le portefeuille, le permis, les conditions d'achat et de conduite ne changent pas en parcourant les vues.

## Vérification

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/mobility-source-art-20261202.test.mjs tests/mobility-core.test.mjs tests/mobility-integration.test.mjs tests/mobility-build-boundary.test.mjs
node scripts/qa-mobility-source-art-20261202.mjs
```

Le test de source vérifie les empreintes des copies publiques, les identités et la conservation des acquisitions. Les tests existants de transaction restent nécessaires. Le parcours navigateur monte le vrai composant garage et le writer dans le harness natif existant ; il reste distinct d'un trajet complet depuis le Homeworld.

Aucun test, build ou navigateur n'a été exécuté depuis l'environnement Cloud indisponible au moment de ce commit. La qualification et les captures doivent être rattachées au commit réellement testé ; cette note ne déclare pas leur succès.
