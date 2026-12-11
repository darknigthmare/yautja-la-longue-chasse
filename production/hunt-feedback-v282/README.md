# Preuves V282

Les résultats finaux sont ceux de cette liste. Les autres journaux et les
dossiers `diagnostics-*` conservent les essais intermédiaires et leurs défauts
identifiés ; ils ne représentent pas l'état final.
Les espaces de fin de ligne des journaux ont été retirés pour conserver un
diff propre ; leurs diagnostics et résultats sont conservés.

| Preuve | Résultat et portée |
| --- | --- |
| `final-scope-tests.tap`, `final-scope-command.json` | 188/188 tests, 17 fichiers, sources de production et de tests inchangées pendant la passe. Anatomies, anciennes méthodes, stockage, Isles, poses, victoires, trois sprites mesurés, atelier et stock partagé V18. |
| `scoped-typecheck.log`, `scoped-typecheck-command.json`, `tsconfig.scoped.json` | Contrôle strict des modules concernés et de leurs imports transitifs, y compris HuntCanvas, avec la configuration du projet et les déclarations Next réelles. |
| `final-lint.log`, `final-lint-command.json` | Commande et résultat ESLint de tous les fichiers de code modifiés ou créés. |
| `full-typecheck-interrupted.log`, `full-typecheck-interrupted-command.json` | Contrôle global arrêté localement, code 137, sans diagnostic TypeScript. Ne constitue pas un résultat global réussi. |
| `native-node-visual/01-anatomy-and-victory-native.png` | Coupure, tenue et victoire pour main humaine partielle, tête synthétique et tête xénomorphe. |
| `native-node-visual/02-anatomy-and-victory-native.png` | Mandibule Yautja, dent de faune et oreille humaine aux trois mêmes étapes. |
| `native-node-visual/03-head-methods-victory-native.mp4` | Deux méthodes réelles, puis victoire, 10 secondes à 24 images/s. Vidéo muette. |
| `native-node-visual/report.json`, `inspection.json` | Mesures du driver, vérification des 871 sources et 58 assets, inspection des images et quatre frames de la vidéo, limites déclarées. |

## Reproduction

La commande exacte de chaque passe figure dans son fichier JSON. Les tests
finaux utilisent les dépendances verrouillées du dépôt ; le contrôle de types
ciblé peut être relancé avec :

```sh
node --max-old-space-size=3072 node_modules/typescript/bin/tsc -p production/hunt-feedback-v282/tsconfig.scoped.json --pretty false
```

Le driver `scripts/qa-hunt-trophy-gestures-node-v282.mjs` charge les fonctions
de production de HuntCanvas et les PNG/WebP réels du dépôt. Son environnement
Skia et les paramètres sont consignés dans `native-node-visual/report.json`.
Le répertoire `diagnostics-before-proportions` montre l'ancienne échelle des
petites pièces. `diagnostics-before-counter` montre le dernier problème de
pastilles et le corps humain brut avant l'ajout de son masque exact.

Les journaux `native-review-*` gardent aussi deux problèmes du banc de test
corrigés avant la passe finale : un clone de checkpoint créé dans le mauvais
contexte JavaScript, puis une comparaison exacte d'angles normalisés qui
différaient seulement d'environ 10⁻¹⁸ radian. Les tests finaux utilisent le vrai
trajet sérialisation/décodage/reprise, affirment explicitement le succès de la
reprise et contrôlent les angles à une tolérance de 10⁻¹² radian. Aucun garde de
production n'a été affaibli.

## Limites de la preuve visuelle

Ce sont des scènes contrôlées dans le moteur Canvas du jeu, exécutées avec
Node/Skia. Elles ne constituent pas une partie complète dans Chromium, une
mesure de fréquence d'images en jeu ni un contrôle auditif du bus Web Audio.
Les événements de rugissement et de bruit IA sont vérifiés séparément dans la
boucle réelle. La petite différence main/cible de la coupe synthétique
(1,175 unité, environ 1,74 pixel de planche) reste dans le rapport.

Les masques des cellules de mort couvrent les trois sources inspectées,
`colonial-marine`, `weyland-synth` et `xeno-drone`. Les autres sources conservent
leurs présentations anciennes tant que leur propre masque n'est pas mesuré.
Les nouvelles petites pièces et pièces non humaines sont procédurales ; aucune
fidélité artistique 1:1 de nouvelles textures ni validation humaine n'est
revendiquée par ces preuves.
