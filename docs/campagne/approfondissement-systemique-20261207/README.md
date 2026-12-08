# Avenant systémique — les 19 cycles complets

**Socle documentaire : 2026-12-07 · Approfondissements R1–R6 et opérations d’intégration R7 : 2026-12-08.** Les nouveaux dossiers R1–R7 sont de la conception ; les livraisons de code SYS-01 sont identifiées séparément ci-dessous.

Les avenants de code SYS-02 sur PR #278 datent du 8 décembre 2026 ; ils sont distincts des dossiers de conception.

Ce dossier complète la [bible de campagne](../BIBLE_DE_CAMPAGNE.md), son [index](../README.md), les [annexes de compagnons](../COMPAGNONS_ET_ALLIES_PREMIUM.md), la [mobilité](../mobilite/README.md), [Warp Universe](../WARP_UNIVERSE.md) et la [bible de THE PIT](../../the-pit/BIBLE_THE_PIT.md). Il **ne remplace ni les 68 missions historiques, ni les décisions L-01 à L-10, ni les systèmes déjà livrés, ni la version vivante extérieure**. Toute contradiction doit être remontée et tranchée avant le code.

## Reprise de production SYS-02 — 8 décembre 2026

**[Bilan courant : retour à la coque après réception durable E — H](SYS02-RETOUR-COQUE-APRES-RECEPTION-R1E-H-20261208.md)** · **[146 scénarios QA et leur statut](SYS02-MATRICE-QA-R1-20261208.csv)** · **[Visite du clan avec retour préparé F2](SYS02-TRANSPORT-PASSAGER-ACCUEIL-R1E-F2-20261208.md)** · **[Intervention intérieure et embarquement réversible F1](SYS02-INTERVENTION-EMBARQUEMENT-REVERSIBLE-R1E-F1-20261208.md)** · **[Audit du voyage spatial R1](SYS02-VOYAGE-SPATIAL-CONTINUITE-R1-20261208.md)**.

**H permet au chasseur déjà reçu au clan par E de retrouver sa coque.** Depuis le véritable hangar, il réserve une nouvelle expédition pour **180 marques**, rejoint le cotre à pied, traverse la réception en sens inverse, commande le vol vers le SOS et regagne sa coque par la liaison ouverte. Le retour vide du cotre termine le contrat et libère les spécialistes. La coque doit conserver une intégrité strictement positive ; sa route, ses dégâts et son casier restent à leur état précédent. Ce contrat ne finance pas gratuitement une ancienne réception E dont le solde serait insuffisant.

La sauvegarde confirme ensemble chaque étape et son effet de campagne. Un refus d’écriture rend le dernier seuil confirmé ; une ancienne sauvegarde ne peut ensuite effacer le secours, restaurer l’ancien solde ou réécrire le reçu E. Les contrôles portent aussi sur la rétention des anciens SOS et sur la reprise d’une route après le retour. Le [bilan H](SYS02-RETOUR-COQUE-APRES-RECEPTION-R1E-H-20261208.md) distingue les **458 tests dans 35 fichiers, dont 29 nouveaux tests H**, les **42 tests ciblés rejoués** après le dernier ajustement de guidage, le typage global et le lint de 64 fichiers. Les cinq recettes Chromium passent **34 groupes** : H 9, E 8, F1 4, F2 5 et cockpit 8. Les rapports, 31 captures, 119 empreintes de fichiers et leurs limites sont conservés dans le [dossier de preuves H](preuves-recuperation-r1eh-20261208/manifest.json).

La PR #278 reste en brouillon. Le lot F1 ajoute la marche de Suture Noire dans les huit salles existantes, le consentement de proximité, l’escorte aux portes et un passage réversible du chasseur dans le cotre. Les positions et le manifeste local proviennent du même journal V159. La réservation occupe les trois spécialistes et les retire des postes, dialogues et affectations incompatibles jusqu’au retour du cotre.

