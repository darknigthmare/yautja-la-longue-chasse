# Décors V19 du 3 décembre

Les planches présentent les sprites transparents utilisés par le jeu. Chaque légende reprend l’identifiant de la variante pour retrouver sa fiche et son prompt dans l’atelier V19.


[Voir ensemble les 18 dernières variantes](dernieres-variantes.webp)
[Ouvrir le dossier de conception](../../../campagne/complements-20261203/README.md) · [Consulter les prompts, les sources originales et les empreintes du lot](../../../../art-source/v19/biome-decor/batches/2026-12-03-complements/manifest.json)

Pour contrôler ce lot depuis la racine du dépôt, lancer `node scripts/audit-biome-decor-v19-batch.mjs --manifest art-source/v19/biome-decor/batches/2026-12-03-complements/manifest.json`. Pour contrôler les 800 paires, lancer `node scripts/audit-biome-decor-v19.mjs --check-only`.

## Les décors pendant la chasse

![Captures du premier secteur des cinq missions, après le briefing](cinq-chasses-v19.webp)

Dans la version locale du jeu, le chasseur est entré dans le premier secteur de chaque mission depuis la route de test `/dev`. Les cinq parcours ont chargé 53 décors du lot. Le jeu en a dessiné 36 dans la zone visible du canvas.

| Mission | Planète | Nouveaux décors chargés | Nouveaux décors dessinés à l’écran |
| --- | --- | ---: | ---: |
| `swamp-hydra` | Naraka-Delta | 8 | 5 |
| `desert-sandmaw` | Serekh-9 | 10 | 8 |
| `ocean-leviathan` | Pelagos-M | 13 | 7 |
| `fungal-hivemind` | Mycora-V | 11 | 8 |
| `ruins-ancient-guardian` | Acheron-Sigma | 11 | 8 |

Toutes les requêtes de ressources de jeu et d’audio ont abouti pendant ces parcours. Chromium a également décodé et dessiné chacun des 258 nouveaux sprites dans le contrôle individuel du catalogue.

## Naraka-Delta · Mangroves

![25 décors de Naraka-Delta](swamp.webp)

## Serekh-9 · Désert

![56 décors de Serekh-9](desert.webp)

## Pelagos-M · Océan

![59 décors de Pelagos-M](ocean.webp)

## Mycora-V · Forêt fongique

![60 décors de Mycora-V](fungal.webp)

## Acheron-Sigma · Ruines

![58 décors de Acheron-Sigma](ruins.webp)
