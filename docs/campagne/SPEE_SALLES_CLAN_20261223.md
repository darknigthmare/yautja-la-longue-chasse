# SPEE : les salles du vaisseau de clan

Story : `SPEE-SALLES-V25`. Code : `app/game/spee/ClanRooms.ts` (formes), `clanDeck.ts` et
`data/clanDeck.json` (plan), `clanRelief.ts` (mur sculpté), `clanLight.ts` (lumière et brume).

## Ce qui est jouable

La porte arrière du hangar s'ouvre à l'approche et se referme derrière. À pied :

- **Salle des trophées** : ronde, 25 m, six piliers, coupole de braise, alcôve des grandes prises.
- **Passerelle**, à bâbord : baie ovale, table de navigation. À la table, « Choisir une
  destination » ouvre la carte existante.
- **Grande salle**, à la poupe : 74 m, trois portes de lumière, huit chasseurs du clan,
  éclaireur au repos dans l'anneau du plafond.

Les trophées de l'alcôve appartiennent au clan : ils ne donnent ni honneur ni butin, et le mur
personnel du hangar ne change pas.

## Références regardées

Images fixes publiées sur https://www.avpgalaxy.net/predator/spacecrafts/ , non copiées dans le
dépôt. Aucune vidéo n'a pu être visionnée et aucune cote officielle n'a été trouvée.

| Salle | Film | Repris de l'image |
|---|---|---|
| Trophées | Predator 2 (1990) | mur sculpté répété entre des poteaux sombres, gros piliers, collier à capuches et lamelles, coupole rouge à douze rayons et pétales pâles, encadrement en vertèbres, brume orange au sol, alcôve lilas |
| Passerelle | AVP (2004) | arches gris acier plissées, baie ovale dentée, carène étagée au plafond, deux lignes de lumière blanche qui se resserrent, accents rouges, grilles, table en dôme, triangle et glyphes rouges |
| Grande salle | AVP (2004) | sol bleu mouillé, trois portes hexagonales très claires avec silhouettes, rangées de lampes, anneau denté, os géants |

## Interprétation

- Trois lieux de deux films réunis dans un seul vaisseau, reliés par des coursives inventées.
- Dimensions estimées d'après la taille des chasseurs à l'image.
- Contenu exact de l'alcôve partiel : crâne humain sur sa colonne, cage thoracique, crâne
  allongé à double mâchoire, grande mâchoire, têtes à cornes.
- Hologramme du temple recomposé ; face arrière de la passerelle et haut de l'anneau inventés.
- Les chasseurs des portes sont ceux du jeu et restent immobiles.

## Vérifications

- `tests/spee-clan-rooms.test.mjs` : accès à pied à chaque salle, aucune sortie de la coque,
  obstacles, porte, noms, aucune lumière ajoutée à la scène, géométrie saine.
- Navigateur : `node scripts/qa-spee-exo-hunt.mjs salles passerelle`. Captures dans
  `production/qa/evidence/spee-salles-20261223/`.

## Limites

- Pas de mesure sur une vraie carte graphique. Les salles se construisent à l'arrivée au hangar
  (0,5 s ici, rendu logiciel).
- Pas de son propre à chaque salle ; pas de dialogue avec le clan.
- Encore absents : armurerie, archives, forge, baie médicale, cercle d'entraînement, sas,
  capsule jouable, vaisseau de 2018, cockpits distincts.
