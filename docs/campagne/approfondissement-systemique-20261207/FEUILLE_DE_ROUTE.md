# Feuille de route — développement parallèle et raccords des cycles

**Statut : plan de travail, non preuve de réalisation.** Respecter la [bible principale](../BIBLE_DE_CAMPAGNE.md) et le [guide de développement](../../GAMEDEV_AGENT_GUIDE.md). Chaque lot passe par audit source → contrat de données → vertical slice → conséquences → production artistique → tests ; les étiquettes P0–P3 de la fiche sont des niveaux de lot, pas une promesse de date.

## Décision du 8 décembre — trois chantiers en parallèle

La demande actuelle remplace l'obligation de parcourir les systèmes strictement un après l'autre. Le [lot parallèle R1](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md) approfondit **SYS-03, SYS-05 et SYS-06** pendant que SYS-01, SYS-02, SYS-19 et l'écosystème de personnalisation conservent leurs travaux. Les numéros ci-dessous sont des identifiants stables, pas des verrous séquentiels.

Chaque chantier dispose de 12 tâches identifiées dans le [suivi commun](SUIVI-PRODUCTION-PARALLELE-R1-20261208.csv). Les premières boucles locales peuvent avancer ensemble ; les transferts de stock, acteurs, droits et preuves exigent ensuite les vrais propriétaires de sauvegarde. Les [six recettes de raccord](SCENARIOS-INTERSYSTEMES-R1-20261208.json) s'ajoutent aux 36 recettes propres aux trois chapitres. Toutes restent à exécuter.

## Avant toute nouvelle boucle : fondations communes

**Septième passe parallèle — opérations d’intégration :** [INT-01, INT-02 et INT-03](LOT-PARALLELE-INTEGRATION-INT01-INT02-INT03-R7-20261208.md) relient les cycles par trois parcours : grotte à trois niveaux avec secours et retour chargé ; interception/abordage puis remise à un poste ; duels du PIT, responsabilité et relève. Les premiers verrous sont situés dans les callers : résultat régional fermé avant écriture, combat piloté distinct de la clôture V15 de route, résultat narratif PIT distinct des statistiques historiques. Les [18 tâches de raccord](SUIVI-PRODUCTION-PARALLELE-R7-20261208.csv) dépendent des travaux système existants ; le [cumul de 246](SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv) les conserve intégralement. Qualifier propriétaire, moyens et résultat récupérable avant d’admettre la nouvelle opération, puis produire la traversée et ses issues partielles.

**Sixième passe parallèle :** [SYS-01, SYS-04, SYS-08 et SYS-19](LOT-PARALLELE-SYS01-SYS04-SYS08-SYS19-R6-20261208.md) relient chasse, groupe, équipement et abordage. Premières tranches : un prélèvement interrompu puis reçu ; un compagnon préparé puis réellement revenu ou recherché ; une pièce montée, perdue et récupérée ; un objectif d’abordage avec sortie et garde durable. Le [suivi R6](SUIVI-PRODUCTION-PARALLELE-R6-20261208.csv) ajoute 48 tâches au [cumul de 228](SUIVI-PRODUCTION-PARALLELE-CUMUL-R6-20261208.csv). Les [19 dossiers sont approfondis](COUVERTURE-19-SYSTEMES-R6-20261208.csv) ; leurs boucles nouvelles restent à produire. La capture Réserve V2, les contrats de loyauté, les récupérations d’armes et le retour V14 sont des acquis de branches à réconcilier, avec leurs propriétaires et preuves propres.

**Cinquième passe parallèle :** [SYS-02, SYS-10 et SYS-18](LOT-PARALLELE-SYS02-SYS10-SYS18-R5-20261208.md) relient départ, trajet chargé et reprise. Premières tranches : un manifeste avec réception partielle ; un individu ou engin avec stationnement et récupération ; un passage entre deux scènes avec refus d’écriture et réponse de chargement obsolète. Le [suivi R5](SUIVI-PRODUCTION-PARALLELE-R5-20261208.csv) ajoute 36 tâches au [cumul de 180](SUIVI-PRODUCTION-PARALLELE-CUMUL-R5-20261208.csv). Les secours E/F2, la sellerie V19 et l’archive V14 restent des raccords de leurs branches ; la métrique du corps chargé et le propriétaire de sauvegarde sont à qualifier avant d’étendre un trajet.

