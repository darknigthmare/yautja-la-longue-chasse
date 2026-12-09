# V273 — gravité et symétrie du trophée articulé

## Défaut corrigé

La chaîne générique de vertèbres était calculée dans le repère du crâne déjà
incliné. La dernière vertèbre conservait ainsi toute l'inclinaison du poignet,
même lorsque l'animation devait laisser pendre la colonne. Le paramètre de
direction était aussi appliqué dans le solveur puis dans la transformation du
canvas : les deux orientations du chasseur ne produisaient pas des mouvements
symétriques.

La correction est limitée à `drawArticulatedTrophyV270` dans
`app/game/systems/huntRitualPresentationV270.ts`. Le cou enregistré dans la
texture du crâne est d'abord transformé dans les coordonnées de la scène. Le
solveur existant reçoit ce point et l'angle du crâne ; il atténue cet angle le
long des huit segments pour revenir progressivement vers la verticale. La
texture de chaque vertèbre est ensuite orientée une seule fois selon le sens
du chasseur. Le crâne conserve sa transformation rigide et reste dessiné après
la colonne pour couvrir leur attache.

Le prélèvement humain à angle nul bénéficie de la correction de symétrie. Les
appelants qui inclinent le crâne bénéficient aussi du retour de la colonne
vers la verticale. Ce changement n'ajoute pas une simulation physique liée à
la vitesse du joueur : il corrige les repères de l'articulation déterministe
existante, échantillonnée uniquement depuis le temps de simulation.

## Contrats conservés

- Même API, mêmes textures, mêmes rectangles source et même point de cou.
- Huit segments de longueur constante ; chaque début coïncide avec la fin du
  segment parent, sans extension artificielle de la colonne.
- Crâne seul, masque et insigne conservent leurs exclusions anatomiques.
- Pause stable. En mouvements réduits, aucune oscillation temporelle ; à angle
  nul la colonne reste verticale comme précédemment.
- Aucun changement de prise de la main, d'inventaire, de récompense, de rite,
  de collision ou de sauvegarde.
- Le Cryostalker conserve son articulation et sa silhouette propres dans
  `drawRiggedCampaignTrophyV270` ; une gravité humaine ne lui est pas imposée.

## Vérification ciblée

Commande exécutée :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/hunt-trophy-followthrough-v273.test.mjs tests/hunt-ritual-blood-v270.test.mjs
```

Résultat : **24 tests réussis, aucun échec**. Parmi eux, les quatre nouveaux
tests de `tests/hunt-trophy-followthrough-v273.test.mjs` reconstruisent les
matrices des véritables appels `drawImage` pour vérifier la gravité, le miroir
dans les deux orientations, le cou peint, toutes les longueurs et connexions,
la restauration des transformations du canvas et la stabilité temporelle.
Les deux tests de gravité et de symétrie échouaient avant la correction ; ils
réussissent avec celle-ci.

Ces contrôles de géométrie ne constituent pas une validation artistique ni
une preuve de performance. Les captures et vérifications du rendu navigateur
sont consignées séparément dans le rapport général V273.