**Le [parcours E publié parallèlement](SYS02-TRANSFERT-JOUEUR-RECEPTION-CLAN-R1E-E-20261208.md) est conservé.** Il permet au joueur de marcher de sa coque au cotre, de rentrer et de franchir la réception du clan ; les services du clan redeviennent alors disponibles tandis que la coque reste au SOS. F2 propose une autre issue, avec un retour déjà préparé vers cette coque. Les deux journaux de passage sont exclusifs, y compris après annulation du parcours E. H prolonge seulement une réception E terminée par un nouveau journal payant ; il ne convertit pas cet historique en contrat F2.

Dans le parcours F1, avant tout engagement E ou F2, le retour guidé ramène d’abord le chasseur dans sa coque et Suture Noire dans le cotre, puis ferme le sas et reprend les manœuvres de retour. Les budgets d’exploration et de repli restent distincts.

**F2 ajoute un passage du chasseur au Clan Ship et un retour vers sa coque, préparés pour 180 marques supplémentaires avant le départ.** La coque personnelle, ses avaries et sa route restent en place. L’accueil réutilise la marche et les portes des sept salles du clan, avec consultation des dossiers réels et réembarquement au cotre depuis le hangar. La recharge unique au clan est comprise dans le paiement ; le contrat reste terminable à solde nul. Les trois spécialistes restent occupés jusqu’à la dépose du joueur dans sa coque et au dernier retour vide du cotre.

Le journal V159 demeure l’unique autorité. La salle du joueur au clan est conservée séparément de la position de sa coque ; l’accueil ne fabrique aucun amarrage personnel. Les coordonnées de marche au clan restent locales à la scène. **F2 reste partiel :** aucun soin, compagnon supplémentaire, cargo, remorquage, nouvelle rotation libre ou sprite validé n’est accordé.

La révision F2 intégrée précédente a passé **429 tests dans 33 fichiers, dont 19 tests F2**, le typage global et le lint de 56 fichiers. Ses quatre recettes Chromium ont passé **25 groupes** : 5 F2, 8 E, 4 F1 et 8 cockpit. Le [bilan F2](SYS02-TRANSPORT-PASSAGER-ACCUEIL-R1E-F2-20261208.md) relie les 64 empreintes vérifiées au commit source `71908f81`, avec les rapports, les captures et leurs limites. Ces résultats, comme les 370 tests et 17 tests F2 de la préparation initiale, restent des preuves historiques. Les bancs isolés ne qualifient pas un parcours complet de GameClient, un appareil physique ou un déploiement.

Le lot F1 vérifié passe **267 tests consolidés**, puis **16 tests d’intervention rejoués après l’ajustement visuel**, **quatre groupes Chromium F1** et **huit groupes de régression cockpit**. Le [bilan F1](SYS02-INTERVENTION-EMBARQUEMENT-REVERSIBLE-R1E-F1-20261208.md) distingue les vérifications finales, les empreintes des sources et les limites du harness. Les **204 tests et huit groupes Chromium** du [lot précédent](SYS02-CONTINUITE-REPRISE-VALIDATION-R1E-20261208.md) restent des preuves historiques ; ils ne sont pas réattribués au nouvel intérieur ni au transport F2. GitHub Actions et le déploiement se lisent séparément sur le SHA publié.

Les lots [R1B — repli piloté](SYS02-REPLI-ROUTE-PILOTE-R1B-20261208.md), [R1C — avaries de coque](SYS02-AVARIES-COQUE-BATAILLE-R1C-20261208.md), [R1D-M — kits payants](SYS02-ATELIER-KITS-REPARATION-R1D-20261208.md), [R1E-A — radio](SYS02-CONSOLE-RADIO-SOS-R1E-A-20261208.md), [R1E-B — cotre](SYS02-COTRE-SECOURS-SORTIE-R1E-B-20261208.md) et [R1E-C1/D1 — pilotage et sas](SYS02-PILOTAGE-SAS-TACTIQUE-R1E-C1-D1-20261208.md) conservent leurs contrats. La réparation après SOS, le rendez-vous périmé, les anciennes escales contradictoires et les corrections visuelles du sas de la révision distante `096ed6e` sont conservés.

