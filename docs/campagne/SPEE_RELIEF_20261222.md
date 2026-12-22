# SPEE · Relief et repères

Story: SPEE-RELIEF-1222. Demande du 22 décembre 2026 : « que ça fasse pas vide, qu'il y ait de la verticalité, qu'il y ait des falaises, des vallons, des montagnes ».

## Ce que le joueur vit

- Chaque biome a ses chaînes, ses falaises en gradins, ses gorges, ses aiguilles et ses cratères. Sur 400 m, le dénivelé médian va de 81 m (marais) à 260 m (volcan). Plus de la moitié du sol reste calme pour se poser et chasser.
- Une paroi raide se grimpe : le chasseur s'y plaque, avance main après main, deux fois moins vite. La caméra passe sur l'épaule libre.
- Neuf familles de repères dépassent de l'horizon : arches, ossements anciens, arbres géants, orgues de basalte, éclats, chapeaux géants, pierres dressées, corail, demoiselles coiffées. On marche dessous ; leurs pieds arrêtent la marche et la pose.

## Règles

- `exoRelief.ts` et `data/exoRelief.json` : formes et valeurs, tirées de la graine du monde.
- `exoLandmarks.ts` et `data/exoLandmarks.json` : une cellule de 430 m, à l'écart des ruines, des toits et de la ronde des colosses.
- `exoSurface.ts` : vitesse d'escalade, `wallAt`, limite de hauteur. Dans une galerie, aucune pénalité.
- Une sauvegarde faite avant ce relief est reposée sur le nouveau sol au chargement (`resettleExo`). Une position impossible reste refusée.

## Rendu

- Deux mailles emboîtées : 190 m fins autour du chasseur, puis l'horizon jusqu'à 46 km, rechargé par tranches de 2 700 points par image.
- Repères en trois finesses, écartés hors du champ de vision, un lot par forme.
- Parois avec bancs, feuillets et ravines ; pas de texture étirée.

## Vérifications

- `tests/spee-relief.test.mjs`, `tests/spee-landmarks.test.mjs`.
- Scène `relief` de `scripts/qa-spee-exo-hunt.mjs` ; planche `landmark` de `scripts/qa-spee-lineages.mjs`. Captures dans `production/qa/evidence/spee-relief-20261222/`.

## Limites connues

- Bêtes et colosses franchissent les parois sans règle de pente.
- Aucune mesure sur vraie carte graphique ni sur téléphone.
- L'éclairage reste direct plus ambiance : une illumination globale de type Lumen n'existe pas en WebGL2.
