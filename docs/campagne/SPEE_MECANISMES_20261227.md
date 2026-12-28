# SPEE · Mécanismes yautja

Demande : animer à l'identique la sortie des lames, le retrait du masque, les lances et les shurikens.

## Sources

- Lames : [variantes des lames de poignet, AvP Central](https://www.avpcentral.com/predator-wristblade-variants). Paire de 1987 sur le seul bras droit, pointes toujours visibles, écart qui grandit à la sortie. Lames de 2004 qui sortent en plusieurs fois. Lames de 2018 qui rentrent entièrement. Grande lame de bras qui ne rentre jamais complètement.
- Masque : scène finale du film de 1987 — deux tuyaux débranchés l'un après l'autre avec un jet de gaz, puis la plaque.
- Pages de avp.fandom : refusées au téléchargement, aucune donnée n'en vient.

## Ce qui bouge

| Mécanisme | Mouvement |
|---|---|
| Lames de poignet | Étages rigides qui coulissent dans le brassard, le long de leur propre courbe. Le reste caché n'est pas dessiné. |
| Lances et hampes | Fermées au repos, les deux bouts sortent étage par étage. |
| Étoile à six lames, étoile à deux croissants | Chaque lame tourne sur sa charnière. |
| Grande hache | Le fer se rabat le long du manche. |
| Fusil à lunette | Canons qui avancent sur la tige centrale. |
| Lame de quille du bracelet | Glisse hors du gantelet. |
| Masque | Premier tuyau, second tuyau, joint, plaque portée à la ceinture. Trois secondes, mêmes gestes à l'envers pour le remettre. |

Plus rien n'est étiré ni grossi. Les autres Yautja (bannis, justicier, compagnons, guerriers de guerre) sortent leurs lames pour combattre et les rentrent ensuite. Quatre sons accompagnent le bras : sortie, rentrée, réveil et repos du canon.

`yautjaMechanics.ts` découpe un modèle fini (`telescopic`, `hinged`, `extend`). `yautjaHoses.ts` tient les tuyaux et le gaz.

## Interprétation

Nombre d'étages des lances, sens de repli des étoiles et de la hache, durées, sons, place exacte des tuyaux à la tempe gauche. Les sons n'ont pas été écoutés.

## Contrôles

- `tests/spee-yautja-mechanics.test.mjs`.
- `node scripts/qa-spee-mechanics.mjs <nom> <genre/id,…>` : une ligne par arme, une colonne par instant.
- Captures : `production/qa/evidence/spee-mecanismes-20261227/`.
