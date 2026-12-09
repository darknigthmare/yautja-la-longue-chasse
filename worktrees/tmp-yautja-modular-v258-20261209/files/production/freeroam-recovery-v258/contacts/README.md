# Reprise des contacts montés et du chargement anatomique — V258

## Point de départ et portée

Le travail repart du commit `194eb34f1`, qui contient la reprise V254 sur le main actualisé. Le bundle de référence a été créé avant les modifications des contacts ; son SHA-256 est inscrit dans `baseline-inputs.json`. Les preuves V255–V257 perdues ne sont pas réattribuées à ce code.

La collection actuelle comporte 83 variantes modulaires. Les matrices utilisent aussi les six corps natifs avec trois gabarits, soit 101 apparences. Ce nombre est calculé dans les recettes et ne reprend pas les comptes de la conversation précédente.

## Changements

- Les sept postes bilatéraux utilisent les deux points de prise existants dans l'ordre anatomique correspondant. L'ordre est établi dans `traversalTransportArtV246`, ce qui garde les liaisons dessinées par le renderer et le solveur sur les mêmes prises. Aucune coordonnée de leur image source ne change.
- Ice Skimmer et Cliff Crawler inversent uniquement les deux affectations de mains dans leurs profils V252. Les sièges, pieds, polygones de premier plan et sources restent identiques.
- Les commandes placées devant le bassin autorisent une inclinaison du torse jusqu'à 0,9 radian. Le premier intervalle atteignable trouvé parmi 45 candidats est affiné par 16 subdivisions. Le test scalaire utilise les vraies épaules, longueurs de segments et contacts de paume ; il ne repose ni les bras ni le squelette.
- Un poste bilatéral peut demander une correction dans l'un ou l'autre sens selon l'anatomie et le cycle. La recherche alterne 22 écarts de chaque côté de l'inclinaison initiale, puis effectue 16 subdivisions dans le premier intervalle atteignable, soit 60 évaluations au maximum. La plage augmente avec l'installation sur le siège ; il n'y a pas de déclenchement brusque à 0,95.
- La pose ne lance qu'une première passe de `fitArms`, puis au plus une passe finale pour ces postes. Une passe résout les deux bras. Les pieds et le bassin restent contraints comme auparavant ; aucune translation de segment n'est allongée.
- `vehicleStation` vient du mode réel du catalogue. Le nouveau réglage concerne les postes de profil enregistrés des véhicules. Les rênes d'Ice Fang et les animations de montures gardent leur voie précédente.

Les compteurs `armSolve` rendent la borne vérifiable sans instrumentation du renderer. Ils ne constituent pas une mesure de temps de rendu.

## Chargement du cavalier

`mountedHunterAnatomyAssetsV255.ts` reproduit le choix des cutouts de `HunterRigPreview` : pièces sélectionnées, tête native correspondant au masque porté, substitutions des mains fermées, gant emprunté, perspective montée active, pièces remplacées par un équipement et sac Feral. Les thumbnails de corps complets ne sont pas utilisés par le rig et ne conditionnent plus son chargement.

Le composant monté attend ces sources avant d'exposer ses trois passes. Une erreur de pièce sélectionnée conserve le réglage et affiche l'état d'erreur ; la réouverture d'un chargement ou un changement d'apparence annule les anciens callbacks. Les images dont les dimensions sources sont enregistrées gardent un contrôle exact de dimensions. Les autres cutouts doivent être effectivement décodés avec des dimensions positives ; leurs dimensions de placement dans le rig ne sont pas présentées comme des dimensions PNG.

Cette porte de chargement ne certifie pas la ressemblance artistique de chaque source, ni l'ensemble des accessoires natifs hors de sa liste. Les images restent `generated-unvalidated`.

## Recettes bornées

Exécuter une seule recette lourde à la fois, après libération du navigateur partagé :

```bash
NODE_OPTIONS=--max-old-space-size=512 node scripts/qa-mounted-contacts-v258.mjs --matrix
NODE_OPTIONS=--max-old-space-size=512 node scripts/qa-mounted-contacts-v258.mjs --cycles
NODE_OPTIONS=--max-old-space-size=512 node scripts/qa-mounted-contacts-v258.mjs --mechanical
NODE_OPTIONS=--max-old-space-size=512 node scripts/qa-mounted-contacts-v258.mjs --unchanged
NODE_OPTIONS=--max-old-space-size=512 node scripts/qa-mounted-contacts-v258.mjs --benchmark
NODE_OPTIONS=--max-old-space-size=512 node --test tests/golden-angel-mounted-preload-v252.test.mjs
```

Le bundle courant est construit une fois par recette ; le service esbuild est ensuite arrêté. Le baseline sauvegardé est réutilisé après contrôle de son SHA-256. Si ce fichier temporaire n'existe plus, la recette peut rebâtir les modules depuis le commit de référence, en lecture seule. Aucun reset, checkout ou fetch n'est nécessaire.

Les groupes de la matrice couvrent 13 véhicules avec commandes devant le bassin et 7 postes bilatéraux, dans les deux sens et à trois vitesses. La recette de cycles utilise neuf apparences explicites, deux vitesses et 31 phases par cycle, soit 22 320 poses. Le benchmark alterne l'ordre avant/après sur sept lots ; il ne sert pas de seuil de PASS et ne fournit aucun FPS navigateur.

## État des preuves

La première exploration de réaffectation au repos (`order-only-probe.json`) couvre 623 poses et ne prouve pas les cycles de course. L'exploration initiale du solveur (`initial-scalar-probe.json`) conserve les 32 échecs bilatéraux trouvés en course avant la correction vers le torse droit. `matrix.json` conserve l'interruption du premier essai par `esbuild: write EPIPE`, avant ses assertions de poses. Ces fichiers restent des diagnostics historiques, pas des PASS du résultat final.

Les résultats de recette finale seront inscrits ici après leur exécution. Aucun navigateur, validation humaine de fidélité ou temps de jeu n'est inféré d'un résultat Node.
