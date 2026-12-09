# SPACE-07 — Stations spatiales : déplacement libre, services et économie réelle

Projet : Yautja — La Longue Chasse. PR #269, suite du lot SPACE-06. **État : code et tests ajoutés dans la branche, PR non fusionnée et non déployée.** L'exécution des tests et la fidélité artistique 1:1 ne sont pas attestées par le présent document.

## Objectif

Le joueur peut désormais accoster une station du registre galactique, puis marcher à pied dans chaque compartiment plutôt que de cliquer sur une liste de pièces. Il peut contourner le mobilier, atteindre un sas, interagir avec les terminaux d'un compartiment et accéder au comptoir. Le véritable propriétaire des événements et des achats demeure la sauvegarde de campagne et le système SpaceRoutesV159 ; les déplacements locaux dans une pièce ne créent pas une seconde campagne ni un nouveau checkpoint.

La représentation actuelle est une **2,5D stylisée originale**, pas un intérieur de film certifié 1:1 ou une simulation de physique 3D.

## Réalisation technique

| Système | Intégré dans le code | Limite |
| --- | --- | --- |
| Accostage | Six stations du registre, coque réellement possédée, trois gestes préalables, époque compatible, présence à portée orbitale, désamarrage depuis le vrai sas | Les stations humaines d'une époque différente demeurent inaccessibles |
| Marche | stationInteriorTraversalV7.ts : aire 720×400, vitesse, limites, collision avec consoles, caisses, machines et mobilier | Position locale temporaire, salles et visites enregistrées |
| Contrôles | StationInteriorTraverseV7.tsx : clavier ZQSD/WASD, flèches, premier stick de manette, commandes tactiles, avatar Yautja stylisé en scène 2,5D | Pas encore de sprite 1:1 UHD pour la marche dans cette scène |
| Passages | Chaque salle expose ses portes réellement adjacentes ; déplacement validé à portée par le moteur de règles V159 | Les portes ne sont pas encore des portes de film multi-frames |
| Approche assistée | stationWalkRouteV7 : route sur grille qui évite les meubles, animation via le même moteur de déplacement, confirmation de l'entrée seulement après l'approche | Aucune téléportation ni droit d'accès supplémentaire |
| Terminaux | 12 opérations V7 d'archives, observation, maintenance et sécurité. Le joueur doit s'approcher du terminal physique ; reçu durable unique dans le carnet spatial | Sans cadeaux inventés de trophées, coque, argent ou titre |
| Commerce | Vrai comptoir neutre : les quatre équipements déjà débloqués sont améliorés aux paliers 1 et 2, tarifs exacts du moteur d'armurerie (150/350 marques), reçu et débit dans une sauvegarde unique | Les autres stations n'ont pas de boutique fictive |
| Sécurité | Vérification de l'époque, coque, distance, salle, porte, console, solde, niveaux et acquittement déjà inscrit ; rejet des salles et services forgés | Pas encore de serveur multijoueur autoritaire |

## Les 12 opérations originales dans six stations

- **Relais du Pèlerin** : lire le registre des trajets ; reconnaître les coques du hangar, sans devenir leur propriétaire ; améliorer l'armement possédé au vrai comptoir.
- **Plateforme des Veilleurs** : lire la mémoire de télémétrie ; réamorcer le recyclage atmosphérique local.
- **Cité orbitale d'Acheron** : consulter les archives des résidents ; fermer une vanne locale de conduite de pression.
- **Sanctuaire de Harde** : étudier les fiches des espèces protégées ; inspecter les barrières des enclos sans acquérir ou blesser les animaux.
- **Chantier Vardos** : sécuriser le bras industriel ; examiner les documents des vaisseaux sans créer de nouveau reçu de propriété.
- **Phare du Pulsar** : synchroniser l'émetteur ; étudier les anciens signaux sans inventer un contact Engineer identifié.

Les opérations sont des interactions réellement câblées, sauvegardées et à usage unique. Une opération de maintenance conserve pour l'instant un **état consigné**, pas une modélisation interconnectée de tout l'oxygène de la station.

## Sauvegarde et transactions

Le champ stationPortV6 demeure optionnel dans SpaceRoutesV159. Le nouveau sous-registre servicesV7 est lui aussi **optionnel et additif**, de sorte que les anciennes sauvegardes restent compatibles.

