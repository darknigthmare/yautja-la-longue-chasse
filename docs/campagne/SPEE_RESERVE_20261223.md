# SPEE : les réserves de chasse, en monde ouvert

Story : `SPEE-RESERVE-V27`. Demande du 23 décembre 2026 : ne pas recopier les niveaux 2D, les repenser en
monde ouvert 3D.

## Ce qui change par rapport à la version 2D

| 2D | 3D |
|---|---|
| sept scènes fermées par réserve | un seul pays continu d'environ deux kilomètres, sur une vraie planète |
| on passe d'une scène à l'autre par un bord | pistes, gué, racines, corniches et ravines se suivent à pied |
| décor peint | relief creusé dans le terrain, vraie météo, vraie faune, vrai cycle du jour |

Quatre réserves tournent autour de l'étoile Vor’Keth : Vharuun (jungle), Avar’Kesh (forêt verticale),
Khar-Duun (canyons et mines), Iskhel (glace). On y descend depuis la grande salle, ou on y vole soi-même :
le système figure dans l'atlas. Rien ne ferme le pays : au-delà commence le reste de la planète.

## La chasse

Portes latérales de la grande salle, touche E : le conseil demande la terre, une à quatre proies, leurs
armes, l'avance, la loi et le point de dépose.

- Les proies sont quatre humains armés, avec leur caractère. Elles courent de lieu en lieu, choisissent
  le chemin qui les éloigne, cassent leur trace dans l'eau, se retournent, annoncent leur tir puis tirent.
- Leurs empreintes restent : fraîches, elles brillent en vision thermique. Le masque dit de qui et depuis quand.
- Voilé et lent, le chasseur n'est vu que de très près.
- Assommée, une proie se capture en maintenant E.
- Après huit minutes la balise s'éveille ; une proie met six secondes à partir.
- Loi du clan : frapper une proie sonnée ou désarmée est une faute. Loi de guerre : tuer est admis. Sans clan :
  ni jugement ni récompense.
- Retour au vaisseau, compte rendu, puis la grande salle telle qu'on l'a quittée.

Dolines, ronces, éclats de verre et vapeur blessent qui y reste. Aucun honneur : aucun crâne n'y est pris.
Registre séparé `yautja-spee-reserve-v1`.

## Fichiers

`data/exoReserve.json` (pays, en mètres), `exoReserve.ts` (relief), `exoReserveBodies.ts` et `ExoReserveView.ts`
(ouvrages), `data/exoPrey.json` et `reservePrey.ts` (règles à 40 Hz), `exoReserveSession.ts`, `reserveDrop.ts`
(descente et retour), `humanPrey.ts` et `ExoPreyView.ts` (corps), `ReserveHud.tsx`, `exoPreySounds.ts`.

## Références

Lieux, pistes, dangers, proies, doctrines, avances, durée et textes viennent de
`systems/reserveHuntWorldsV2.ts` et `reserveHuntCatalogueV1.ts`. Les vitesses 2D sont divisées par 10 et les
portées par 8. Les silhouettes des proies suivent leurs planches 2D ; deux partagent la même, comme en 2D.

Interprétation : distances et relief entre les lieux, sons, modèle exact des ouvrages, noms du système.

## Vérifications

- `tests/spee-exo-reserve.test.mjs`, huit tests : pays, isolement du système, fuite, tir annoncé, capture, fautes,
  descente et retour, registre, sons.
- Recette navigateur `reserve`, `reserveavar`, `reservekhar`, `reserveiskhel` : porte, conseil, descente, lieux, mise en
  joue, capture, compte rendu, retour, honneur inchangé. La recette place le chasseur près des lieux et des
  proies : une marche entière serait trop lente en rendu logiciel.

## Limites

- Aucune chasse complète jouée à la main ; équilibre calculé, sons non écoutés, aucune mesure sur carte graphique.
- Les racines hautes et passerelles sont pleines : on marche dessus, pas dessous.
- Recharger la page en pleine chasse l'abandonne ; on garde sa place au sol et son vaisseau.
- Les bêtes de réserve de la version 2D arrivent avec le lot des bêtes de campagne.
