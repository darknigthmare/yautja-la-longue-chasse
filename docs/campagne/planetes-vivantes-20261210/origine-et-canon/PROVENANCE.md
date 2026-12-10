# Origine et canon — lot Planètes vivantes

Les vingt nouveaux portraits A/B/C et les quatre portraits planétaires du premier atlas représentent des créations de la campagne. Leur identité vient du catalogue `planetaryDestinationsV1.ts`, et leur géographie du profil de reconnaissance associé. Une image générée n’établit aucun fait du canon de la franchise. Les noms, cadres et usages exacts sont recensés dans `public/game/planetary-v1/manifest-v1.json`.

## Sources conservées

- A : huit compositions distinctes ; B : huit ; C : quatre. Prompts complets conservés au manifeste et dans l’ancien manifeste de récupération.
- Premier atlas : source originale conservée, puis correction imagegen de transparence ; quatre planètes et deux auxiliaires raccordés. Les variantes Ferrum/Nivalis restent sans liaison pour conserver les portraits historiques.
- Accessoires : PNG de génération initiale conservé. Prompt initial non récupéré ; aucun prompt reconstruit n’est présenté comme la source.
- Quarante-quatre portraits V10 sont conservés sans modification : 24 planètes, dont huit chasses, et 20 auxiliaires.
- Vingt-deux auxiliaires récents utilisent des symboles géométriques de navigation selon leur type. Ils ne sont pas comptés comme illustrations dédiées ou nouveaux sprites générés.

## Traitement et statut

Les PNG restent intacts. Le rendu SVG utilise les cellules, viewports et masques déclarés pour exclure les franges colorées extérieures ; l’anneau de Nacre possède un masque composé. Les coordonnées de jeu, les régions de surface et les conditions d’accès proviennent des systèmes de jeu, jamais de l’image.

La revue technique et l’examen visuel par l’agent sont documentés dans `ART_ET_SPRITES.md` et `art-verification/`. `humanArtValidated` demeure `false` partout. Le manifeste de récupération conserve son état daté, antérieur au raccord, afin de ne pas réécrire l’historique de production.
