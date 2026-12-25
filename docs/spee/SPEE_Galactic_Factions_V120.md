# SPEE — Gouvernements et factions galactiques V1
24 organisations originales candidates dont six reprises de Civilisations V2 et 18 nouvelles. Aucun crossover, aucun canon revendiqué. Noms et affiliations à vérifier Base. Territoires décrits comme types, pas coordonnées ni systèmes attribués. Adhésion multi-espèces volontaire ou selon juridiction; aucune espèce intrinsèquement criminelle.

| ID | Organisation | Institution | Territoire type | Flotte proposée | Relations Yautja | Mission |
|---|---|---|---|---|---|---|
| GAL-FAC-001 | Concordat des Ports | juridiction interstellaire | ports et corridors sous traité | patrouilleurs, secours | accords de remise et transit | contestation des permis |
| GAL-FAC-002 | Ligue des Courtiers | guilde de primes | bureaux indépendants | navettes et transports | contrats vérifiés | prime concurrente |
| GAL-FAC-003 | Union des Transitaires | coopérative logistique | routes commerciales | cargos et remorqueurs | escortes et fret | rupture de ravitaillement |
| GAL-FAC-004 | Cercle des Ateliers | fédération artisanale | districts industriels | ateliers mobiles | forge et réparation | litige de provenance |
| GAL-FAC-005 | Réseau des Ombres | organisation clandestine fictive | contacts dispersés, aucun territoire présumé | navettes civiles | contrats contestés | enquête sur commanditaire |
| GAL-FAC-006 | Vigie Civique | sécurité municipale | quartiers sous mandat | patrouilleurs | contrôle local | remise judiciaire |
| GAL-FAC-007 | Assemblée des Mondes Reliés | fédération volontaire | systèmes adhérents | escorte et diplomatie | traités de chasse | vote sur accès aux réserves |
| GAL-FAC-008 | Directoire de l'Arc Minéral | coalition industrielle | concessions minières | cargos lourds et frégates | commerce de matériaux | conflit de concession |
| GAL-FAC-009 | Communauté des Marées | alliance environnementale | ports océaniques | submersibles et secours | guides et zones protégées | secours abyssal |
| GAL-FAC-010 | Pacte des Hautes Routes | alliance de navigation | corridors atmosphériques | navettes et baliseurs | transit et cartographie | route interrompue |
| GAL-FAC-011 | Collectif des Châssis Libres | association de citoyens synthétiques | habitats volontaires | ateliers mobiles | maintenance et droits | litige d'identité |
| GAL-FAC-012 | Assemblée des Flottes Errantes | coalition nomade | territoires mobiles | vaisseaux-habitats | escales et escorte | migration de flotte |
| GAL-FAC-013 | Institut des Horizons | réseau scientifique | stations de recherche | laboratoires mobiles | expéditions | signal inconnu |
| GAL-FAC-014 | Maison des Archives Ouvertes | institution culturelle | bibliothèques et relais | vaisseaux d'archives | codex et mémoire | archive contestée |
| GAL-FAC-015 | Coalition des Frontières | pacte défensif | systèmes frontaliers adhérents | frégates et secours | protection de convois | évacuation |
| GAL-FAC-016 | Consortium Veyr | corporation commerciale | concessions contractuelles | cargos et stations | commerce conditionnel | litige de contrat |
| GAL-FAC-017 | Couronne de Sarn | monarchie constitutionnelle originale | monde-capitale et dépendances à définir | escorte royale | diplomatie | succession contestée |
| GAL-FAC-018 | Communes du Libre Passage | coalition municipale | ports autonomes | navettes civiles | transit négocié | péage contesté |
| GAL-FAC-019 | Compagnie du Sillage | mercenaires fictifs | bases sous contrat | corvettes | rivalité de primes | contrat concurrent |
| GAL-FAC-020 | Les Sans-Balise | réseau de fugitifs fictif | refuges non souverains | transports dispersés | contrats et recours | accusation erronée |
| GAL-FAC-021 | Alliance des Refuges | organisation de secours | stations et abris | vaisseaux médicaux | missions de sauvetage | crise climatique |
| GAL-FAC-022 | Ordre des Cartographes | guilde d'exploration | relais et observatoires | éclaireurs | cartographie de réserves | découverte disputée |
| GAL-FAC-023 | Tribunal des Routes | arbitrage indépendant | juridictions signataires | navettes diplomatiques | recours et preuve | prime contestée |
| GAL-FAC-024 | Syndicat du Voile | organisation criminelle fictive | influence locale non souveraine | flotte non définie | contrats à risque | enquête et choix de refus |

## Contrat simulation
FactionId, GovernmentId, JurisdictionId, TerritoryClaimId, TreatyId, RouteId, FleetId, ResidentId distincts. Territoire = revendication versionnée sur WorldId/cellule/route, autorité effective distincte de revendication. Relations directionnelles par organisation, confiance, accès, commerce, défense, juridiction, échéance; pas un score unique faisant foi. Traités signés et révocables, historique append-only, événements déterministes et reçus uniques. Réputation joueur séparée honneur et diplomatie. Contrats concurrents résolus par RunId et cible individuelle. Simulation hors écran par tick agrégé borné, promotion locale sans duplication. Routes pondérées par capacité, distance, risque fictif, restrictions; flux conservés et stocks non négatifs. Guerre abstraite par objectifs, cessez-le-feu, évacuation civile; pas de conquête automatique par espèce. Prototype Khar'Vess : Concordat, Ligue, Vigie, Union, Réseau des Ombres; trois juridictions et deux routes fictives, une prime contestée et une crise de fret. Tests proposés : chevauchement de revendication, traité expiré, embargo, route fermée, stock, rival, reçu, reprise, neutralité civile, performance. Rattacher FACTION-001–004, CITY-005/008/011, ECONOMY-001/002, FLEET-003, EVENT-001. Aucun test, runtime, merge ou deploy. 202 tickets indexés et 12 CITY candidats inchangés.
