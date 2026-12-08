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
- **SYS-02 :** le carnet V159 (routes, incidents, 10 bases), l'exercice V87, l'option de contrôleur V87 et les passerelles vers l'abordage existent, mais le **cycle physique complet** de voyage ne l'est pas. [Audit détaillé R1](SYS02-VOYAGE-SPATIAL-CONTINUITE-R1-20261208.md), [76 QA](SYS02-MATRICE-QA-R1-20261208.csv), [36 incidents détaillés](SYS02-INCIDENTS-36-MATRICE-R2-20261208.csv) : priorités R1A identité/mapping → R1B départ/arrivée → R1C avarie/détour → R1D incidents → R1E secours/épaves → R1F chronologie → R1G art → R1H recette.
- **SYS-02 R1B (code en branche)** : [repli en route piloté](SYS02-REPLI-ROUTE-PILOTE-R1B-20261208.md) : retour segmenté avec correction latérale, crans de poussée/freinage et bilan distinct des arrivées. **Statut PARTIEL en PR #278**, tests ajoutés mais CI/navigateur à confirmer ; pas de décollage orbital physique. **R1C avarie/détour/réparation** est engagé : [première verticale intégrité de coque, stabilisation et balise](SYS02-AVARIES-COQUE-BATAILLE-R1C-20261208.md) ; les véritables modules endommagés, l'atelier spécialisé et le secours restent ouverts. [**R1D-M : kit payant au hangar et installation dans le trajet**](SYS02-ATELIER-KITS-REPARATION-R1D-20261208.md) est une verticale codée distincte du futur **R1D-I** (36 incidents physiques) ; ce kit est original, non certifié source film et non validé en navigateur.
- **SYS-02 R1E-A (code en branche)** : [triangulation radio SOS et réponse clanique sous preuve de trois recrues réellement postées](SYS02-CONSOLE-RADIO-SOS-R1E-A-20261208.md). Journal d'ordres rejoué et sauvegardé, sans navette ni personne déplacée ; tests/CI/navigateur encore à confirmer. **R1E-B (prototype codé en PR #278)** : [cotre original réservé pour 180 marques, équipage, carburant et aller-retour segmenté](SYS02-COTRE-SECOURS-SORTIE-R1E-B-20261208.md), sans extraction, sans remorquage et sans QA navigateur confirmée. **R1E-C1/D1 (prototypes codés, non certifiés)** : [pilotage 2D et sas procédural, 15 tests écrits](SYS02-PILOTAGE-SAS-TACTIQUE-R1E-C1-D1-20261208.md). **R1E-C2/D2/E–I à produire** : [navigation physique sur la carte, intérieur, triage, manifeste, épaves](SYS02-SECOURS-REMORQUAGE-EPAVES-R1E-20261208.md).
- **SYS-02 R1E — reprise (code testé localement)** : [retour guidé, journaux saturés, désarrimage et interactions avec les abordages](SYS02-RETOUR-SECOURS-REPRISE-R1E-20261208.md). Le retour conserve carburant, dégâts et identité ; les anciennes sorties bloquées restent reprenables. Les 17 nouveaux tests de modèle et d’intégration sont exécutés. Recette navigateur bloquée, aucune fusion ni publication établie par ce bilan.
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
