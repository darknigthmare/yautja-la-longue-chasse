# SPEE — visuel plus réaliste, au sol (22/12/2026)

## Animaux
Les corps étaient des boules et des bâtons. Ils ont maintenant une anatomie continue : torse, cou, crâne avec dents, mâchoire qui s'ouvre avant la charge, cuisse, jambe, pied griffu, queue et crête.
- Les six pattes plient au genou. Un pied ne quitte le sol que lorsqu'il avance.
- Un chasseur est long et creusé à la taille. Un herbivore est lourd, avec une bosse, un mufle large et des yeux sur les côtés.
- La peau porte écailles, bandes rompues, ventre clair et reflet humide. Le détail s'efface avant de devenir plus fin qu'un pixel.
- Le relevé de chaleur, les carcasses et la prise du crâne suivent le même corps.
- **Aucune règle de chasse ne change** : portées, points faibles et dégâts sont les mêmes.

## Sol et plantes
- Le sol garde des grains et des miettes jusqu'à un centimètre, près de l'œil.
- Une herbe rase et clairsemée relie les prés ; elle s'arrête sur les mondes sans vie végétale.
- De près, une couronne d'arbre a près de trois fois plus de feuilles, plus petites.
- Le sang est en gouttes projetées, plus sombre.

## Limites
- Rien n’a été mesuré sur une vraie carte graphique. En calcul logiciel, qualité « eco » : +5 % de temps par image au calme, +12 % en combat (une mesure de chaque).
- Éclairage : ciel, soleil, ombres portées et volumes. Il n'y a pas d'illumination globale de type « Lumen » dans un navigateur.
- Le chasseur du joueur garde son ancien modèle.

## Preuves
`tests/spee-exo-fauna.test.mjs` (volumes fermés, faces vers l'extérieur, genoux et os). Scène `faune`. Captures avant et après : `production/qa/evidence/realisme-spee-20261222/`.
