# Avenant systémique — les 19 cycles complets

**Dossier de conception initiale : 7 décembre 2026. Avenants de code SYS-02 sur PR #278 le 8 décembre (toujours en brouillon).**

Ce dossier complète la [bible de campagne](../BIBLE_DE_CAMPAGNE.md), son [index](../README.md), les [annexes de compagnons](../COMPAGNONS_ET_ALLIES_PREMIUM.md), la [mobilité](../mobilite/README.md), [Warp Universe](../WARP_UNIVERSE.md) et la [bible de THE PIT](../../the-pit/BIBLE_THE_PIT.md). Il **ne remplace ni les 68 missions historiques, ni les décisions L-01 à L-10, ni les systèmes déjà livrés, ni la version vivante extérieure**. Toute contradiction doit être remontée et tranchée avant le code.

## Reprise de production SYS-02 — 8 décembre 2026

**[SYS-02 R1 — audit de main, voyage spatial et continuité physique](SYS02-VOYAGE-SPATIAL-CONTINUITE-R1-20261208.md)** · **[76 scénarios QA (64 initiaux + 12 de reprise)](SYS02-MATRICE-QA-R1-20261208.csv)** · **[36 incidents : source V6, gameplay physique proposé et effets manquants](SYS02-INCIDENTS-36-MATRICE-R2-20261208.csv)**. **[R1B : repli en route partiellement jouable](SYS02-REPLI-ROUTE-PILOTE-R1B-20261208.md)** · **[R1C : intégrité de coque réellement observée et poussée de sécurité](SYS02-AVARIES-COQUE-BATAILLE-R1C-20261208.md)**. **[R1D-M : atelier du Clan Ship et kits achetés/consommés](SYS02-ATELIER-KITS-REPARATION-R1D-20261208.md)**. Ces lots sont sur la PR #278 en brouillon : la réparation par kit est codée mais pas encore validée en navigateur ; modules détaillés, réparation spécialisée, rescues et sprites certifiés restent ouverts. CI à confirmer. **[R1E-A — mini-jeu de radio et accusé clanique prouvé](SYS02-CONSOLE-RADIO-SOS-R1E-A-20261208.md)** est codé en branche et ses tests restent à confirmer. **[R1E-B — réservation de cotre, carburant et sortie manuelle](SYS02-COTRE-SECOURS-SORTIE-R1E-B-20261208.md)** est maintenant un prototype codé avec 11 tests écrits, CI encore non confirmée. **[R1E-C1/D1 — vol tactique manuel et procédure de sas](SYS02-PILOTAGE-SAS-TACTIQUE-R1E-C1-D1-20261208.md)** sont codés en prototypes avec 15 tests écrits, CI/navigateur à confirmer. **[R1E-C2/D2/E–I — vraie navigation, intérieurs, évacuations, épaves](SYS02-SECOURS-REMORQUAGE-EPAVES-R1E-20261208.md)** restent à produire. Aucun passager n'a été transféré par ces lots.

Le code existant de navigation V159, d'incidents sourcés, de manœuvre V87 et de liaisons vers abordage est conservé. Ce lot documente les points manquants de **départ/retour physiques, dommages, déroutement, réparation, secours, épaves, identité de manifestes, horloge de campagne et risques chronologiques**, avec un ordre d'intégration R1A–R1H. **Aucune modification de moteur, nouvelle sauvegarde ou recette navigateur n'est revendiquée par ce lot documentaire.** Les fonctionnalités proposées dans la PR d'abordage #270 demeurent distinctes tant que la PR n'est pas fusionnée.

**[R1E — retour guidé et reprise des journaux saturés](SYS02-RETOUR-SECOURS-REPRISE-R1E-20261208.md)** ajoute la sortie contrôlée des plafonds de pilotage/sas, préserve les anciens journaux et corrige le verrou croisé avec les abordages. Les tests de logique et les importations de campagne ont été exécutés ; la recette navigateur reste bloquée dans cet environnement. Voir le bilan daté et les limites dans ce dossier.

## Lecture et méthode

**Lot R5A de SYS-01 :** [terrain instancié conservé après repli/échec régional](SYS01-REPRISE-REGION-INSTANCIEE-R5A.md). Les véritables passages inter-régions et la persistance des proies instanciées nécessitent encore les lots R5B/R6.

**Troisième lot du système SYS-01 :** [R4 — poursuite inter-secteurs sur le véritable terrain de Vey](SYS01-POURSUITE-INTERSECTEURS-R4.md). Ce lot ne couvre pas les voyages entre planètes ni tous les boss.

**Livraison de code SYS-01 :** [R1/R2 — repli physique et mémoire](SYS01-REPLI-PHYSIQUE-R1.md) et [R3 — proie Apex persistante et fuite](SYS01-PROIES-PERSISTANTES-R3.md), avec limitations et recettes propres. Tous les autres domaines restent à rapprocher du runtime.

1. Lire les [règles communes](REGLES_TRANSVERSALES.md), notamment les états, l'idempotence, le statut lore et la non-duplication.
2. Reprendre les cycles **dans l'ordre SYS-01 → SYS-19** ci-dessous ; chaque fiche possède 10 sections : parcours, règles, sorties, persistance, art, scénario et recettes.
3. Utiliser la [feuille de route](FEUILLE_DE_ROUTE.md) et les [scénarios transversaux](MATRICE_SCENARIOS_QA.md) pour passer de **conçu** à **jouable et vérifié** sans mélanger les preuves.

