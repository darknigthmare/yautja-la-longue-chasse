# Vol du Razorwing et galeries du Burrow Wyrm

Depuis le registre de mobilité des Forges, termine le recrutement de la monture, atteins BOND 50, puis ouvre son parcours. Une sortie entamée peut être mise en pause aussi bien en vol que sous terre. Le point de reprise, la fatigue, les blessures et les balises sont enregistrés par le registre V156 avec les mêmes contrôles de révision que les autres sorties.

## Falaises battues

Le Razorwing décolle de la corniche en prenant de la vitesse vers l’avant. Maintiens le battement pour gagner de l’altitude. Les deux courants ascendants augmentent la portance. Les éperons ont des hauteurs différentes, indiquées sur la carte. La perte de vitesse fait décrocher la monture. Un contact avec le relief ou le sol hors des deux appuis interrompt la sortie et fait monter la blessure.

1. Prends le courant en vol à 18 u ou plus.
2. Survole l’éperon à 38 u ou plus.
3. Prépare ta descente vers le perchoir et pose-toi. Tu peux changer de cap à l’arrêt pour repartir.
4. Regagne la corniche et pose-toi pour consigner le parcours.

## Galeries du puits fossile

Le Burrow Wyrm ne fouit que dans le sol meuble. La commande Interagir bascule entre la surface et le sous-sol. La monture tourne et avance plus lentement dans les galeries. Elle s’arrête à la roche dure. La cavité se révèle lorsqu’elle est approchée sous terre. L’ouverture d’émergence reste visible douze secondes de simulation.

1. Fouis depuis le refuge et passe la veine du sud.
2. Remonte la galerie est et traverse la cavité.
3. Émerge dans la poche d’argile au nord.
4. Regagne le refuge en surface et arrête la monture.

Les deux parcours utilisent les portraits d’auteur livrés au lot XVII. Les arènes sont des cartes 2D conçues pour les capacités des fiches 46 et 48. Dans la nomenclature du classeur mobilité, cette tranche couvre les contraintes AERIAL_MOUNT, CLIFF_LAUNCH, AERIAL_CURRENT, ROOST_NODE, BURROW_MOUNT, SOFT_GROUND et CAVITY_SCAN dans les deux circuits. Une sortie complète donne une seule séance et jusqu’à quatre points de BOND. Une récupération conserve fatigue et blessures, sans crédit. Les sorties classiques déjà enregistrées restent rechargeables.

La plongée d’attaque, la détection de cibles aériennes, les destinations raccordées aux îles suspendues et le passage des alliés par le tunnel temporaire restent à brancher. Les parcours ne modifient pas encore les terrains des missions ou de la carte stellaire.

## Recette

- Dans `/dev?lieu=dev-mount-terrain`, les deux montures sont recrutées par les mêmes commandes du jeu dans une session jetable. Le trajet et les balises restent à jouer.
- `node --experimental-strip-types --test --test-concurrency=1 tests/mount-terrain-xviii.test.mjs` rejoue les itinéraires complets, le décrochage, la roche dure, les enregistrements, le retour et le crédit.
- Le cas Chromium `montures-vol-et-galeries` de `scripts/qa-dev-exercises-browser.mjs` utilise les commandes de la page dev pour vérifier l’envol, la première balise, la reprise, le fouissage et l’émergence. Il produit deux captures.