**Quatrième passe parallèle :** [SYS-14, SYS-15 et SYS-16](LOT-PARALLELE-SYS14-SYS15-SYS16-R4-20261208.md) relient carrière, reconnaissance et passage des époques. Premières tranches : résultat natif du PIT et conséquence de carrière ; dossier rituel et mandat ; commande chronologique avec préavis puis départ confirmé. Le [suivi R4](SUIVI-PRODUCTION-PARALLELE-R4-20261208.csv) ajoute 36 tâches au [cumul de 144](SUIVI-PRODUCTION-PARALLELE-CUMUL-R4-20261208.csv). Les rites, ellipses, préavis et archives déjà présents restent les points de raccord de leurs propriétaires.

**Troisième passe parallèle :** [SYS-07, SYS-09 et SYS-11](LOT-PARALLELE-SYS07-SYS09-SYS11-R3-20261208.md) développent ensemble le retour du blessé, la circulation des biens et le fonctionnement du lieu d'accueil. Les premières tranches portent sur un patient avec admission, un lot avec transformation/livraison partielle et un service avec spécialiste/panne/réouverture. Le [suivi R3](SUIVI-PRODUCTION-PARALLELE-R3-20261208.csv) ajoute 36 tâches au [cumul de 108](SUIVI-PRODUCTION-PARALLELE-CUMUL-R3-20261208.csv). Les soins, transports et équipements déjà avancés dans les branches voisines restent des raccords à réconcilier, avec leurs preuves propres.

Le [lot R2](LOT-PARALLELE-SYS12-SYS13-SYS17-R2-20261208.md) ouvre simultanément **SYS-12, SYS-13 et SYS-17**. Les trois premières boucles sont : un arc à issue partielle avec remise mandatée ; un groupe suivi entre habitats avec mémoire locale ; un témoin relié à deux cellules et une réserve finie. Le [suivi R2](SUIVI-PRODUCTION-PARALLELE-R2-20261208.csv) fixe leurs 36 travaux et le [suivi cumulé](SUIVI-PRODUCTION-PARALLELE-CUMUL-R2-20261208.csv) conserve les 36 travaux R1. Les [six recettes communes R2](SCENARIOS-INTERSYSTEMES-R2-20261208.json) contrôlent leurs raccords ; elles restent à exécuter.

Les numéros de système n'imposent aucun nouveau verrou séquentiel. Les équipes peuvent produire les contrats et boucles locales ensemble ; elles ne déclarent l'intégration qu'après raccord aux vrais propriétaires d'acteurs, de forces, de sauvegardes et de preuves. Le [triage des 19 fiches](COUVERTURE-19-SYSTEMES-R2-20261208.csv) distingue les approfondissements présents, les chantiers voisins observés et les besoins restant à auditer.

- **SOC-01** : identifier le propriétaire exact des sauvegardes et journal d'effets dans les systèmes existants (ne pas ouvrir un save parallèle).
- **SOC-02** : mesurer la continuité de toutes les sorties de mission (du lieu final au retour) et définir des ancrages d'extraction cohérents.
- **SOC-03** : standardiser les IDs de personnages, véhicules, équipements, équipages, faction, période et carte ; respecter les versions historiques.
- **SOC-04** : travailler avec des états explicites et reçus idempotents ; test de double récompense et de réimport.
- **SOC-05** : une seule grille de statut (conçu/données/partiel/intégré/testé/art/livré) par lot ; pas de certification 1:1 implicite.

## Registre détaillé — garder les dépendances pendant le travail parallèle

