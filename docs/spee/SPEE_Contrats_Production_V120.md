# SPEE V12 — Contrats de production pour Codex et Claude Code

## Phase zéro obligatoire
Lire la Bible et les CSV V11, relever SHA main et toutes les branches SPEE paginées, examiner les diffs des PR ouvertes et fusionnées, détecter les commits empilés. Construire une table ID V11 / ID V12 / chemin / test / preuve / état / dépendance. Ne jamais fermer un critère sur son seul titre de PR. Les noms de types ci-dessous sont des propositions, à adapter aux types réels. Aucun changement de moteur imposé.

## Tickets verticaux
| ID | Travail | Acceptation |
|---|---|---|
| INT-01 | Réconcilier PR 475–484 et leurs dépendances | Tests des branches et conflits résolus sans régression historique |
| INT-02 | Rejouer 150 critères et 65 scénarios V11 | Résultat par critère, SHA et preuve |
| INT-03 | Relancer validateur Base et vérifier droits des ressources | Erreurs réelles listées, export bloqué si invalide |
| SAVE-01 | IDs stables des systèmes, astres, sites, entités | Même seed et coordonnées après redémarrage |
| SAVE-02 | Journal et snapshots versionnés | Interruption avant/après commit sans duplication |
| SAVE-03 | Transfert explicite 2D/3D | Inventaire, honneur, blessures et propriété cohérents; rollback |
| FLT-01 | Carte locale et navigation | Sélection astre, distance, ETA, route et annulation |
| FLT-02 | Carburant et secours | Réserve retour, panne, récupération sans stock négatif |
| FLT-03 | Amarrage et manette | Approche, refus vitesse excessive, commandes remappables |
| FLT-04 | Atmosphère et FTL | Altitude, échauffement, collision, sortie contrôlée |
| SHIP-01 | Catalogue sourcé et échelle | Dimensions attestées ou estimations étiquetées |
| SHIP-02 | Modules et chantier | Compatibilité, masse, énergie, coût, prévisualisation et annulation |
| SHIP-03 | Avaries et maintenance | Effets fonctionnels, réparation et sauvegarde |
| SHIP-04 | Acquisition/capture | Preuve unique, droits et entrée physique |
| CREW-01 | Intérieurs par coque | Plan, collisions, portes et postes accessibles |
| CREW-02 | Équipage | Affectation, blessures, décès et loyauté persistants |
| CREW-03 | EVA et sas | Pression, autonomie, retour et secours |
| SPACE-01 | Stations et économie | Commerce réel, stock, réputation, amarrage |
| SPACE-02 | Épaves | Exploration physique, récupération, extraction et épave persistante |
| SPACE-03 | Convois et abordage | Même contact entre duel et niveau d'abordage |
| SPACE-04 | Remorquage | Masse, attache, détachement et livraison unique |
| WORLD-01 | Biomes et terrain | Seed stable, relief, grottes, transitions sans trous |
| WORLD-02 | Océans et géantes gazeuses | Pression, flottabilité, météo, véhicules et limites de survie |
| WORLD-03 | Faune et catastrophes | Chiens, montures, migrations réagissent; populations persistantes |
| WORLD-04 | Civilisations et bases | PNJ, bâtiments, économie et propriété sauvegardés |
| EARTH-01 | Tuiles géographiques | Coordonnées, attribution, cache, LOD et retour au lieu exact |
| LORE-01 | Catalogue inter-médias | Source scène/page, continuité, confiance et ID Base |
| LORE-02 | Vaisseaux et créatures | Multi-angle, échelle, animations, collisions, VFX/SFX |
| HUNT-01 | Chasse complète | Orbite, proie, extraction, trophée et retour même appareil |
| HUNT-02 | Honneur et rites | Sanctions et récompenses uniques, échec et abandon |
| HUNT-03 | Compagnons et réserves | Loyauté, ordres, pertes, transport et populations |
| ART-01 | Performance | Mesures GPU réel, FPS/p95/mémoire et profils de qualité |
| ART-02 | Audio et fidélité | Écoute humaine, captures comparatives, limites documentées |
| FLEET-01 | Flottes et coopération | Deux clients, reconnexion, droits, aucune duplication |

## Contrat de données et de reprise
Séparer catalogue immuable, état de campagne et état local de simulation. Une entité a un ID stable et une provenance; un événement a un ID unique, une révision attendue et un résultat. Le chargement d'une version future refuse la mutation. Le retour à une scène ne recrée pas une récompense. Les changements hors écran utilisent des résumés déterministes; les entités proches utilisent la simulation détaillée. Tester quotas de stockage, corruption, interruption et migration. Ne pas imposer de backend avant audit des sauvegardes natives.

## Contrat QA
Pour chaque ticket, documenter état initial, préconditions, actions, résultat observable, échec attendu, reprise et preuve. Exécuter les scripts existants après inspection de package.json; ajouter tests ciblés et parcours navigateur. Mesurer sur matériel réel avant toute revendication de performance. Tester clavier, manette et tactile si supportés, focus, pause et mouvements réduits. Conserver les captures et rapports sous le chemin de preuves déjà utilisé par le projet. Ne pas déclarer une PR prête sur la seule base de tests unitaires.

## Comparaison externe
Utiliser le journal officiel https://www.nomanssky.com/release-log/ pour inventorier les fonctionnalités par version et distinguer celles du jeu de référence des extensions originales proposées. Pour Predator/AVP, privilégier œuvres primaires, puis sources spécialisées, et enregistrer scène/page. Les dimensions et intérieurs inconnus sont des interprétations, jamais du 1:1 certifié.

## Séquencement
INT puis SAVE puis FLT; SHIP/CREW et SPACE ensuite; WORLD/EARTH et HUNT en tranches verticales; LORE/ART en inventaire parallèle; FLEET après stabilisation solo. Ne pas fusionner automatiquement les PR ouvertes ni déployer. Ces 34 tickets sont des compléments proposés, à dédupliquer avec la matrice V11.
