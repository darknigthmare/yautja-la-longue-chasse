# Revue des éclaireurs, molosses et accessoires de laisse

## Périmètre et reproduction

Le harnais `scripts/qa-hunt-support-v1.mjs` compile le client isolé
`scripts/qa-hunt-support-v1.client.ts` avec esbuild et le charge dans Chromium.
Il lit tous les fichiers de `app/game/data/huntSupportArtV1.json`, vérifie leur
empreinte SHA-256, puis fait décoder leurs vrais PNG au navigateur. Les corps
passent par `drawHuntScoutV1` et `drawHuntHoundV1` ; la chaîne passe par
`drawHoundLeashV1` après 120 pas du solveur physique réel. Seules les positions
de la scène et les commandes de démonstration sont des fixtures.

```sh
node scripts/qa-hunt-support-v1.mjs --build-only
CHROMIUM_EXECUTABLE_PATH=/tmp/chromium node scripts/qa-hunt-support-v1.mjs
```

Le chemin du navigateur peut être fourni par `CHROMIUM_EXECUTABLE_PATH` ; le
défaut portable du script est `/usr/bin/chromium`. Dans l'environnement de cette
revue, ce dernier est un lanceur dont le binaire cible manque : le binaire
disponible `/tmp/chromium` a été utilisé. Aucun service externe ni page du jeu
n'est ouvert par ce harnais.

Les sorties sont `hunt-support-v1-preview.png` (scènes et galerie),
`hunt-support-v1-game-scale.png` (scènes seules) et
`hunt-support-v1-browser-qa.json` (empreintes, dimensions, appels de rendu et
diagnostic alpha). L'échelle des scènes est contrôlée : une unité de monde
vaut un pixel CSS, avec un facteur de densité de 1. La galerie ajuste les tailles
pour montrer chaque dessin sur fond clair et sombre.

## Résultat final du 8 décembre 2026

La passe automatique a réussi sous Chromium 158.0.8127.0 : 19 PNG chargés,
19 empreintes et dimensions conformes, 30 corps visibles dans les deux scènes,
quatre chaînes de 24 maillons, aucun identifiant de chaîne manquant et aucune
erreur du navigateur. Les deux scènes respectent leur échelle de 1 pixel par
unité et la page ne déborde pas de sa largeur de capture. Cette passe vérifie
le chargement et l'exécution des vrais renderers ; elle ne mesure pas une
fidélité canonique.

La lecture visuelle des captures montre les quatre poses des deux molosses à
54 pixels de haut, avec un appui au sol cohérent entre repos, foulées et morsure.
Les deux vues natives du Falconer, le drone de la Sorcière et les trois dessins
de l'animal ailé sont présents. Les poses gauches des chiens sont des miroirs de
rendu de leurs dessins droits, pas des dessins additionnels.

Aucune frange rouge ou jaune saillante n'est visible sur les corps à cette
échelle, sur les deux fonds de revue. Les compteurs de pixels colorés dans le
JSON sont des diagnostics bruts : une couleur à alpha presque nul n'est pas
une preuve de défaut visible. Les PNG originaux n'ont pas été retouchés par le
harnais. Cette observation ne garantit pas la propreté des contours à toutes
les échelles ou sur tous les décors.

Les deux défauts relevés dans la première passe ont été corrigés et relus :

- Le collier provisoire conservait un halo blanc sur fond sombre. Le PNG de
  remplacement ne présente plus ce halo dans les deux vignettes de la galerie
  ni dans les scènes à la taille du jeu.
- Le socket universel `(0, -34)` plaçait le collier 2010 sur le haut du dos,
  derrière le cou. Les sockets adaptés à chaque identité déplacent ensemble
  l'ancrage physique et le rendu vers la base du cou.

La capture finale reprend le helper commun `houndCollarOffsetV1` : le 2010
utilise `(26 × facing, -30)` et le 2018 `(27 × facing, -31)`. Le harnais place
une vraie chaîne sur chaque identité, dans chaque sens. Le collier est dessiné
à une largeur de 28 pixels avec une rotation de `-0,95 × facing` radian et son
pivot placé sur l'anneau d'attache. La bande diagonale apparaît à la base du cou ;
le clip rejoint la chaîne sur les deux identités et dans les deux sens. Aucun
défaut visuel bloquant n'a été relevé à ces tailles et sur ces deux fonds.

Le camouflage du drone de la Sorcière est très discret avec son alpha de 24 %.
Le contraste des marqueurs était insuffisant sur fond clair dans la première
capture. Les libellés des éclaireurs et des relevés de gadgets disposent
maintenant d'un contour sombre de 2,2 pixels et leurs repères d'une ombre légère
de 2 pixels. La dernière capture montre les deux types de relevés lisibles sur
les deux fonds. Ces effets sont isolés par `save`/`restore` : le contrôle Canvas
natif vérifie leur absence après chaque overlay, avant le rendu des autres
PNG. Les suites `hunt-scout-view-v1` et `hunt-field-gadget-bridge-v1` passent
ensemble, soit 16 tests. Ces observations ne constituent pas une validation
complète de la lisibilité dans toutes les missions.

## Limites

La scène est une revue technique isolée. Elle ne lance pas une campagne, ne
teste pas le passage par les menus et ne remplace pas les tests natifs de
`HuntCanvas`. Le rendu d'une campagne complète et l'interface mobile n'ont pas
été vérifiés visuellement par ce harnais. Le contrôle visuel porte sur les
fichiers et les poses réellement présents au moment de la capture. Les assets générés conservent leur statut
`generated-unvalidated` ; aucune validation artistique ou canonique 1:1 n'est
déduite d'un résultat automatique `PASS`.