| Ordre | Parcours vertical prioritaire | Dépendances à maintenir | Premier test de bout en bout |
| --- | --- | --- | --- |
| SYS-01 | Pister, neutraliser ou perdre, prélever, porter, rentrer et présenter | SYS-13, 17, 18 | Une proie fuit une région puis sa piste demeure |
| SYS-02 | Prévol → transit → incident → atterrissage → retour | SYS-08, 09, 16, 18 | Détour + réparation + reprise sans duplication |
| SYS-03 | Explorer une grotte à plusieurs niveaux, affronter une crue et extraire | SYS-10, 13, 18 | Aller-retour et voie de secours persistants |
| SYS-04 | Recruter, partir en loyauté, subir une capture, secourir ou perdre | SYS-07, 12, 16 | Un compagnon physiquement unique à chaque étape |
| SYS-05 | Préparer armée, siège, retraite, occuper et défendre | SYS-07, 09, 11 | Pénurie annoncée, services limités et choix de relève/repli, sans révolte automatique |
| SYS-06 | Prouver acte, audience, jugement, sanction ou réhabilitation | SYS-01, 12, 15 | Rumeur seule ne déclenche pas la chasse Enforcer |
| SYS-07 | Blessure, stabilisation, portage, soins, convalescence | SYS-04, 08, 11 | Changement d'instance pendant évacuation |
| SYS-08 | Obtenir un module, le monter, l'utiliser, le casser et réparer | SYS-07, 09, 14 | L'arme segmentée reste alignée et unique |
| SYS-09 | Prélever, stocker, négocier, fabriquer, consommer, approvisionner | SYS-05, 08, 11 | Transaction sauvegardée sans double retrait |
| SYS-10 | Monter, explorer, perdre, retrouver et embarquer | SYS-02, 03, 07 | L'engin non chargé reste sur sa planète |
| SYS-11 | Affecter un habitant, attaquer la base, endommager, reconstruire | SYS-04, 05, 09 | Service bloqué tant que la pièce n'est pas réparée |
| SYS-12 | Quête de biomask multi-étapes, cible qui fuit, remise et épilogue | SYS-01, 04, 06, 16 | Les conséquences survivent au retour de mission |
| SYS-13 | Faune et escouade utilisent perception, mémoire et adaptation | SYS-01, 03, 17 | IA sans connaissance de position cachée |
| SYS-14 | Entrée The PIT, match, verdict, vestiaire et reprise de carrière | SYS-07, 08, 15 | Aucune prime double après redémarrage |
| SYS-15 | Acquérir les preuves, réussir le rite et devenir responsable | SYS-06, 12, 16 | Rites ne s'activent pas au simple seuil XP |
| SYS-16 | Recruter à la bonne époque, départ, héritier et archive | SYS-04, 12, 15 | Le héros n'est pas dupliqué après sa période |
| SYS-17 | Infiltration, suspicion, alarme, fuite, recherches différées | SYS-13, 19 | Radios coupées limitent l'alerte partagée |
| SYS-18 | Transition du dernier geste au retour de l'équipe | Tous les SYS | Un coffre/trophée non chargé ne traverse pas |
| SYS-19 | Approcher, infiltrer ou assaillir, saboter, fuir, désamarrer et voir l'explosion | SYS-02, 07, 17, 18 | Chrono, extraction réelle et cinématique conditionnelle |

Les dépendances ne sont pas des verrous absolus : une petite vertical slice peut utiliser des données simulées **explicitement marquées comme telles**, puis ne passe à « intégré » qu'après raccord au véritable système propriétaire.

## Point de reprise audité — 8 décembre 2026

