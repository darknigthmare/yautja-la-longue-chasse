# Arbre d'amélioration des armes

Story : ARBRE-ARMES-1223.

Source : bible de campagne, « arbre d'améliorations par arme (puissance, discrétion, utilitaire) payé en honneur et en matériaux », pièces du plasmacaster « canon, lentille, cellule d'énergie », et quatre familles pour l'atelier : métal, chitine et acide figé, os et cuir, composants. Les coûts, les effets et le nom des autres pièces sont des propositions du projet.

## Règles

- Panneau « Arbre d'amélioration » dans l'armurerie, au-dessus des armes de chasse.
- Trois branches de deux pièces pour chaque arme de mêlée, à énergie ou à projectile. Pas d'arbre pour les boucliers, bras, drones, mines et entraves.
- Première pièce : forge niveau 1, 60 honneur, 2 matériaux. Seconde pièce : forge niveau 2, 140 honneur, 4 matériaux de deux familles.
- Une seule branche porte la seconde pièce. Monter celle d'une autre branche ramène la première à sa première pièce, sans remboursement. Le bouton l'annonce.
- Seul l'honneur au-dessus du seuil du rang tenu se dépense : la forge ne remet jamais un rang en cause.
- Les effets agissent sur le coup réellement porté : dégâts, délai, endurance, énergie, portée, bruit, souffle, nombre de proies touchées. Les munitions ne changent pas.

## Matériaux

| Famille | Vient de |
| --- | --- |
| Métal | composants des gardiens, automates et exosquelettes ; lots des deux clans forgerons |
| Chitine et acide figé | os, griffes, dents et peau des ruches ; scarabées cuirassés |
| Os et cuir | os, peau, cornes et tissus de la faune |
| Composants | synthétiques et drones |

Jamais de crâne, de tête, de colonne ni de main : ce sont des trophées. Un os humain ou celui d'un chasseur ne vaut rien à la forge.
La forge prend d'abord les prises les plus abîmées du dépôt, puis la réserve. Une prise montée et exposée, ou engagée sur l'établi, reste intacte.

## Sauvegarde

`inventory.weaponCraftV1` n'existe qu'après la première pièce : une ancienne sauvegarde reste identique. Un registre mal formé est refusé à l'import, jamais remplacé. Honneur, matériaux et pièce partent dans une seule écriture.

## Vérification

- `tests/weapon-craft-v1.test.mjs` : 8 tests.
- `scripts/qa-weapon-craft-20261223.mjs` : achat, remplacement, rechargement, largeur de 390 px. Images dans `production/qa/evidence/arbre-armes-20261223/`.

## Limites

- Équilibrage calculé, jamais joué. Aucune chasse complète avec une arme modifiée n'a été jouée dans un navigateur.
- L'apparence de l'arme ne change pas avec ses pièces.
- L'archipel (The Isles) lit encore le seul niveau de forge.
