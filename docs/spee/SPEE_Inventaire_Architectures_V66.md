# SPEE V6.6 — Inventaire architectural

## Sources et état
18 décembre 2026. Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; jeu d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Source native : app/game/data/islesArchipelagoV1.json, version 3. Plans propriétaire 2022–2023. Inventaire ciblé des zones lues, non exhaustif des bâtiments physiques. Excel et fichiers 3D non vérifiés.

## Registre de conversion prioritaire
| ID natif | Zone | Stamp | Orientation native si renseignée | Action candidate |
|---|---|---|---|---|
|1N.2|Mur|quarantine-wall|90°|Mur, accès, raccord bunker|
|1N.3|Incident|argos-camp|—|Camp modulaire|
|1N.4|Ashgrove|town|—|Ville abandonnée|
|1S.2|Route 9|motel|90°|Motel visitable|
|1S.4|Mine et Speedway|mine|—|Mine et circuit à distinguer|
|1S.5|Base cachée|military-base|—|Accès contrôlé|
|2.1|Forêt|sawmill|—|Scierie|
|2.2|Montagne et lac|fire-tower|—|Tour|
|2.5|Lycée|school|—|Bâtiment civil, aucune cible automatique|
|2.7|Harvest Flats|farm|—|Ferme|
|3.2|Sulfur Springs|geothermal|—|Centrale|
|3.4|Observatoire|observatory|216°|Observatoire|
|3.3|Vieux Port|harbor|180°|Quais|
|4.1|Downtown|city|—|Tours et socles|
|4.9|Lac et barrage|lake|-12°|Ouvrage hydraulique|
|4.11|Richou|suburb|—|Maisons|
|4.14|Big Ball|racetrack|-10°|Circuit|
|4.16|Aéroport|airport|100°|Terminal et hangars|
|4.17|Complexe sportif|stadium|—|Stade|
|5.1|Entrepôts|industrial|—|Halles|
|5.2|Port|port|135°|Quais et grues|
|5.3|Usine de viande|industrial|—|Usine|
|5.5|Aéroport fret|airfield|69°|Hangars|
|5.7|Conteneurs|port|60°|Logistique|
|5.8|Raffinerie|refinery|—|Modules industriels|
|5.9|Phare|lighthouse|—|Tour visitable|
|5.10|Hangar caché|industrial|—|Hangar|
|6.1|Bayview|mall|20°|Centre commercial|
|6.2|Zoo|zoo|—|Enclos et services|
|6.3|Attractions|fair|—|Manèges|
|6.4|Gull Pier|pier|90°|Boutiques|
|6.5|Parc aquatique|waterpark|—|Bassins|
|6.6|Parking|parking|30°|Rampes|
|6.7|Aéroport|airfield|15°|Terminal|
|7.3|Église et cimetière|church|—|Église|
|7.4|Phare|lighthouse|—|Tour|
|8.1|Manoir|manor|90°|Intérieur résidentiel|
|9.1|Autel Yautja|pyramid|—|Architecture originale du projet|
|9.2|Repaire|camp|—|Camp|
|9.4|Braconniers|camp|—|Camp distinct|
|9.5|Fouilles|dig|—|Site archéologique|
|9.7|Port-Tahren|village|—|Village|
|11.4|Ruines antiques|amphitheatre|—|Ruines|

Les stamps sont des catégories de zones, pas des preuves de modèles 3D. Conserver les coordonnées at, orientations, contours, routes et échelle du registre ; ne pas supposer que les angles natifs sont des azimuts géographiques. Une zone peut contenir plusieurs bâtiments. Vérifier les autres îles et îlots lors de G00.

## Bibliothèque architecturale
Humains : résidentiel, commercial, industriel, médical, agricole, transport, historique, militaire. Yautja : forge, citadelle, chenil, repaire, temple, port spatial ; références Badlands, AVP et AVPR par continuité. Ingénieurs : temples et architecture biomécanique, Prometheus/Covenant. Xénomorphes : ruches et modifications organiques d'ouvrages existants. Amengi, Arcturiens, Drukathi : recherche préalable ; aucune architecture canonique inventée. Séparer références filmiques, jeux, figurines, originaux et reconstructions.

## Contrat candidat
BuildingDefinition : id, sourceZoneId, continuity, provenance, footprint, heightMeters, floors, portals, utilityGraph, materialSet, representations, evidence. BuildingInstance : instanceId, definitionId, WorldKey, transform, doorStates, powerState, damageDelta. Les identifiants de zones ne remplacent pas les identifiants de bâtiments. Les réseaux souterrains V2 sont importés via adaptateur, sans écrasement. Géométrie extérieure et intérieure compatibles ; accès, escaliers, ascenseurs, collisions et navigation adaptés à la morphologie. Pour la Terre réelle, intérieurs privés non relevés : reconstruction fictive clairement indiquée.

## Priorités proposées
P0 Verdant : un bâtiment de Port-Tahren et un camp, accès physique et retour au vaisseau. P1 Calder : immeuble, parking, métro ; Steelwater : entrepôt. P2 autres zones, monde natal et DLC. P3 civilisations rares après validation documentaire.

## Critères ouverts
- ARCHINV-01 — Identité native conservée : ouvert.
- ARCHINV-02 — Coordonnées et orientation conservées : ouvert.
- ARCHINV-03 — Échelle vérifiée : ouvert.
- ARCHINV-04 — Extérieur et intérieur compatibles : ouvert.
- ARCHINV-05 — Accès physique et collisions : ouvert.
- ARCHINV-06 — Navigation multigabarit : ouvert.
- ARCHINV-07 — Réseaux souterrains raccordés : ouvert.
- ARCHINV-08 — Électricité et états persistants : ouvert.
- ARCHINV-09 — Variantes de matériaux sans doublons : ouvert.
- ARCHINV-10 — Références multivues documentées : ouvert.
- ARCHINV-11 — Continuités séparées : ouvert.
- ARCHINV-12 — Droits vérifiés : ouvert.
- ARCHINV-13 — Réutilisation avant génération : ouvert.
- ARCHINV-14 — Captures ingame reproductibles : ouvert.
- ARCHINV-15 — Excel et Bible rapprochés : ouvert.