- **SYS-01 :** plusieurs lots de code R1–R5A sont fusionnés (repli, mémoire, fuite de certaines proies et terrain régional conservé). **R5B/R6** demeurent nécessaires pour transfert de proies entre régions et planètes : pas de faux achèvement.
- **SYS-02 :** cycle physique complet toujours partiel. [Audit R1](SYS02-VOYAGE-SPATIAL-CONTINUITE-R1-20261208.md), [130 scénarios QA](SYS02-MATRICE-QA-R1-20261208.csv), [36 incidents détaillés](SYS02-INCIDENTS-36-MATRICE-R2-20261208.csv). Les propriétaires V159/V87/V89 restent conservés.
- **SYS-02 R1B/C/D-M :** repli, avaries constatées et kits payants sont codés. Le lot courant corrige la conservation du SOS après réparation et vérifie les reçus de la même coque. Le parcours du véritable atelier et les modules physiques restent à compléter.
- **SYS-02 R1E-A/B/C1/D1 :** radio, cotre, pilotage tactique, sas et retour guidé sont codés. Le lot précédent rapporte **204 tests locaux** et **8 groupes Chromium dans un harness de production isolé**. [Bilan historique et limites](SYS02-CONTINUITE-REPRISE-VALIDATION-R1E-20261208.md). Le refus de stockage et le contexte d’abordage en attente sont injectés dans ce harness ; il ne s’agit pas d’un parcours intégral de GameClient.
- **SYS-02 R1E-F1 :** [intervention intérieure, escorte et embarquement réversible](SYS02-INTERVENTION-EMBARQUEMENT-REVERSIBLE-R1E-F1-20261208.md). Suture Noire et le chasseur conservent leurs positions dans le journal ; les portes vérifient le groupe et le retour guidé termine le repli avant fermeture. La réservation retire les trois spécialistes des services et affectations incompatibles. Les preuves consolidées du lot sont séparées des résultats historiques du cockpit.
- **SYS-02 R1E-E :** [passage physique du joueur et réception durable au clan](SYS02-TRANSFERT-JOUEUR-RECEPTION-CLAN-R1E-E-20261208.md), publié dans `729b3694`, conservé dans l’intégration. Les services du clan restent accessibles, la coque demeure au SOS. Ses preuves de 345 tests et 20 groupes Chromium sont historiques ; elles ne certifient pas seules la fusion suivante.
- **SYS-02 R1E-F2 :** [transport du chasseur, accueil au clan et retour à sa coque](SYS02-TRANSPORT-PASSAGER-ACCUEIL-R1E-F2-20261208.md), tranche partielle ajoutée après F1. La préparation coûte 180 marques supplémentaires avant départ et comprend une recharge unique au clan ; le retour déjà payé reste possible à solde nul. Le joueur parcourt les salles réelles du clan et consulte ses dossiers, avec un checkpoint de salle distinct de la coque personnelle restée sur sa route. Les trois spécialistes demeurent occupés jusqu’à la dépose du joueur et au dernier retour vide. Preuves historiques de la révision intégrée : **429 tests / 33 fichiers, dont 19 F2**, typage global, lint56 et **25 groupes Chromium** (F2 5 + E 8 + F1 4 + cockpit 8). Le bilan F2 rattache les preuves au commit source `71908f81` et distingue les bancs isolés du GameClient complet, sans réattribuer les chiffres historiques F1 ou E.
- **SYS-02 R1E-H :** [retour vers la coque après réception durable E](SYS02-RETOUR-COQUE-APRES-RECEPTION-R1E-H-20261208.md), codé dans un journal distinct sous V159. Cette nouvelle expédition coûte **180 marques sur le solde courant**, exige une coque personnelle à **plus de 0 %** et trois spécialistes disponibles, et reprend le même cotre avec son intégrité conservée. Le joueur marche du clan au cotre, rejoint le même SOS et traverse vers sa coque ; la route personnelle reprend seulement après le retour du cotre vide. Le journal E reste conservé. H ne transforme pas une ancienne réception E en contrat anticipé F2 et ne finance pas un départ à solde insuffisant. Les preuves et limites du lot courant sont regroupées dans son bilan lié.
- **SYS-02 prochaines verticales :** traiter les coques à 0 %, le remorquage et les épaves visitables ; étendre la réception à d’autres personnes réellement présentes, à leurs blessures et aux transferts matériels. H permet de rejoindre une coque récupérable sans déplacer celle-ci ; les trajets F2 et H n’accordent aucun soin, fret ou réparation implicite. L’horloge partagée, les ressources physiques et la production artistique restent à intégrer. SYS-02 global reste partiel. PR #278 conservée en brouillon ; CI distante et déploiement à vérifier sur le SHA publié, séparément des résultats locaux et des bancs de composants.
- **SYS-19 :** les prolongements de sabotage/évacuation de la PR #270 sont encore en brouillon au moment de ce point de reprise ; leur existence en branche ne suffit pas à valider un voyage sur main.

