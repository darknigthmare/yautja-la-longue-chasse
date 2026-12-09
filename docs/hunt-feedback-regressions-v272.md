# V272 — caméra en pause et identité des fluides

## Caméra liée à la simulation

Le rendu de chasse tirait un nouveau nombre aléatoire à chaque peinture pour
positionner la caméra pendant un impact. En pause, l'intensité du tremblement
restait figée mais la caméra continuait à bouger. La préférence de mouvements
réduits n'était pas appliquée à ce déplacement résiduel.

`sampleHuntCameraShakeV272` remplace ce tirage par un bruit interpolé déterminé
par le temps de simulation et l'intensité existante. Plusieurs peintures du même
instant donnent le même déplacement. La simulation fait toujours décroître
l'intensité ; une reprise poursuit donc l'effet sans minuterie supplémentaire.
Le mode de mouvements réduits produit un déplacement nul. Le soin, les dégâts,
le cri du médicomp et les sauvegardes n'acquièrent aucun nouvel état.

Le test appelle le véritable `hurtPlayer`, met la chasse en pause par son entrée
native, puis répète `stepGame` et `renderGame`. Une seconde régression compare
les transformations du rendu en mouvements réduits avec celles d'une intensité
nulle. Ces deux cas échouaient avant le raccord et réussissent après celui-ci.
Ils enregistrent les transformations Canvas ; ils ne constituent pas une
mesure de confort visuel ou de performances dans un navigateur.

## Catégorie des anciennes proies

La génération de sang récupérait la catégorie du catalogue V8 uniquement,
alors que la création des ennemis reconnaît aussi le catalogue V7. Les six
plantes de ce dernier tombaient donc dans le profil générique de la faune.
Le raccord utilise maintenant `ecologyV8EnemyForId(...) ?? enemyV7ForId(...)`.
Le calcul de leur signature de vision applique la même catégorie : les plantes
V7 restent des végétaux, vivantes comme après leur défaite.

Les régressions font subir un impact puis une défaite aux six plantes V7 :
`carnivore-vine`, `spore-bloom`, `razor-reed`, `grapple-root`, `acid-pitcher`
et `sentinel-orchid`. Leur fluide conserve le profil `flora`, sans halo lumineux,
avec les limites de particules du mode de gore réduit. Les routes V8, humaine,
synthétique, xénomorphe, Yautja et mécanique sont aussi exercées avec la fonction
de dégâts de production. Le halo demeure propre au profil Yautja ; les machines
n'émettent pas de fluide organique.

## Vérification ciblée

```bash
node --experimental-strip-types --test --test-reporter=spec tests/hunt-camera-feedback-v272.test.mjs
node --experimental-strip-types --test --test-reporter=spec tests/hunt-blood-routing-v272.test.mjs
```

Résultats au développement : **4/4** contrôles caméra et **3/3** contrôles
de routage des fluides. Les validations consolidées de la V272 complètent
ces passes ciblées. Les preuves historiques V270/V271 restent inchangées.
