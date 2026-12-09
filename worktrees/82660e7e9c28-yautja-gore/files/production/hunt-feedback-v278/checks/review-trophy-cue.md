# V278 — revue indépendante du repère de trophée

Revue du 9 décembre 2026, centrée sur `huntTrophyCueV278.ts`, son raccord dans
`HuntCanvas.tsx` et le contrat réel de collecte dans `trophyHarvestV111.ts`.

## Défaut trouvé et résolution

La première version ramenait dans le viewport le repère d'une carcasse suspendue
entièrement hors champ. Le parcours de rendu ne filtre pas les trophées selon
la caméra. Avec une source `(400, 318)`, une enveloppe `(366, 250, 68, 110)` et
un viewport horizontal `[600, 1880]`, le helper plaçait l'anneau visible en
`(627, 318)` et traçait une ligne vers le corps hors écran. Le même défaut a été
reproduit lors d'un déplacement vertical de la caméra.

La garde ajoutée sur les quatre bords conserve désormais le repère à sa source
lorsque toute l'enveloppe sort du viewport, y compris au contact exact d'un bord.
Le clipping natif du canvas reprend son rôle. Une enveloppe partiellement visible
continue de bénéficier du repère compact placé hors de sa silhouette.

## Vérification après correction

Commande réellement réexécutée dans la copie isolée :

```sh
node --experimental-strip-types --test tests/hunt-trophy-cue-v278.test.mjs
```

Résultat : **10 tests réussis, zéro échec ou test ignoré**. Les nouveaux cas
couvrent les quatre directions hors champ, les quatre contacts exacts avec les
bords, puis les quatre corps partiellement visibles. Les tests précédents
conservent la stabilité du flanc, les contraintes de largeur du libellé et le
placement vertical lorsque les côtés manquent de place.

Le déplacement concerne seulement l'annotation. La portée d'interaction reste
calculée depuis `trophyHarvestPoint` par `trophyHarvestInReach`. Aucun corps,
trophée, reçu ou propriétaire de sauvegarde n'est modifié par ce helper. La
mémoire du flanc reste une donnée de présentation dans une `WeakMap`.

## Portée

La capture historique `visual/attempt01/current-11-suspended-right.png` a été
inspectée : son repère est décalé à droite du corps. Le rapport de cet essai est
cependant **FAIL**, et n'est pas présenté comme une validation réussie.

Cette revue ferme la reproduction du défaut de caméra et contrôle le contrat de
collecte par lecture des sources. Elle ne constitue pas un nouveau parcours
monté, une campagne complète, un benchmark ou une validation artistique 1:1.
Aucun autre défaut confirmé dans ce périmètre. Aucun fichier de production n'a
été modifié par le relecteur ; seul le présent rapport a été créé.
