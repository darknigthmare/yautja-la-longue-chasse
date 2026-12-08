# V272 — gestes de coupe, appui et séparation du trophée

## Écart constaté

La V271 possédait déjà un dépeçage agenouillé, un outil fixé à la main et une extraction de crâne articulée. Les dernières limites concernaient le geste : le poignet oscillait continuellement selon le temps écoulé ; la préférence de mouvements réduits masquait les particules mais conservait cette oscillation ; la main arrière suivait le point de travail avec son pivot de poignet, puis montait avec la tête extraite. Les projections et le son de coupe suivaient aussi des fréquences indépendantes du geste.

La V272 conserve l'admission, les durées, l'usure de l'outil, le registre des prélèvements et les points d'appui physiques de la V112. Elle ajoute des canaux de présentation à l'opération déjà admise.

## Séquence et horloge

Les gestes suivent la progression normalisée de l'opération. Un outil usé allonge la même séquence ; il n'accélère pas les allers-retours du poignet.

| Action existante | Passages de coupe | Suite du geste |
| --- | --- | --- |
| Dépeçage | Trois tractions, avec récupération du poignet entre les passes. | Relâchement et redressement. |
| Peau | Deux passes plus longues. | Retrait de l'outil. |
| Tissu | Deux passes courtes séparées. | Retrait de l'outil. |
| Os secondaire | Trois passes courtes. | Retrait de l'outil. |
| Crâne et colonne | Deux incisions avant 31 % de l'opération. | Rangement de la lame jusqu'à 44 %, levage du trophée et libération indépendante de la main arrière. |

Le bras avant continue d'utiliser le solveur et la longueur réelle de lame V112. Le déplacement horizontal du point de coupe reste dans l'enveloppe de deux unités déjà contrôlée par l'admission. La main arrière utilise maintenant son véritable point de paume. Elle prend appui sur le bord proche du corps, puis se libère entre 38 et 60 % pendant le levage du crâne.

La pose se reconstruit à partir du même instant après pause ou rechargement. La présentation ne modifie ni les coordonnées de collision, ni l'horloge de l'opération, ni son résultat. En mouvements réduits, le geste de coupe conserve une posture et des mains stables pendant la phase de travail ; l'approche, le levage et la sortie restent lisibles.

## Portée de la main et morphologies

Le solveur mesure la variante sélectionnée avant de résoudre le contact. Le nouvel appui peut demander un accroupissement plus profond ; celui-ci est autorisé seulement si les deux jambes conservent leurs longueurs et leurs pieds posés.

La lame peut atteindre un corps que la main arrière nue ne peut pas toucher. Trois cas sont traités explicitement : corps trop éloigné, corps en hauteur à l'intérieur du rayon minimal du bras replié, jambes qui atteindraient leur limite de flexion avant le contact de paume. Dans ces cas, le bras arrière conserve sa pose relâchée d'origine. Le personnage ne prétend pas s'appuyer sur un point qu'il ne peut pas atteindre.

Le choix entre appui et main libre se fait à partir de la pose d'incision complètement installée. Il ne bascule pas au fil des oscillations ou du redressement du même rite. Les deux orientations, le personnage natif et les 76 anatomies enregistrées sont couverts par les contrôles de géométrie.

## Sang et son liés aux gestes

`huntFieldWorkCutEventsV272` compare les observations avant et après le pas de simulation. Il retourne un événement par passage au milieu d'une coupe et un événement distinct de séparation du crâne à 44 %. Les points d'émission restent sur l'incision du corps ; ils ne poursuivent pas le trophée levé.

Une observation répétée, un retour arrière, un autre corps, une autre action ou l'annulation d'une opération n'émet aucun événement. Un pas de simulation qui traverse plusieurs marqueurs les retrouve dans le même ordre. La fin acceptée du rite peut fournir sa progression finale à la présentation ; elle ne crée pas une seconde récompense.

Le raccordement dans `HuntCanvas.tsx` utilise ces événements pour les sons de travail et les projections. Le reçu réel conserve son son de rangement. Les profils de sang et les préférences de gore restent propriétaires de la représentation des particules.

## Points d'intégration

- [`huntFieldworkPresentationV272.ts`](../app/game/systems/huntFieldworkPresentationV272.ts) : description des gestes, appui, outil, événements de coupe et de séparation.
- [`huntFieldPresentationV112.ts`](../app/game/systems/huntFieldPresentationV112.ts) : solveur partagé, avec un paramètre optionnel d'appui arrière. L'absence de ce paramètre conserve le comportement V112 utilisé par l'admission.
- [`HuntCanvas.tsx`](../app/game/HuntCanvas.tsx) : opération réelle, variantes, rendu et événements de simulation.
- [`hunt-fieldwork-presentation-v272.test.mjs`](../tests/hunt-fieldwork-presentation-v272.test.mjs) : dix contrôles comportementaux dédiés.

## Vérification

Les dix nouveaux tests ont été exécutés avec :

```bash
node --experimental-strip-types --test --test-reporter=spec tests/hunt-fieldwork-presentation-v272.test.mjs
```

Ils vérifient l'horloge et l'admission héritées, les coupes, la réduction des mouvements, les pieds et les longueurs de membres, les paumes proches du corps, le relâchement pendant le levage, les portées sur plusieurs tailles et largeurs de corps, les trois cas limites physiques, les événements traversés une seule fois et la reconstruction après reprise.

Les quinze tests existants de `hunt-field-presentation-v112.test.mjs` et `hunt-fieldwork-anatomy-v270.test.mjs` ont également réussi avec le solveur modifié. Ils couvrent notamment l'admission originale et le contact de la lame dans les deux orientations.

Ces contrôles de géométrie ne constituent pas une revue artistique de tous les costumes. Les captures du rendu natif et des variantes, les tests du raccordement de simulation et le rapport consolidé du lot V272 sont produits séparément par la vérification d'intégration. Les gestes sont adaptés au rite jouable existant ; aucun minutage plan par plan du film n'est revendiqué.