[R1E-C2/D2/E–I — navigation physique, évacuations complètes et épaves](SYS02-SECOURS-REMORQUAGE-EPAVES-R1E-20261208.md) restent partiels. F2 sépare la présence du joueur transporté de la coque laissée sur sa route, pour une visite avec retour prévu ; H couvre une récupération payante après une réception E achevée. Les coques détruites, le remorquage, les autres personnes, les blessures, les objets transférés, le devenir de l’épave, le temps de campagne et les services exigeant la coque au hangar restent à raccorder. Les prolongements des PR #269/#270 restent distincts tant que leur intégration n’est pas vérifiée.

Les tableaux de conception initiale ci-dessous décrivent le lot documentaire du 7 décembre ; ils ne constituent pas le statut des avenants de code du 8 décembre.

## Lecture et méthode

**Lot d’intégration R7 du 8 décembre :** [expédition, poste/convoi et parcours du PIT](LOT-PARALLELE-INTEGRATION-INT01-INT02-INT03-R7-20261208.md). Trois opérations originales relient les cycles dans des lieux et décisions de jeu : **24 moments jouables, neuf approches et douze issues**, sans remplacer les missions historiques. [Catalogue INT-01](INT01-PARCOURS-R7-20261208.json) · [INT-02](INT02-PARCOURS-R7-20261208.json) · [INT-03](INT03-PARCOURS-R7-20261208.json). [18 nouveaux travaux](SUIVI-PRODUCTION-PARALLELE-R7-20261208.csv) · [vérification](VERIFICATION-PARALLELE-R7-20261208.md).

**État après R7 :** les **19 dossiers approfondis et 76 parcours par système** sont complétés par **trois opérations transversales**. Le [suivi atteint 246 travaux](SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv) et les recettes déclaratives non exécutées sont au nombre de **290**. La [couverture des 19 systèmes dans ces opérations](COUVERTURE-INTEGRATION-19-SYSTEMES-R7-20261208.csv) renvoie à des moments et remises précis ; elle ne certifie pas une intégration runtime.

**Lot parallèle R6 du 8 décembre :** [chasse, compagnons, armes et abordage](LOT-PARALLELE-SYS01-SYS04-SYS08-SYS19-R6-20261208.md). Chaque système reçoit quatre parcours originaux et douze recettes, plus huit raccords communs : **56 nouvelles recettes non exécutées**. Les catalogues décrivent [quatre chasses](SYS01-CHASSES-R6-20261208.json), [quatre relations](SYS04-RELATIONS-R6-20261208.json), [quatre assemblages](SYS08-ASSEMBLAGES-R6-20261208.json) et [quatre opérations](SYS19-OPERATIONS-R6-20261208.json), sans import runtime. [Suivi R6](SUIVI-PRODUCTION-PARALLELE-R6-20261208.csv) · [vérification](VERIFICATION-PARALLELE-R6-20261208.md).

**Cumul des six passes :** **19 dossiers sur 19 approfondis**, 76 parcours/situations originaux, [228 travaux](SUIVI-PRODUCTION-PARALLELE-CUMUL-R6-20261208.csv) et 266 recettes déclaratives non exécutées. Le [registre des 19 systèmes](COUVERTURE-19-SYSTEMES-R6-20261208.csv) indique les suites de production et les limites d’audit ; cet état ne certifie pas l’implémentation des 19 systèmes. Les observations et rapports antérieurs restent datés par leur passe.

**Lot parallèle R5 du 8 décembre :** [voyages, montures/véhicules et continuité des scènes](LOT-PARALLELE-SYS02-SYS10-SYS18-R5-20261208.md). Chaque système reçoit quatre parcours originaux et douze recettes, plus six raccords communs : **42 nouvelles recettes non exécutées**. Les catalogues décrivent [quatre voyages](SYS02-VOYAGES-R5-20261208.json), [quatre profils de mobilité](SYS10-PROFILS-R5-20261208.json) et [quatre protocoles de passage](SYS18-PROTOCOLES-R5-20261208.json), sans import runtime. [Suivi R5](SUIVI-PRODUCTION-PARALLELE-R5-20261208.csv) · [vérification](VERIFICATION-PARALLELE-R5-20261208.md).

