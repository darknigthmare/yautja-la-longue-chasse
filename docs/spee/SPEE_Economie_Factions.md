# SPEE V0.12 — Économie, trafic et factions

Statut : conception, non implémentée. Audit du 17 décembre 2026 : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Derniers commits retournés inchangés. Catalogue consulté : https://github.com/darknigthmare/Yautja_Base/blob/main/catalog/faction.md (26 notices, pas 26 factions jouables).

## Boucle économique
Le chasseur obtient des contrats, prépare son matériel, voyage, chasse, rapporte des preuves, reçoit une récompense et entretient son équipement. Séparer monnaie, honneur, réputation, droits d'accès et trophées. Ne pas permettre d'acheter directement un rang rituel. Les marchands du clan proposent des services selon leurs spécialités : forge, soins, réparation, carburant, chenil, transport, cartographie. Les prix et devises restent des paramètres du jeu, pas des faits canoniques. Les trophées uniques ne sont jamais dupliqués par une transaction.

## Simulation des marchés
Chaque station possède stocks, capacité, consommation, production, réserves et commandes. Une livraison déplace réellement un lot entre deux inventaires ; production et consommation sont des opérations explicites. Prix indicatif = prix de base × facteur de rareté borné × facteur de réputation borné. Prévoir des plafonds et planchers configurables, des délais de renouvellement, une offre minimale de services essentiels et un journal de transactions. Les échanges ne doivent pas devenir une obligation punitive. Les marchandises sont fictives : matériaux de forge, pièces, cellules énergétiques, provisions, soins, données et artefacts autorisés.

## Trafic et stations
Graphe de routes entre corps du registre galactique ; arêtes avec durée, capacité, restrictions et état. Les convois hors écran sont des enregistrements (origine, destination, cargaison, heure de départ et arrivée, état). À proximité, instancier le vaisseau et son équipage à partir de cet état ; à la sortie, réconcilier les changements. Pas de doublon lors des changements de caméra. Les stations offrent amarrage, contrôle d'accès, réparations, marché, contrats et hébergement selon leur profil. Les ports saturés proposent une file ou une autre destination. Le joueur peut utiliser navigation rapide ou pilotage 3D.

## Factions et continuités
Réutiliser les IDs de Yautja Base : yautja-film-lost-tribe, yautja-film-dek-clan, yautja-game-2010-young-blood-pack, yautja-game-evolution-jungle-clan, yautja-game-evolution-super-predators, yautja-game-phg-faction-stargazer, yautja-game-phg-faction-fireteam, yautja-game-concrete-borgia-industries, yautja-print-chigusa, yautja-print-hunters-tww, yautja-print-killers, yautja-print-rage, yautja-print-reapers, yautja-film-weyland-yutani-badlands. Ne pas fusionner les variantes par nom. Les fiches partielles ne certifient pas hiérarchies, économies ou technologies. Filtrer par continuité, époque, provenance et règles du mode. Les clans originaux restent explicitement originaux. Les Xénomorphes ne sont pas un marché conventionnel : leur simulation repose sur la ruche et les ressources biologiques. Les Ingénieurs restent rares selon le scénario.

## Diplomatie et guerre des clans
Relations directionnelles par faction : confiance, hostilité, droits d'amarrage, échanges, pactes. Honneur individuel distinct de la diplomatie collective. Les événements peuvent produire pénurie, demande de secours, changement de contrôle ou contrat. Le moteur stratégique existant conserve ses archives isolées ; aucune récompense de campagne n'est transférée sans règle explicite et testée. Les Enforcers et Bad Blood utilisent des règles propres à leur continuité et aux systèmes existants. Éviter les représailles infinies : délais, résolution et plafonds.

## Contrats de données proposés
FactionProfile : factionId, continuityId, provenance, sourceRefs, allowedServices, relationRules. MarketState : stationId, stockByItemId, revision, lastTick. TrafficTrip : tripId, shipId, crewIds, routeId, cargoLedgerId, departTick, arriveTick, state. Transaction : transactionId, actorId, debit, credit, itemDeltas, expectedRevision. Les IDs sont stables ; une transaction rejouée est idempotente. Aucun secret ni clé GitHub dans le client.

## Simulation et performances
Pas de calcul par vaisseau à chaque image hors écran. File d'événements à échéance, agrégation par route, pas de simulation fixe configurable, rattrapage borné après absence. Priorité aux agents proches, aux missions actives et aux personnages nommés. Cache des marchés invalidé par révision. Sauvegarder le journal et les instantanés ; reprise après interruption sans double livraison. En cas de manque de ressources, réduire le détail visuel, pas la cohérence comptable.

## Lots et critères d'acceptation
| ID | Lot | Critère |
|---|---|---|
| ECO-01 | Audit des registres | IDs existants et sources recensés |
| ECO-02 | Continuités | aucune faction hors époque sans option explicite |
| ECO-03 | Marchés | stocks non négatifs et prix bornés |
| ECO-04 | Transactions | rejeu sans double débit ni duplication |
| ECO-05 | Routes | destinations valides et trajets persistants |
| ECO-06 | Trafic 3D | même vaisseau avant/après instanciation |
| ECO-07 | Stations | amarrage, services et départ testés |
| ECO-08 | Diplomatie | relations et accès cohérents après sauvegarde |
| ECO-09 | Contrats | récompense unique et annulation propre |
| ECO-10 | Guerre des clans | archives isolées préservées |
| ECO-11 | Simulation distante | résultats reproductibles à graine et événements identiques |
| ECO-12 | QA | captures 16:9 réelles, traces et mesures de performance |

## Prompt complémentaire pour Astra
Actualise les deux dépôts, épingle les commits de référence, inspecte les branches et PR pertinentes, la bible et le classeur. Recherche les systèmes de commerce, stations, contrats, équipages, honneur, factions et sauvegardes avant de créer des modules. Construis d'abord une tranche verticale : deux stations fictives, une route, un convoi, un échange, un contrat et une sauvegarde/reprise. Ajoute ensuite le passage carte stratégique/vol 3D derrière un feature flag. Teste les transactions concurrentes, interruptions, changements de mode et migrations. Documente les limites, conserve les identifiants, distingue sources licenciées et inventions. Ne déclare aucun résultat joué sans preuve runtime. Ne publie pas sans autorisation applicable.
