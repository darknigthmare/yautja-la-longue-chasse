# Feuille de route — intégration séquentielle des cycles

**Statut : plan de travail, non preuve de réalisation.** Respecter la [bible principale](../BIBLE_DE_CAMPAGNE.md) et le [guide de développement](../../GAMEDEV_AGENT_GUIDE.md). Chaque lot passe par audit source → contrat de données → vertical slice → conséquences → production artistique → tests ; les étiquettes P0–P3 de la fiche sont des niveaux de lot, pas une promesse de date.

## Avant toute nouvelle boucle : fondations communes

- **SOC-01** : identifier le propriétaire exact des sauvegardes et journal d'effets dans les systèmes existants (ne pas ouvrir un save parallèle).
- **SOC-02** : mesurer la continuité de toutes les sorties de mission (du lieu final au retour) et définir des ancrages d'extraction cohérents.
- **SOC-03** : standardiser les IDs de personnages, véhicules, équipements, équipages, faction, période et carte ; respecter les versions historiques.
- **SOC-04** : travailler avec des états explicites et reçus idempotents ; test de double récompense et de réimport.
- **SOC-05** : une seule grille de statut (conçu/données/partiel/intégré/testé/art/livré) par lot ; pas de certification 1:1 implicite.

## Ordre détaillé — traiter un cycle après l'autre, sans prétendre qu'ils sont indépendants

| Ordre | Parcours vertical prioritaire | Dépendances à maintenir | Premier test de bout en bout |
| --- | --- | --- | --- |
| SYS-01 | Pister, neutraliser ou perdre, prélever, porter, rentrer et présenter | SYS-13, 17, 18 | Une proie fuit une région puis sa piste demeure |
| SYS-02 | Prévol → transit → incident → atterrissage → retour | SYS-08, 09, 16, 18 | Détour + réparation + reprise sans duplication |
| SYS-03 | Explorer une grotte à plusieurs niveaux, affronter une crue et extraire | SYS-10, 13, 18 | Aller-retour et voie de secours persistants |
| SYS-04 | Recruter, partir en loyauté, subir une capture, secourir ou perdre | SYS-07, 12, 16 | Un compagnon physiquement unique à chaque étape |
| SYS-05 | Préparer armée, siège, retraite, occuper et défendre | SYS-07, 09, 11 | Un territoire sans ravitaillement se révolte |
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
