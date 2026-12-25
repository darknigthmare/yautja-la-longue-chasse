# SPEE : blessures et soins

Story : SPEE-SOINS-V30. Demande du 23 décembre : trousse de soin et medicomp. Les règles viennent de `docs/spee/SPEE_Protheses_Blessures_V97.md`.

## Blessures

Un coup d'au moins 14 ouvre une entaille, d'au moins 27 une plaie. Deux entailles au même endroit font une plaie. Une chute touche une jambe.

| Endroit | Effet, entaille puis plaie |
|---|---|
| Jambe | Pas à 94 %, puis 82 % |
| Bras | Dégâts des coups à 94 %, puis 85 % |
| Flanc | Souffle à 90 %, puis 75 % |

Le sang vert luit sur la peau et coule. Une entaille se ferme seule en 7 minutes, une plaie jamais. Une plaie soignée laisse une cicatrice, sans effet sur le jeu.
Le repos au camp, le ravitaillement et le secours ferment tout.

## Soin

`H` : le chasseur met un genou à terre pendant 5,3 s, vu de face même en vue interne. Un pas ou un coup reçu l'interrompt.

1. À 47 % du geste, la trousse est dépensée et la vie remonte.
2. À 70 %, la plaie est fermée : il crie, entendu à 34 m. Se relever avant la fin ne coûte plus rien.

Une trousse rend 60 points de vie (44 avant, pour un geste de 1,7 s). Une plaie ouverte permet le soin même à pleine vie. L'Éclat de soin reste le soin rapide.

| Trousse | Chasseurs | Gestes |
|---|---|---|
| Boîtier anguleux | 1987 et les autres | Liquide vert, seringue à gâchette, pince |
| Boîtier ovale et brûleur | 1990 | Solvant bleu, gel, grande aiguille |
| Petit boîtier | nettoyeur de 2007 | Agrafes |
| Pistolet à la ceinture | plaines de 2022 | Cautérisation |
| Feuilles rouges | exilé de 2025 | Mâchées, puis collées |

## Fichiers

Règles : `exoBody.ts`, `data/exoBody.json`, `exoHunt.ts`, `data/exoHuntTuning.json`. Outils et gestes : `yautjaMedicompModels.ts`, `yautjaMedicomp.ts`.
Sang et cicatrices : `yautjaBody.ts`. Registre local `spee.exo.body`, strict : illisible, il n'est ni appliqué ni remplacé.

## Sources

- https://www.avpcentral.com/predator-healing-medicomp-and-other-abilities : boîtiers, ordre des gestes, cri, brûleur, agrafeuse, pistolet, feuilles.
- `docs/campagne/culture-yautja/CORPS_SOINS_ET_COMPAGNONS.md`.

## Interprétation

Les durées, valeurs, distances et seuils ; la forme arrière des outils, peu visible à l'image ; le boîtier de 1987 donné aux chasseurs sans soin montré à l'écran ;
la place exacte des plaies. Les prothèses restent d'apparence seulement.

## Vérification

`tests/spee-exo-body.test.mjs` ; recette `node scripts/qa-spee-exo-hunt.mjs soins` ; captures dans `production/qa/evidence/spee-soins-20261223/`.
Le chasseur exilé mâche sa feuille masque en place : à reprendre avec le masque retiré. Sons synthétisés, non écoutés. Aucune mesure sur carte graphique réelle.