Une fiche d'opération porte le véritable serviceId, stationId et roomId. Sa signature est validée, son unicité contrôlée, et le jeu n'accepte pas d'usage dans un autre compartiment ni à longue distance. Les salles visitées doivent former un graphe connecté à l'airlock de départ. Un nouvel accès à une pièce exige l'approche physique d'une porte. Un désamarrage exige le retour au sas.

Pour l'économie, l'autorité de prix reste quoteUpgrade et purchaseUpgrade du jeu principal. Le comptoir ne crée aucun objet verrouillé. Le débit de marques, le niveau d'amélioration et le reçu de station sont écrits ensemble, sans possibilité de rejouer gratuitement le même palier.

## Tests et QA

Fichiers nouveaux : app/game/systems/stationInteriorTraversalV7.ts, app/game/StationInteriorTraverseV7.tsx et CSS, app/game/systems/stationRoomServicesV7.ts. Fichiers modifiés : SpaceStationPortV6.tsx, spaceStationPortV6.ts, spaceRoutesV159.ts, GameClient.tsx.

Tests de régression écrits :
- tests/station-interior-traversal-v7.test.mjs : collisions, portes des six stations, approche assistée avec évitement, absence de téléportation.
- tests/station-room-services-v7.test.mjs : 12 dossiers, proximité, sauvegarde, unicité, faux reçus et compatibilité des parties antérieures.
- tests/space-station-port-v6.test.mjs : mouvement entre pièces, retour au sas, achat avec position réelle au comptoir, sécurité du propriétaire et des paliers.
- À rejouer : tests/ship-atmosphere-crews-v6.test.mjs, tests/skull-alien-rigs-v6.test.mjs, tests/space-hunts-v4.test.mjs, tests/ship-boarding-interiors-v5.test.mjs.

Commandes de recette sur checkout fonctionnel : node --experimental-strip-types --test --test-concurrency=1 tests/station-interior-traversal-v7.test.mjs tests/station-room-services-v7.test.mjs tests/space-station-port-v6.test.mjs ; npm run typecheck ; npm run lint ; npm run build ; recette navigateur PC/mobile/manette.

**Statut QA** : fichiers écrits et relus sur GitHub, tests écrits mais pas exécutés à succès dans cette session. Le dépôt n'est pas clonable depuis le runtime local, les jobs GitHub étaient en file lors de la consultation et Vercel renvoyait une limite de builds. Pas de certification artistique ni de mise en production.

## Véritables chantiers restants

1. Intérieurs des **vaisseaux de films** : références scène par scène, silhouettes/props/portes/ponts multi-vues, animation modulaire, reconstitution exacte des corridors, hangars, machines et équipages spécifiques.
2. **Corps vivants 1:1 des espèces identifiées** : captures et atlas UHD, pièces articulées, plusieurs directions, animation par phases, bruitages et comportement réel. Les espèces seulement connues par leur crâne restent des créations anatomiques originales.
3. **Ascenseurs à cabine** : cabine qui déplace le joueur d'un étage à l'autre, collisions montantes/descendantes, commandes, portes verrouillées, réparation et sauvegarde d'étage. Le champ de levage V6 n'est pas encore une cabine complète.
4. **Pression intercompartiment** : propagation de l'air, oxygène, contraintes des combinaisons, sas étanches, état des conduits, feu et gravité variable. Les fuites de V6 causent déjà poussée et dégâts, mais ne simulent pas tout le vaisseau.
5. **Stations physiques avancées** : PNJ et vendeurs animés, dialogues, sécurités, IA de garde, salles à plusieurs sous-écrans continus, collisions complexes, lumière, son et sauvegarde de position de chaque personnage.
6. **Économie spatiale complète** : ravitaillement avec stocks limités, réparations de coques, droits de passage et de quai, marché de clan, contrats de fidélité, escorte et récompenses en une transaction unique.
7. **Preuve visuelle 1:1** : validation face aux captures de référence et contrôle de l'échelle/proportions par film et par élément, sans rebaptiser des assets génériques originaux en modèles canoniques.

Règle de livraison : ne cocher ni le rendu fidèle aux films, ni les scénarios pleinement terminés, ni une publication Vercel sans vérification concrète.