**Cumul des cinq passes :** quinze chapitres approfondis, 60 parcours/situations originaux, [180 travaux](SUIVI-PRODUCTION-PARALLELE-CUMUL-R5-20261208.csv) et 210 recettes déclaratives non exécutées. Le [triage des 19 systèmes](COUVERTURE-19-SYSTEMES-R5-20261208.csv) conserve les limites de chaque audit ; ses observations héritées restent datées par leur passe.

**Lot parallèle R4 du 8 décembre :** [carrière du PIT, rangs/rites et chronologie/héritiers](LOT-PARALLELE-SYS14-SYS15-SYS16-R4-20261208.md). Chaque système reçoit quatre parcours originaux et douze recettes, plus six raccords communs : **42 nouvelles recettes non exécutées**. Les catalogues décrivent [quatre carrières](SYS14-CARRIERES-R4-20261208.json), [quatre parcours rituels](SYS15-RITES-R4-20261208.json) et [quatre fenêtres temporelles](SYS16-FENETRES-R4-20261208.json), sans import runtime. [Suivi R4](SUIVI-PRODUCTION-PARALLELE-R4-20261208.csv) · [vérification](VERIFICATION-PARALLELE-R4-20261208.md).

**Cumul des quatre passes :** douze chapitres approfondis, 48 parcours/situations originaux, [144 travaux](SUIVI-PRODUCTION-PARALLELE-CUMUL-R4-20261208.csv) et 168 recettes déclaratives non exécutées. Le [triage des 19 systèmes](COUVERTURE-19-SYSTEMES-R4-20261208.csv) conserve les périmètres et limites d'audit.

**Lot parallèle R3 du 8 décembre :** [blessures/secours, économie et vie des lieux](LOT-PARALLELE-SYS07-SYS09-SYS11-R3-20261208.md), [36 nouveaux travaux](SUIVI-PRODUCTION-PARALLELE-R3-20261208.csv) et [vérification R3](VERIFICATION-PARALLELE-R3-20261208.md). SYS-07, SYS-09 et SYS-11 reçoivent chacun quatre parcours détaillés et douze recettes, plus six recettes communes : **42 nouvelles recettes non exécutées**. Les catalogues décrivent [quatre politiques de défaite/secours](SYS07-POLITIQUES-R3-20261208.json), [quatre filières](SYS09-FILIERES-R3-20261208.json) et [six fonctions de service](SYS11-SERVICES-R3-20261208.json), sans import runtime.

**Cumul des trois passes :** neuf chapitres approfondis, 36 parcours/situations originaux, [108 travaux](SUIVI-PRODUCTION-PARALLELE-CUMUL-R3-20261208.csv) et 126 recettes déclaratives non exécutées. Le [triage actualisé des 19 systèmes](COUVERTURE-19-SYSTEMES-R3-20261208.csv) conserve les limites d'audit et les frontières avec les branches voisines.

**Lot parallèle R2 du 8 décembre :** [quêtes, écologie et réseaux d'alerte](LOT-PARALLELE-SYS12-SYS13-SYS17-R2-20261208.md), [36 nouveaux travaux](SUIVI-PRODUCTION-PARALLELE-R2-20261208.csv) et [vérification documentaire R2](VERIFICATION-PARALLELE-R2-20261208.md). SYS-12, SYS-13 et SYS-17 reçoivent chacun quatre situations développées et douze recettes, complétées par six recettes communes : **42 nouvelles recettes non exécutées**. Les catalogues décrivent [4 arcs en 24 étapes](SYS12-ARCS-R2-20261208.json), [6 profils fonctionnels de faune/flore](SYS13-PROFILS-R2-20261208.json) et [4 réseaux d'alerte](SYS17-RESEAUX-R2-20261208.json) ; le runtime ne les importe pas.

