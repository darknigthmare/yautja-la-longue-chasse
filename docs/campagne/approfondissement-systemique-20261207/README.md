# Avenant systémique — les 19 cycles complets

**Dossier de conception initiale : 7 décembre 2026. Avenants de code SYS-02 sur PR #278 le 8 décembre (toujours en brouillon).**

Ce dossier complète la [bible de campagne](../BIBLE_DE_CAMPAGNE.md), son [index](../README.md), les [annexes de compagnons](../COMPAGNONS_ET_ALLIES_PREMIUM.md), la [mobilité](../mobilite/README.md), [Warp Universe](../WARP_UNIVERSE.md) et la [bible de THE PIT](../../the-pit/BIBLE_THE_PIT.md). Il **ne remplace ni les 68 missions historiques, ni les décisions L-01 à L-10, ni les systèmes déjà livrés, ni la version vivante extérieure**. Toute contradiction doit être remontée et tranchée avant le code.

## Reprise de production SYS-02 — 8 décembre 2026

**[Bilan courant : intervention intérieure et embarquement réversible F1](SYS02-INTERVENTION-EMBARQUEMENT-REVERSIBLE-R1E-F1-20261208.md)** · **[96 scénarios QA et leur statut](SYS02-MATRICE-QA-R1-20261208.csv)** · **[Bilan précédent : continuité et cockpit Chromium](SYS02-CONTINUITE-REPRISE-VALIDATION-R1E-20261208.md)** · **[Audit du voyage spatial R1](SYS02-VOYAGE-SPATIAL-CONTINUITE-R1-20261208.md)**.

La PR #278 reste en brouillon. Le lot F1 ajoute la marche de Suture Noire dans les huit salles existantes, le consentement de proximité, l’escorte aux portes et un passage réversible du chasseur dans le cotre. Les positions et le manifeste local proviennent du même journal V159. La réservation occupe les trois spécialistes et les retire des postes, dialogues et affectations incompatibles jusqu’au retour du cotre.

Le retour guidé ramène d’abord le chasseur dans sa coque et Suture Noire dans le cotre, puis ferme le sas et reprend les manœuvres de retour. Les budgets d’exploration et de repli sont distincts. La coque personnelle, ses avaries et sa route restent en place. **Le départ avec passager et sa réception au Clan Ship restent à produire.** Aucun soin, compagnon supplémentaire, cargo, remorquage ou sprite validé n’est accordé.

Le lot vérifié passe **267 tests consolidés**, puis **16 tests d’intervention rejoués après l’ajustement visuel**, **quatre groupes Chromium F1** et **huit groupes de régression cockpit**. Le [bilan F1](SYS02-INTERVENTION-EMBARQUEMENT-REVERSIBLE-R1E-F1-20261208.md) distingue les vérifications finales, les empreintes des sources et les limites du harness. Les **204 tests et huit groupes Chromium** du [lot précédent](SYS02-CONTINUITE-REPRISE-VALIDATION-R1E-20261208.md) restent des preuves historiques ; ils ne sont pas réattribués au nouvel intérieur. GitHub Actions et le déploiement se lisent séparément sur le SHA publié.

Les lots [R1B — repli piloté](SYS02-REPLI-ROUTE-PILOTE-R1B-20261208.md), [R1C — avaries de coque](SYS02-AVARIES-COQUE-BATAILLE-R1C-20261208.md), [R1D-M — kits payants](SYS02-ATELIER-KITS-REPARATION-R1D-20261208.md), [R1E-A — radio](SYS02-CONSOLE-RADIO-SOS-R1E-A-20261208.md), [R1E-B — cotre](SYS02-COTRE-SECOURS-SORTIE-R1E-B-20261208.md) et [R1E-C1/D1 — pilotage et sas](SYS02-PILOTAGE-SAS-TACTIQUE-R1E-C1-D1-20261208.md) conservent leurs contrats. La réparation après SOS, le rendez-vous périmé, les anciennes escales contradictoires et les corrections visuelles du sas de la révision distante `096ed6e` sont conservés.

[R1E-C2/D2/E–I — navigation physique, évacuations complètes et épaves](SYS02-SECOURS-REMORQUAGE-EPAVES-R1E-20261208.md) restent partiels. Le prochain raccord doit séparer la présence du joueur évacué de la position de sa coque abandonnée. Les prolongements des PR #269/#270 restent distincts tant que leur intégration n’est pas vérifiée.

Les tableaux de conception initiale ci-dessous décrivent le lot documentaire du 7 décembre ; ils ne constituent pas le statut des avenants de code du 8 décembre.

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
