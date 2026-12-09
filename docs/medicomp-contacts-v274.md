# Médicomp V274 — appui réel de la paume

## Défaut mesuré

Le solveur de soin plaçait le pivot du poignet arrière au point d'appui du
médicomp. Il ne tenait pas compte du socket de la paume, situé à `(6, 13)` dans
la main enregistrée. Pendant les phases établies du geste, la paume se trouvait
donc environ 14,3178 unités de rig sous le point recherché, soit 4,29535 unités
dans la scène à l'échelle `0.3`.

Sur le rig natif, son décalage par rapport au boîtier était approximativement
`(-12.90, 17.32)` ; le boîtier s'étend de `y=-8` à `y=15`. La position des doigts
était donc sous sa face, et variait légèrement pendant la contraction douloureuse.

Cette erreur est reproduite sur le rig natif et les 76 anatomies enregistrées,
dans les deux orientations. L'audit n'a pas trouvé de dérive des pieds dans
ces anatomies : l'écart maximal mesuré avant correction était inférieur à
`2.35e-13` unité de scène. La portée de la pince pendant le contact était
également respectée. La correction porte donc sur la prise arrière.

## Correction

Dans `app/game/systems/medicompPresentationV270.ts`, le second segment du bras
arrière comprend désormais le socket réel `CANOPY_BACK_HAND_GRIP_V112` de la
main, comme le calcul de la prise avant le faisait déjà.

L'export `medicompKitGripV274(frame)` rend explicite le point d'appui du
boîtier :

```ts
{
  x: kit.x - 13 * scale * frame.facing,
  y: kit.y + 3 * scale,
}
```

Ces coordonnées appartiennent au boîtier déjà dessiné, qui conserve son
orientation verticale à l'ancre du bassin. Lorsque `settle === 1`, la paume
rejoint exactement ce point. Les transitions d'entrée et de sortie utilisent
le même poids de pose qu'auparavant ; à la fin du soin, le bras retrouve
complètement sa position de repos.

Le calcul conserve les rotations du tronc et de la tête, les appuis des pieds,
les longueurs des membres et le contact de la pince avec la cuisse. Le rig
retargeté est toujours marqué comme tel : le renderer ne peut pas appliquer
une deuxième fois les registrations de l'anatomie.

Le renderer reste responsable de l'ordre des couches entre les doigts,
le boîtier et la pince. Le point d'appui exporté permet aux preuves natives
de mesurer la paume visible indépendamment de cet ordre de dessin.

## Vérification

Commande exécutée :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/medicomp-contacts-v274.test.mjs \
  tests/medicomp-presentation-v270.test.mjs
```

**13 tests réussis, aucun échec ou test ignoré.** Les trois nouveaux tests
portent sur :

1. La position de la paume sur les 77 anatomies, dans les deux sens, aux
   échelles `0.22`, `0.45` et `1`, à sept instants d'ouverture, d'application
   douloureuse et de retour de l'outil. Ce test échouait avant la correction.
2. La conservation des matrices des pieds, des huit longueurs de membres,
   du contact de la pince et de la protection contre un double retargeting.
3. La continuité de la main aux limites de phase, la stabilité au repaint,
   l'immutabilité des entrées et le retour complet au repos.

Les dix tests historiques vérifient notamment les durées, le déclenchement
unique du cri, l'interruption et la reprise, la portée de la pince, le
rangement de l'outil avant fermeture et les transformations Canvas.

ESLint ciblé sur le module et le nouveau test : zéro diagnostic.

Ce lot ne modifie aucune charge, santé, sauvegarde, durée de soin ou règle
d'interruption. Les mesures géométriques ne constituent pas une validation
artistique humaine de toutes les anatomies ni une nouvelle certification
des mouvements du film. Le rendu natif est vérifié dans le dossier global V274.
