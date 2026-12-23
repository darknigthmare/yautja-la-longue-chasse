# SPEE : le siège de la guerre de clan, en 3D

Story : `SPEE-SIEGE-V26`. Code : `app/game/spee/warSiege.ts` (partie), `WarSiegeView.ts` (vue),
`WarField.ts` (lieu), `warArms.ts` (armes), `SiegeHud.tsx` (interface), `data/warSiege.json` (mètres
et réglages), `../data/yautjaWarband.json` (sept corps).

## Ce qui est jouable

Au fond de la grande salle du vaisseau de clan, la porte du milieu propose « Rejoindre le parti de
guerre ». Le conseil parle d'abord ; l'horloge part quand le joueur lance l'assaut. Il se bat à pied,
en vue arrière, et commande quatre escouades. Au retour, le vaisseau est là où il était.

| Touche | Ordre | Touche | Ordre |
|---|---|---|---|
| F | lames | E | avancer ou tenir |
| R | plasma | V | envoyer sur le secteur où l'on se trouve |
| Espace | garde | C | voiler l'escouade |
| G | camouflage | T | balayage thermique |
| 1 à 4 | choisir l'escouade | B / H | barrage / engager la réserve |
| Échap | pause | X deux fois | retraite |

Manette et boutons tactiles couvrent les mêmes ordres.

## Même arbitre que la version 2D

`systems/clanWarSiegeV1.ts` et `data/clanWarSiegeV1.json` ne changent pas : durée de 330 s, trois
secteurs, barrières, tireurs, contre-vagues, brasier, code d'honneur. La partie 3D le fait avancer pas
à pas et lui transmet les ordres. Une unité 2D vaut deux mètres.

Ajouts propres à la 3D :

- le chasseur frappe et tire lui-même ; il use une barrière, seule une escouade l'ouvre ;
- plasma refusé sans balayage récent, ou tant que des désarmés sont dans le secteur ;
- les désarmés ne sont jamais une cible ;
- tombé, il est porté au camp et revient dix secondes plus tard.

Registre séparé `yautja-spee-war-v1`. Ni honneur, ni trophée, ni région de la conquête 2D ne changent.

## Références

Aucun siège de clan n'existe dans les films : le modèle est le contenu 2D du projet.

| Élément 3D | Source du projet |
|---|---|
| Lanciers, boucliers, lance double, jeunes | `public/game/clan-war/v235/units/` w3-u07, u10, u11, u13 |
| Lames rivales, gardes du brasier | w3-u09, w3-u08 |
| Secteurs, noms, textes, couleurs | `ClanWarSiegeV1.tsx` et ses données |

Repris des portraits : visage nu, peau fauve tachetée, tresses baguées, lames de cuirasse en chevron
bordées de bronze, baudriers croisés, anneau et plaque de ceinture, jupe de cuir en feuilles,
genouillères, bandes de cheville, écu à six pans, fusil à quatre canons, disque, griffes jumelles.

Interprétation : relief du site, dessin des portes, de l'enceinte et du donjon, brasier, corps des
désarmés (aucun portrait 2D), combat personnel, sons.

## Vérifications

- 7 tests de la partie ; un capitaine automatique gagne 10 sièges sur 12 sans le chasseur, 12 sur 12 avec.
- Recette navigateur `siege` et `siegetactile` : porte, conseil, ordres, balayage, camouflage, retraite,
  registre, retour, honneur inchangé.
- Mur, brèche, donjon et brasier sont photographiés sur un banc de rendu, pas pendant une partie jouée.

## Limites

- Aucun siège complet joué à la main : équilibre calculé, sons non écoutés.
- Aucune mesure sur carte graphique réelle ; premier affichage d'environ 4,5 s en rendu logiciel,
  jusqu'à 3,2 millions de triangles au pied du mur.
- Les autres théâtres et la carte de conquête 2D ne sont pas encore en 3D.
