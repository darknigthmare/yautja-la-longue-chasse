# SPEE V7.7 — Vie à bord

Statut : conception, aucune implémentation. Sources épinglées : Yautja_Base 32018b8d4240b2ec550cffc3c40d43a3d111c01f ; La Longue Chasse d9d23e0ecc69d9c695de9da8afa4c85cd1298189. Derniers commits retournés inchangés.

## Existant à préserver
Source : [livraison V22](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d9d23e0ecc69d9c695de9da8afa4c85cd1298189/docs/ship-interior-delivery-v22.md). Huit salles reliées sur deux ponts V21, V22 ajoute floor-edge, gantry, service-ladder, medbay-bed, armory-rack, archive-terminal, forge-station. Sept WebP, 715648 octets documentés. Sources art-source/v22/ship-interior/, runtime public/game/ship-interior/v22/, registre app/game/shipInteriorV22.ts. Collisions et interactions shipLevelLayout.ts ; rendu ShipLevelScene.tsx. Les neuf vues SSR historiques ne sont pas des captures navigateur. Les 391 tests réussis rapportés sont historiques, non rejoués. Les supports de trophées, simulateur et pupitre de sas restent des compositions dans cette livraison. Ne pas déduire leur état actuel sans audit physique.

## Services et boucles proposés
| Espace | Fonction | État persistant |
|---|---|---|
| Navigation | Choisir destination, déléguer pilotage | route, pilote |
| Infirmerie | Soins, diagnostic, repos | blessures, consommables |
| Armurerie | Équiper, entretenir | instances et usure |
| Forge | Réparer et fabriquer | commandes, matières |
| Archives | Consulter rapports et mémoires | découvertes |
| Galerie | Exposer trophées possédés | emplacement, propriétaire |
| Sas | Embarquer, débarquer | pression, portes |
| Quartiers | Repos, personnalisation | occupation |
| Chenil | Nourrir, soigner, rappeler | compagnon, santé |
| Entraînement | Exercices mentor/apprenti | progression |
| Soute | Stockage, véhicules | masse, inventaire |
| Machines | Maintenance et énergie | pannes, ressources |

Les extensions ne sont pas des salles natives confirmées. Vérifier volume de coque, accès et morphologies avant ajout. Aucun trophée peint dans le mobilier, aucun équipement gratuit généré par le décor.

## Simulation
Équipages avec rôle, agenda, lieu, tâche, besoins propres à l'espèce. Le capitaine peut déléguer le pilotage si un membre habilité est disponible ; sinon autopilote compatible ou maintien sécurisé. Pas de téléportation par plan. En vol, repère local solidaire du vaisseau, inertie et gravité selon profil ; transfert transactionnel aux sas. Pression par compartiment, portes et énergie reliées aux systèmes natifs. En cas de panne, suspendre les services dépendants, proposer réparation ou secours. Pas de progression hors connexion par défaut. Simulation proche 5–10 Hz pour décisions, éloignée par événements ; budgets expérimentaux. Pas de disparition d'un équipier nommé au changement de LOD.

## Contrat candidat
ShipLifeState : shipInstanceId, activeGameTick, crewIds, roomStates, taskQueue, cargoRefs, pressureNetworkRef, powerNetworkRef. CrewTask : id, actorId, roomId, startTick, durationTicks, resourceReservationId, status. Les inventaires, santé, équipage et trophées restent autoritaires dans leurs domaines natifs ; références seulement. Réservation puis validation atomique, annulation libérant les ressources, identifiant d'événement idempotent. Aucun double gain après rechargement. Interop avec V71/V72 et V13/V56. Sauvegarder l'occupation du siège et l'état des sas, reprendre sans duplication.

## Prototype P0
Reprendre le plan V21/V22 ; navigation → armurerie → forge → galerie → sas. En transit, lancer une réparation, consulter le rapport, revenir au siège et atterrir ; vérifier que le même vaisseau, le même équipement et les mêmes trophées persistent. P1 : équipage, chenil, apprentis, quartiers. P2 : variantes de vaisseaux et civilisations. Les références filmiques doivent être contrôlées par appareil et continuité ; les espaces non documentés sont originaux.

## Critères ouverts
- SHL-01 — Topologie V21 conservée : ouvert.
- SHL-02 — Sept modules V22 identifiés et contrôlés : ouvert.
- SHL-03 — Dimensions intérieures compatibles coque : ouvert.
- SHL-04 — Navigation sans téléportation : ouvert.
- SHL-05 — Siège et pilote exclusifs : ouvert.
- SHL-06 — Équipage persistant : ouvert.
- SHL-07 — Pression et sas cohérents : ouvert.
- SHL-08 — Services dépendants de l’énergie : ouvert.
- SHL-09 — Réparation transactionnelle : ouvert.
- SHL-10 — Trophées uniques : ouvert.
- SHL-11 — Inventaire sans duplication : ouvert.
- SHL-12 — Compagnons et apprentis persistants : ouvert.
- SHL-13 — Reprise après sauvegarde en transit : ouvert.
- SHL-14 — Compatibilité des morphologies et vues : ouvert.
- SHL-15 — Tests ingame et preuves multivues : ouvert.

Blocages : Excel natif non lu, inventaire physique et droits non contrôlés, tests non exécutés. Aucun changement GitHub.