**Cumul des deux passes :** six chapitres approfondis, 24 parcours/situations originaux, [72 travaux identifiés](SUIVI-PRODUCTION-PARALLELE-CUMUL-R2-20261208.csv) et 84 recettes déclaratives non exécutées. Le [triage des 19 systèmes](COUVERTURE-19-SYSTEMES-R2-20261208.csv) situe ce travail et les chantiers voisins, sans certifier leur implémentation.

**Lot parallèle R1 du 8 décembre :** [trois systèmes approfondis et leurs contrats communs](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md), [36 travaux de production](SUIVI-PRODUCTION-PARALLELE-R1-20261208.csv) et [vérification documentaire](VERIFICATION-PARALLELE-R1-20261208.md). Les expéditions, l'occupation et les audiences reçoivent chacun quatre parcours originaux et douze recettes. Les six recettes inter-systèmes complètent ce lot : **42 scénarios décrits, non exécutés**.

**Lot R5A de SYS-01 :** [terrain instancié conservé après repli/échec régional](SYS01-REPRISE-REGION-INSTANCIEE-R5A.md). Les véritables passages inter-régions et la persistance des proies instanciées nécessitent encore les lots R5B/R6.

**Troisième lot du système SYS-01 :** [R4 — poursuite inter-secteurs sur le véritable terrain de Vey](SYS01-POURSUITE-INTERSECTEURS-R4.md). Ce lot ne couvre pas les voyages entre planètes ni tous les boss.

**Livraison de code SYS-01 :** [R1/R2 — repli physique et mémoire](SYS01-REPLI-PHYSIQUE-R1.md) et [R3 — proie Apex persistante et fuite](SYS01-PROIES-PERSISTANTES-R3.md), avec limitations et recettes propres. Tous les autres domaines restent à rapprocher du runtime.

1. Lire les [règles communes](REGLES_TRANSVERSALES.md), notamment les états, l'idempotence, le statut lore et la non-duplication.
2. Conserver les identifiants **SYS-01 à SYS-19**. À la demande du 8 décembre, développer les chantiers **en parallèle selon leurs dépendances**, comme défini dans le lot R1 ; l'ancien ordre séquentiel ne bloque plus la conception. Chaque fiche historique conserve ses 10 sections et ses compléments datés.
3. Utiliser la [feuille de route](FEUILLE_DE_ROUTE.md) et les [scénarios transversaux](MATRICE_SCENARIOS_QA.md) pour passer de **conçu** à **jouable et vérifié** sans mélanger les preuves.

## Index des chantiers

