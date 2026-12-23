# SPEE — Missions situées : épave, capsule vide, blessé

Référence de cadrage : `docs/spee/SPEE_Missions_V18.md` et `docs/spee/SPEE_Evenements_V79.md`.

## Ce que la franchise montre, et où le jeu le reprend

| Référence | Dans le jeu |
|---|---|
| Un chasseur reçoit l'appel d'un vaisseau écrasé, retrouve le mort, s'incline et pose la main sur son masque | Geste « S'incliner et lire son masque » : un genou à terre, la main sur le masque |
| Il regarde l'enregistrement du masque pour comprendre | Mémoire en trois temps, rejouée sur place par une image rouge du même chasseur |
| Il arme l'autodestruction et part avant l'explosion | Bracelet du mort posé au cœur de l'épave, 40 secondes, 95 mètres |
| Rien ne doit rester entre d'autres mains | L'épave, le corps et le sang disparaissent ; il reste un sol brûlé et sa fumée |
| Sang vert lumineux, suivi à l'œil | Traces au sol et dans l'herbe, plus vives la nuit, sans flèche |
| Répondre à l'appel d'un des siens fait partie du code | Trois signaux proposés à bord, un seul à la fois, refus sans conséquence |
| Un blessé peut accepter les soins et repartir debout | Il garde son arme, marche seul jusqu'à la rampe et attend si la navette repart |

Choix de jeu, non tirés d'une source : les noms des missions, les phrases des enregistrements et du blessé, les ressources rendues.

## Déroulé

- **Rien ne doit rester** : rejoindre l'épave, lire le masque, armer la charge, s'éloigner, rendre compte.
- **Celui qui ne répond plus** : partir de la capsule vide, suivre quatre traces de sang, lire le masque, abattre l'espèce nommée, rendre compte.
- **Il tient encore** : soigner avec deux résines, poser la navette à moins de 60 mètres, l'attendre à bord, rendre compte.

Les signaux se prennent dans le carnet, page « Appels ». Le signal se fixe au premier passage sous 1 400 mètres d'altitude sur le bon monde, entre 1,5 et 2,5 kilomètres, sur un sol vérifié : vingt essais au plus, hors de l'eau, des cités, des vestiges et des galeries. Sinon le masque demande de changer de région.

## Règles tenues

- Aucune récompense en honneur : l'honneur ne vient que des trophées. Le bord rend des ressources, une seule fois.
- Le registre `spee.exo.missions` est strict et versionné. Un registre inconnu est gardé tel quel, sans rien y ajouter.
- L'étape atteinte est enregistrée. Un geste en cours (lecture, compte à rebours, marche du blessé) reprend au début après un rechargement.
- L'explosion blesse celui qui reste trop près.
- Pas de geste quand une bête traque le chasseur.

## Fichiers

`exoMissions.ts` (règles), `exoMissionSession.ts` (étapes et gestes), `ExoMissionView.ts` (décor), `MissionHud.tsx` (carnet et affichage), `data/exoMissions.json` (réglages et textes).

## Vérifications

- `tests/spee-exo-missions.test.mjs` : lieux, étapes, gestes, paiement unique, sauvegarde.
- `scripts/qa-spee-exo-hunt.mjs effacer sauver tableau signaux` : parcours dans le navigateur, bureau et téléphone.
- Captures : `production/qa/evidence/spee-missions-20261223/`.

## Limites

- L'équilibre n'a pas été joué par une personne. Les sons sont ceux du masque et de l'autodestruction, déjà présents ; ils n'ont pas été écoutés.
- Le blessé marche droit vers la navette et traverse les arbres. Les bêtes ne l'attaquent pas.
- Les murs de l'épave sont approchés par des cercles : une aile peut passer au travers du chasseur.
- Pas d'intérieur visitable. Cadence non mesurée sur une vraie carte graphique.