## Index des chantiers

| Ordre | Dossier | Dépendances majeures |
| --- | --- | --- |
| SYS-01 | [Chasse et trophées](01-chasse-de-la-traque-au-trophee.md) | SYS-13 / 17 / 07 / 09 / 18 |
| SYS-02 | [Voyages spatiaux](02-voyage-spatial-depart-retour-secours.md) | SYS-08 / 09 / 10 / 16 / 19 |
| SYS-03 | [Exploration planétaire](03-exploration-planetaire-expedition.md) | SYS-10 / 13 / 12 / 18 |
| SYS-04 | [Compagnons et acolytes](04-compagnons-loyaute-et-lignees.md) | SYS-07 / 11 / 12 / 16 |
| SYS-05 | [Guerre et occupation](05-guerre-des-clans-conquete-occupation.md) | SYS-07 / 09 / 11 / 13 |
| SYS-06 | [Honneur et Enforcers](06-honneur-rites-et-bad-blood.md) | SYS-01 / 04 / 12 / 15 |
| SYS-07 | [Blessures, mort et secours](07-mort-blessures-secours-et-recuperation.md) | SYS-04 / 08 / 10 / 11 |
| SYS-08 | [Armes, modules et statistiques](08-armes-armures-stats-modularite.md) | SYS-09 / 14 / 17 |
| SYS-09 | [Économie et acquisition](09-economie-provenance-et-circulation.md) | SYS-05 / 08 / 10 / 11 |
| SYS-10 | [Montures et véhicules](10-montures-vehicules-cycle-de-vie.md) | SYS-02 / 03 / 07 / 11 |
| SYS-11 | [Habitations et Clan Ships](11-habitations-bases-clan-ships-vie.md) | SYS-04 / 05 / 07 / 09 |
| SYS-12 | [Quêtes et ramifications](12-quetes-arcs-et-consequences-durables.md) | SYS-01 / 04 / 06 / 16 / 18 |
| SYS-13 | [IA et écosystèmes](13-ia-ecosystemes-et-memoire.md) | SYS-01 / 03 / 05 / 17 |
| SYS-14 | [THE PIT](14-the-pit-carriere-rituels-et-resultats.md) | SYS-07 / 08 / 15 / 18 |
| SYS-15 | [Rangs, rites et responsabilités](15-progression-rangs-rites-et-pouvoir.md) | SYS-06 / 12 / 16 |
| SYS-16 | [Chronologie et héritiers](16-timeline-vivante-canon-et-heritage.md) | SYS-04 / 06 / 12 / 15 |
| SYS-17 | [Furtivité, alarmes et poursuite](17-furtivite-suspicion-alarme-poursuite.md) | SYS-01 / 13 / 19 |
| SYS-18 | [Transitions et cinématiques](18-transitions-cinematiques-et-continuite.md) | SYS-01–19 |
| SYS-19 | [Abordage et fins de mission](19-abordage-infiltration-sabotage-extraction.md) | SYS-02 / 07 / 08 / 17 / 18 |

## Registre de livraison honnête

| Champ | Valeur pour cette révision documentaire |
| --- | --- |
| Fiches de système | 19 fiches avec états, règles, issues, persistance, besoins de production et scénarios d'essai |
| Statut d'implémentation | **Non évalué ici pour chaque exigence** ; les modules cités sont des points de raccord, pas un certificat |
| État de cette livraison | **Conception détaillée dans GitHub** uniquement |
| Sprites/animations nouveaux | Aucun |
| Code runtime modifié | Aucun |
| QA de gameplay effectuée dans ce lot | Aucune |
| Référence maîtresse des sauvegardes | Contrats existants dans le jeu, à auditer et conserver avant migration |

## Invariants prioritaires

- Une mission ne distribue pas un trophée, objet, titre, compagnon, rang ou navire non acquis par les actions réalisées.
- Aucun personnage, véhicule, compagnon ou navire ne peut exister physiquement à deux endroits par import ou transition de mode.
- L'honneur, la chronologie, les alliances et les règles de chasse sont décidés par les textes de campagne applicables, non par un barème moral inventé.
- Une issue a sa propre scène jouable de **retour ou perte** avant le débrief lorsque cela s'impose ; une cinématique ne remplace pas un trajet jouable.
- Les concepts et fichiers graphiques sans revue de sources ne sont jamais présentés comme une fidélité visuelle officielle 1:1.
- Les DLC, les Chroniques cinéma et les Réécritures restent isolés de la continuité principale, sauf transfert explicitement autorisé.

## Traitement des ajouts futurs

Tout nouveau système (masque, personnage, vaisseau, biome, station, quête, équipement, créature, base ou événement) reprend la même structure de fiche, avec son **avant / pendant / après / échec / conséquence différée** et au minimum une recette de sortie physique, de sauvegarde et de compatibilité inter-systèmes. Utiliser des IDs stables et ne jamais renuméroter ceux déjà publiés.
