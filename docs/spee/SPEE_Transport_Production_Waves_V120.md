# SPEE V14 — Transports extraterrestres
36 concepts originaux, 6 familles. Ne pas remplacer speeders et véhicules officiels existants. Affectations urbaines provisoires.

## Personnel
Speeder léger, Moto antigravité, Speeder biplace, Tricycle de livraison, Quad de réserve, Navette personnelle.

## Collectif
Taxi volant, Bus antigravité, Train suspendu, Métro souterrain, Ascenseur public, Navette interquartiers.

## Industriel
Cargo urbain, Chariot de fret, Transporteur minier, Grue mobile, Remorqueur orbital, Atelier mobile.

## Aquatique
Scooter subaquatique, Navette amphibie, Ferry côtier, Sous-marin scientifique, Cargo immergé, Capsule de secours.

## Services
Ambulance volante, Patrouilleur urbain, Véhicule de maintenance, Navette de sauvetage, Transport de montures, Véhicule de cartographie.

## Yautja original
Speeder de chasse, Moto de reconnaissance, Transport de trophées, Navette de chenil, Explorateur amphibie, Plateforme de récupération.

## Pilotes
001 speeder léger, 007 taxi volant, 009 train suspendu, 013 cargo urbain, 020 navette amphibie, 029 transport de montures. 30 extensions après validation.
## Technique
VehicleInstanceId, RouteId, StopId, SeatId, CargoSlotId, ReservationId. Trafic par graphe de voies 3D, réservation de segments, séparation verticale, navmesh piéton aux arrêts, embarquement/débarquement atomique, simulation agrégée hors écran, promotion/démotion sans duplication, LOD/HLOD, instancing, streaming anticipé, audio spatial, collisions et repli. Propulsion fictive; pas de promesse de physique réelle antigravité. Tests proposés : trajet, interruption, sauvegarde à bord, siège occupé, cargo, collision, transition amphibie, éviction et budgets CPU/GPU. Dépendances proposées hors index 202. Aucun test/runtime/merge/deploy.