| Ordre | Dossier | Dépendances majeures |
| --- | --- | --- |
| SYS-01 | [Chasse et trophées](01-chasse-de-la-traque-au-trophee.md) · [Approfondissement R6](SYS01-CHASSE-PISTES-PRELEVEMENT-RETOUR-R6-20261208.md) | SYS-13 / 17 / 07 / 09 / 18 |
| SYS-02 | [Voyages spatiaux](02-voyage-spatial-depart-retour-secours.md) · [R5 détaillé](SYS02-VOYAGES-MANIFESTES-SECOURS-R5-20261208.md) | SYS-08 / 09 / 10 / 16 / 19 |
| SYS-03 | [Exploration planétaire](03-exploration-planetaire-expedition.md) · [R1 détaillé](SYS03-EXPEDITIONS-MULTINIVEAUX-R1-20261208.md) · [Opération R7](INT01-EXPEDITION-GROTTE-PISTE-SECOURS-R7-20261208.md) | SYS-10 / 13 / 12 / 18 |
| SYS-04 | [Compagnons et acolytes](04-compagnons-loyaute-et-lignees.md) · [Approfondissement R6](SYS04-COMPAGNONS-LOYAUTE-CAPTIVITE-RELEVE-R6-20261208.md) | SYS-07 / 11 / 12 / 16 |
| SYS-05 | [Guerre et occupation](05-guerre-des-clans-conquete-occupation.md) · [R1 détaillé](SYS05-OCCUPATION-RAVITAILLEMENT-R1-20261208.md) · [Opération R7](INT02-POSTE-CONVOI-ABORDAGE-R7-20261208.md) | SYS-07 / 09 / 11 / 13 |
| SYS-06 | [Honneur et Enforcers](06-honneur-rites-et-bad-blood.md) · [R1 détaillé](SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md) | SYS-01 / 04 / 12 / 15 |
| SYS-07 | [Blessures, mort et secours](07-mort-blessures-secours-et-recuperation.md) · [R3 détaillé](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md) | SYS-04 / 08 / 10 / 11 |
| SYS-08 | [Armes, modules et statistiques](08-armes-armures-stats-modularite.md) · [Approfondissement R6](SYS08-ARMES-MODULES-USURE-RECUPERATION-R6-20261208.md) | SYS-09 / 14 / 17 |
| SYS-09 | [Économie et acquisition](09-economie-provenance-et-circulation.md) · [R3 détaillé](SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md) | SYS-05 / 08 / 10 / 11 |
| SYS-10 | [Montures et véhicules](10-montures-vehicules-cycle-de-vie.md) · [R5 détaillé](SYS10-MONTURES-VEHICULES-RECUPERATION-R5-20261208.md) | SYS-02 / 03 / 07 / 11 |
| SYS-11 | [Habitations et Clan Ships](11-habitations-bases-clan-ships-vie.md) · [R3 détaillé](SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md) | SYS-04 / 05 / 07 / 09 |
| SYS-12 | [Quêtes et ramifications](12-quetes-arcs-et-consequences-durables.md) · [R2 détaillé](SYS12-ARCS-CONSEQUENCES-R2-20261208.md) | SYS-01 / 04 / 06 / 16 / 18 |
| SYS-13 | [IA et écosystèmes](13-ia-ecosystemes-et-memoire.md) · [R2 détaillé](SYS13-ECOLOGIE-MEMOIRE-R2-20261208.md) | SYS-01 / 03 / 05 / 17 |
| SYS-14 | [THE PIT](14-the-pit-carriere-rituels-et-resultats.md) · [R4 détaillé](SYS14-CARRIERE-RIVALITES-RETOUR-R4-20261208.md) · [Opération R7](INT03-PIT-RIVALITE-MANDAT-RELEVE-R7-20261208.md) | SYS-07 / 08 / 15 / 18 |
| SYS-15 | [Rangs, rites et responsabilités](15-progression-rangs-rites-et-pouvoir.md) · [R4 détaillé](SYS15-RANGS-RITES-RESPONSABILITES-R4-20261208.md) | SYS-06 / 12 / 16 |
| SYS-16 | [Chronologie et héritiers](16-timeline-vivante-canon-et-heritage.md) · [R4 détaillé](SYS16-CHRONOLOGIE-DEPARTS-HERITIERS-R4-20261208.md) | SYS-04 / 06 / 12 / 15 |
| SYS-17 | [Furtivité, alarmes et poursuite](17-furtivite-suspicion-alarme-poursuite.md) · [R2 détaillé](SYS17-ALERTES-RECHERCHE-R2-20261208.md) | SYS-01 / 13 / 19 |
| SYS-18 | [Transitions et cinématiques](18-transitions-cinematiques-et-continuite.md) · [R5 détaillé](SYS18-TRANSITIONS-CINEMATIQUES-CONTINUITE-R5-20261208.md) | SYS-01–19 |
| SYS-19 | [Abordage et fins de mission](19-abordage-infiltration-sabotage-extraction.md) · [Approfondissement R6](SYS19-ABORDAGE-SABOTAGE-PRISE-EXTRACTION-R6-20261208.md) | SYS-02 / 07 / 08 / 17 / 18 |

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
