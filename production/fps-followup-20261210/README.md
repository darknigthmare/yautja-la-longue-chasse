# Suite FPS — 10 décembre 2026

Base : `f92ec49e46e37426de50c5a5904c5fb6d568fc7e`, branche
`feature/fps-continuation-20261210`. Le [bilan](../../docs/gameplay/fps-followup-20261210.md)
décrit le périmètre et les limites ; la [bible](../../docs/MODE_FPS_YAUTJA.md)
conserve la distinction entre systèmes présents et suites de conception.

`qualification.json`, `visual-review.json` et `source-attestation.json` réunissent
trois contextes ciblés : 17 contrôles techniques réussis, 40 PNG bruts, sept
sélections et quatre baselines séparées. `artifacts.json` empreinte les 63
artefacts finaux ; `css-overlap-fix.json` attribue précisément la correction des
Îles sans réétiqueter son ancien lot.

- `regressions-command.txt` et `regressions.log` : 298 cas ciblés dans
  26 fichiers, tous réussis, aucun ignoré. Ce n'est pas la suite entière du dépôt.
- `source-build-result.json` et `source-build.log` : build vinext de source,
  sortie zéro et sources inchangées pendant la compilation. Prébuild DLC,
  audio et données de biomes omis dans ce checkout partiel.
- `typegen.log`, `typecheck.log`, `lint.log` : contrôles statiques du code courant.
- `native-projection/` : géométrie des plateformes, placement des annotations,
  optique et ombrage issu des palettes natives ; tests et diagnostics attribués.
- `bleeding/` : saignement partagé confirmé après dégâts réels, compatibilité
  de l'équipement sur 4 800 pas et du boss sur 720 pas. Le poison n'est pas
  ajouté. Les fixtures moteur ne constituent pas une victoire observée en jeu.
- `baseline/` : captures de la version précédente copiées sans modification.
  `isles-superseded-overlap/` conserve le lot dont les contrôles techniques
  passaient mais dont la pastille DOM recouvrait le bas de « LASER ACTIF ».
  Le nouveau lot des Îles est distinct ; les rapports natifs restent valables
  car leur graphe ne charge pas la feuille CSS corrigée.

Les rapports ont été produits avant le commit : `sourceCommit` est la base Git ;
les empreintes de sources, de bundles et d'assets décrivent les octets réellement
chargés. Les images montrent des états successifs, sauf indication de prélèvement
sur une même trame. Les mises à jour DOM et Canvas ne sont pas supposées synchrones.

Les assertions de base connues restent conservées dans
`../fps-20261210/known-legacy-parity/` et `../fps-20261210/known-ice-hint-failure/`.
Aucun ancien test en échec ni rapport qualifié n'a été réécrit.

Les mains et armes conservent leurs ressources et leur projection existantes.
Les glyphes et interfaces sont des adaptations originales ; ces preuves ne
certifient ni fidélité cinéma 1:1, ni toutes les armes, ni performance sur GPU
physique. Le passage natif reste en 2,5D, les Îles utilisent leur caméra 3D.
