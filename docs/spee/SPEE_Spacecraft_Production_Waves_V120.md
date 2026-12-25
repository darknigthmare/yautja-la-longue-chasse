# SPEE V15 — Vaisseaux et stations
30 vaisseaux et 6 stations originaux, 36 prompts candidats hors index 202. Noms provisoires, aucun canon ni doublon Base vérifié.

## Chasse et exploration
Intercepteur Veyl, Éclaireur Nacre, Chasseur de primes Sillage, Navette cartographique Horizon, Explorateur abyssal Marée, Courrier Balise.

## Combat spatial fictif
Corvette Sarn, Frégate Frontière, Croiseur Concorde, Escorteur Vigie, Porte-navettes Bastion, Vaisseau de commandement Orbe.

## Commerce et industrie
Cargo Veyr, Transporteur Arc Minéral, Raffinerie mobile Creuset, Remorqueur orbital Ancre, Atelier naval Châssis, Transport frigorifique Givre.

## Habitats et services
Vaisseau-habitat Errant, Hôpital orbital Refuge, Bibliothèque mobile Mémoire, Ambassade itinérante Accord, Paquebot Aurore, Vaisseau agricole Canopée.

## Yautja originaux
Éclaireur de clan Griffe, Navette de réserve Trace, Transport de trophées Reliquaire, Vaisseau de chenil Meute, Vaisseau de chasse longue Veilleur, Vaisseau-mère de clan Héritage.

## Stations orbitales
Station commerciale Veyr-Ash, Chantier naval Forge Orbitale, Station scientifique Lentille, Station de secours Phare, Station diplomatique Cercle, Station de transit Carrefour.

## Pilotes
002 Éclaireur Nacre, 009 Croiseur Concorde, 013 Cargo Veyr, 019 Vaisseau-habitat Errant, 025 Éclaireur de clan Griffe, 032 Chantier naval Forge Orbitale. 30 extensions après validation.
## Architecture et recette
HullTypeId distinct de HullInstanceId; StationId, DeckId, CompartmentId, PortalId, DockId, CrewId, CargoSlotId, ReservationId. Graphe de ponts et sas, navigation multi-gabarit, transition cockpit/intérieur/EVA/amarrage, repère local et origine flottante, streaming par compartiment, HLOD coque, occlusion conservatrice, audio par portail, pression et dépressurisation abstraites, énergie et dommages persistants, reçus de fret atomiques. Tests proposés : amarrage occupé, sauvegarde à bord, reprise de transit, changement de pont, éviction, accès multi-gabarit, cargo unique, réparation et budgets CPU/GPU. Dépendances à vérifier. Aucun test/runtime/merge/deploy.
