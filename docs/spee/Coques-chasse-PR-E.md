# Coques de chasse, PR E : la coque choisie devient l'appareil de SPEE

| Sujet | Comportement |
|---|---|
| Choix | Coque lue, sans écriture, dans le fichier de chasseur actif au départ du hangar. Coque absente ou hors du groupe : skiff classique. |
| Expédition en cours | Elle garde sa coque. Le nouveau choix vaut pour la prochaine expédition préparée au hangar. |
| Sauvegarde | État SPEE v2. `skiff-01` devient `classic-predator-spaceship`. Lecture d'une v1 sans réécriture immédiate, version future protégée. |
| Rendu | Panaches, lampes et souffle partent des tuyères réelles ; appuis au sol, amarrage et seuil du hangar suivent la coque. |
| Cockpit | Siège, œil, cadre, palette et écrans propres à chaque coque (`cabinFrame.ts`). |
| Physique | Identique pour les quatre coques. Les écarts de vol relèvent de la PR F. |

## Écran vertical

Les accoudoirs ne sont jamais plus resserrés que sur le poste commun, et les
leviers du Scarabée passent derrière le tableau : altitude, vitesse et cap
restent lisibles en 390 × 844.

## Contrôles

`tests/spee-hull-selection.test.mjs` couvre migration, repli, version future,
tuyères, œil dans l'enveloppe, appuis et passage du seuil pour les quatre coques.
`scripts/qa-spee-hull-selection.mjs` rend hangar et cockpits sans réseau
(`--html` écrit la planche).

Planche : `production/qa/evidence/spee-coques-e-20261222/coques-et-cockpits.jpg`.

Non vérifié : une expédition complète jouée au clavier dans le jeu assemblé.