**Important :** documenter un manque et ouvrir une PR de bible ne qualifient ni les assets 1:1, ni une sauvegarde migrée, ni un parcours navigateur.

## Découpage en livraisons vérifiables

### Lot A — Boucles individuelles de campagne (SYS-01, 02, 03)

- Réutiliser chasse, navigation et exploration existantes sans renuméroter 68 missions ; introduire vraie sortie, traces persistantes et incidents.
- Preuve : test de simulation + scénario navigateur documenté + rechargement du même état au bon lieu.
- Non inclus par défaut : nouveaux assets 1:1 ou expansion complète de toutes les planètes.

### Lot B — Vie d'équipe, culture et survie (SYS-04, 06, 07, 15, 16)

- Synchroniser chronologie, rang, honorabilité, disponibilité et blessures ; un acteur a une seule instance et un destin explicable.
- Preuve : héros recruté puis retiré à la période correcte, compagnie soignée, sanction et rite enregistrés séparément.

### Lot C — Production, économie et territoire (SYS-05, 08, 09, 10, 11)

- Relier objets physiques, atelier, hangar, cargaison, guerre, garnisons et blessures.
- Preuve : ressources de conquête alimentent un chantier ; destruction d'un convoi se reflète dans prix, réparation et défense.

### Lot D — Réactivité du monde et arcs (SYS-12, 13, 17)

- Événements d'enquête biomask + IA et recherche contextualisée ; rester centré sur chasse, combat et culture Yautja.
- Approfondissement R2 : [arcs](SYS12-ARCS-CONSEQUENCES-R2-20261208.md), [écologie](SYS13-ECOLOGIE-MEMOIRE-R2-20261208.md) et [alertes](SYS17-ALERTES-RECHERCHE-R2-20261208.md). Commencer les trois boucles en parallèle, avec progression suspendue, population sans double compte et message daté réellement transmis.
- Conserver la différence entre résultat de mission et épilogue, individu suivi et population anonyme, observation locale et connaissance partagée. Une alarme mobilise une force existante ; une reprise ne régénère pas la cible de quête.
- Preuve : un adversaire échappé ou alerte différée déclenche un événement plus tard sans refaire le même PNJ.

### Lot E — Modes et raccords cinématiques (SYS-14, 18, 19)

- Relier carrière The PIT, trajet physique de retour, abordage à issues multiples et cinématiques d'explosion.
- Preuve : un sabotage sous chrono ne termine la mission qu'après extraction et conséquences persistantes.

## Porte de sortie de chaque lot

1. **Source** : diff du code de référence, décisions datées de la bible et inventaire précis des manquants.
2. **Données** : modèle d'état, provenance et migration ; test de reprise ancienne sauvegarde.
3. **Gameplay** : enchaînement réel et au moins réussite, échec et interruption.
4. **Rendu** : HUD, collisions, animations des acteurs et props prouvés à l'échelle.
5. **Audio** : SFX/VFX raccordés ou explicitement absents, parcours possible son coupé.
6. **Validation** : unitaires, intégration, navigateur réel, performances et art (séparément).
7. **Publication** : PR, SHAs, tests/limites ; preuve de fusion distincte de preuve de déploiement.

## Suivi des manquants

La page Dev d'inventaire sprites demandée ailleurs doit pouvoir ingérer les états : manquant → concept → découpé → animé → intégré → testé → validé art, **par partie, orientation, frame et source**. Les dossiers de ce lot constituent des exigences, pas des fichiers d'image à compter comme livrés.
