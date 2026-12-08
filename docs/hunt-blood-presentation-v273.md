# V273 — Gouttes orientées et dépôts de sang

## Défaut observé

La planche native V272 `production/hunt-feedback-v272/qa/fieldwork-contact-and-release.png`
montre, pendant la levée du trophée, de grandes pastilles rondes rouges. Le dessin
précédent combinait un court trait et un disque plein pour chaque goutte ; après
collision, il utilisait une ellipse régulière. Les trajectoires étaient déjà liées
aux événements de coupe, mais ces silhouettes rendaient les projections trop rondes.

## Changement de présentation

`app/game/systems/huntBloodV270.ts` conserve son API publique et son propriétaire
d'état. Seul `drawHuntBloodV270` et ses deux helpers privés de contour changent.

- En vol, un contour effilé suit la vitesse réelle de la particule. La queue
  s'allonge avec cette vitesse et reste bornée ; le corps de la goutte est plus fin
  que l'ancien disque. Il n'y a plus de disque ajouté au bout d'un trait.
- À l'impact, le même point de contact porte une forme aplatie irrégulière et un
  petit cœur humide. Aucun satellite supplémentaire n'est créé. Les taches suivent
  toujours la plateforme réellement touchée et tombent si son support disparaît.
- Le `spread` déjà tiré avec la graine de l'événement donne une variation stable au
  contour. Le rendu ne retire aucun nombre aléatoire, ne modifie aucun objet de
  simulation et n'ajoute pas d'horloge.
- Le sang Yautja conserve son halo vert et reçoit un cœur clair effilé. Les humains,
  synthétiques, xénomorphes, plantes et autres espèces gardent leurs propres couleurs
  sans émission lumineuse. Le halo ne devient pas une signature de chaleur ou de
  technologie ; le wrapper de vision reste propriétaire de cette interprétation.
- En mouvement réduit, les particules stationnaires restent sur leur impact et les
  contours n'ont pas de longue traînée. En gore réduit, les deux phases gardent de
  petits points, sans courbes de projection ni cœur brillant. Le drapeau réduit déjà
  enregistré sur une particule reste respecté si le réglage global change ensuite.

Le dessin multiplie désormais l'alpha hérité par le fondu de la particule et
restaure l'état Canvas après chaque callback, y compris si un wrapper lève une erreur.
Les valeurs transitoires invalides sont ignorées ; les dimensions du dessin restent
bornées au maximum authored de quatre unités de rayon. Ces protections n'altèrent pas
la collision ni la taille physique d'une goutte.

## Contrats conservés

Les profils d'espèce, les points d'émission, les vitesses, la gravité, les collisions,
les durées, le nombre de particules par événement, les supports mobiles et les
plafonds de **240 particules / 56 taches** restent inchangés. Aucun asset, format de
sauvegarde, événement de son ou règle de combat n'est ajouté par ce changement.

L'intégration utilise les conventions du guide local `docs/GAMEDEV_AGENT_GUIDE.md`
et le rendu Canvas existant. Les références externes épinglées moteurs personnalisés
et game-feel, déjà indisponibles lors de V272, ne constituent pas une preuve de ce rendu.

## Vérification ciblée

Commande exécutée :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/hunt-blood-presentation-v273.test.mjs tests/hunt-ritual-blood-v270.test.mjs
```

Résultat : **26 tests réussis, zéro échec**, dont six nouveaux contrôles V273.
Le nouvel enregistreur applique les transformations Canvas aux points effectivement
dessinés ; il vérifie l'orientation de la queue, la silhouette aplatie, le déplacement
avec un support, la stabilité au repaint, l'absence de mutation, la réduction des
effets, les profils d'émission, l'alpha hérité et la restauration de l'état graphique.
Les contrôles V270 couvrent toujours collisions, durée finie et budgets.

Ces contrôles de commandes graphiques ne certifient ni l'apparence artistique ni les
performances. Les captures natives et leur contexte sont consignés dans les preuves
globales V273 ; aucune mesure de FPS, campagne complète ou validation humaine d'asset
n'est revendiquée par ce document.
