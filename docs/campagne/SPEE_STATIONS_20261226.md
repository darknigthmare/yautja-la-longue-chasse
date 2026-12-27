# SPEE : stations orbitales refaites (26 décembre 2026)

Story : SPEE-STATIONS-V1. Demande : modèles « de qualité AAA », plus d'aspect jouet.

## Contenu

- **Arêtes et métal** : tous les blocs de l'outil commun `Panels` (stations, cockpits, hangar, transporteur, engins) ont des arêtes chanfreinées. Le métal reçoit relief, usure et reflet du ciel (`matter.ts`), sauf là où une coque a déjà sa propre patine.
- **Dehors** (`stationPort.ts`) : axe et anneau habités bordés plaque par plaque, hublots, six bras en treillis chargés de conteneurs, panneaux solaires, réservoirs, paraboles, gueule d'arrimage fermée par une porte. L'anneau tourne comme avant.
- **Dedans** (`stationHall.ts`) : voûte à nervures, caillebotis au-dessus des conduites, comptoirs galbés, écrans, étagères de fret, niches techniques, treuils, rails, sas à volant. Une lumière de plafond projette des ombres, coupée en qualité « eco ».
- Aucun changement de règle : positions, collisions, services, chariot et sauvegardes sont ceux d'avant.

## Interprétations

Station de commerce originale : la franchise n'en montre pas de ce type. Formes, couleurs et écrans sont inventés ; aucun écran ne porte de texte lisible.

## Contrôles

- `tests/spee-station-interior.test.mjs` : faces tournées vers l'extérieur, gabarit du port, passages libres dans les treize stations.
- `scripts/qa-spee-station.mjs` : vol, arrimage, visite à pied des quatre postes, retour à bord, dans le jeu autonome.
- `tests/spee-flagship-ships.test.mjs` : empreintes du skiff reprises ; avec des arêtes vives, les anciennes empreintes reviennent à l'identique.
- Captures : `production/qa/evidence/spee-stations-20261226/`.

## Limites

- Intérieur : environ 200 000 triangles, 390 000 avec les ombres (8 000 à 12 000 avant). Extérieur : 164 000 (15 000 avant). Non mesuré sur une vraie carte graphique.
- Hangar, transporteur et salles du clan ne reçoivent que les arêtes et le grain : leur refonte existe déjà sur une autre branche.
