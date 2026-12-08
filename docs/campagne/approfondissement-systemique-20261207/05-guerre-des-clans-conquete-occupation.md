# SYS-05 — Guerres des clans — du casus belli à l'occupation

**Approfondissement R1 — 8 décembre 2026 :** [occupation, ravitaillement, garnisons et accords après bataille](SYS05-OCCUPATION-RAVITAILLEMENT-R1-20261208.md), avec préservation des captures historiques V1, quatre opérations originales et [12 recettes non exécutées](SYS05-SCENARIOS-R1-20261208.json). Voir les [contrats du lot parallèle](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md). Ce complément reste à implémenter.

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

**Opération transversale R7 — 8 décembre 2026 :** [parcours détaillé](INT02-POSTE-CONVOI-ABORDAGE-R7-20261208.md) développant un poste sous pression, un convoi adverse à intercepter, une issue d’abordage et une remise compatible avec le service. Huit moments jouables, trois approches, quatre issues et six tâches d’intégration appliquent les contrats des cycles ; ils restent à produire et ne remplacent aucun résultat natif ni mission historique. [Lot commun](LOT-PARALLELE-INTEGRATION-INT01-INT02-INT03-R7-20261208.md).

> **Périmètre et priorité.** Une bataille n'est qu'une phase d'une guerre. Il faut relier reconnaissance, ravitaillement, pertes, conquêtes, administration et revanche sur une carte cohérente.

**Sources et points de raccord à vérifier lors de l'implémentation :** [clanWarConquestStoreV1.ts](../../../app/game/systems/clanWarConquestStoreV1.ts) · [clanWarBattleModelV106.ts](../../../app/game/systems/clanWarBattleModelV106.ts) · [clanWarOperationsV115.ts](../../../app/game/systems/clanWarOperationsV115.ts) · [clan-war-30-planets-v146.md](../../../docs/clan-war-30-planets-v146.md). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. tension : revendications, ressources, affrontement initial, rupture d'accord ou intervention Enforcer
2. council : objectifs politiques, casus belli, alliances, neutralités, autorisation/conséquences
3. recon : éclaireurs, routes, garnisons, météo, objectifs économiques, points d'entrée et capacités ennemies
4. logistics : unités équipées, transport sur monde, convoyage, réserves, moral et entretien
5. deployment : ordre d'arrivée, infiltration / RTS / assaut latéral / raid ponctuel / siège
6. battle : objectifs locaux, combat, défenses, destructions d'infrastructures et renforts ; présence de héros réels
7. withdrawal : retraite organisée, récupération de blessés, prisonniers et matériel, perte des lignes de ravitaillement
8. victory : reddition, déroute, siège levé, accord conditionnel, contrôle local, pas un changement global instantané
9. occupation : nomination gouverneur, garnison, réparations, exploitation mesurée, accès des civils et défense des frontières
10. postwar : pacte, tribut, guérilla, révolte, reconstruction, succession et risque de revanche

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Distinguer frontières de régions, territoires administratifs, routes praticables et unités effectivement présentes sur le terrain.
- Les quatre modes de guerre partagent les mêmes identifiants de théâtre, unités, ressources, blessures et résultats ; pas de quintuplon de récompense.
- Convois utilisent une route, une capacité et une consommation ; un siège bloque réellement les réserves ennemies si la voie est tenue.
- Un ordre RTS utilise priorité, temps de décision, visibilité, formation et latence cohérents ; une unité ne se téléporte pas vers une cible.
- Un fort conquis sans garnison est contestable ; l'administration et la population ont des besoins et réactions propres.
- Des unités blessées ou perdues ne réapparaissent pas immédiatement intactes dans le roster.
- Les joueurs peuvent consacrer des forces au sauvetage plutôt qu'au butin, avec effets sur relations de clan.
- Bad Blood/Enforcer sont des structures distinctes du conflit militaire normal, suivant le dossier SYS-06.

## Résolutions, incidents et échecs

- **Issue :** Victoire tactique mais défaite stratégique : objectif pris, convoyage perdu, retrait forcé.
- **Issue :** Conquête et occupation réussies : drapeau/route/garnison changés, ressources accessibles à taux défendable.
- **Issue :** Traité : zones neutres, passage négocié, objets restitués, agressions proscrites tant que l'accord tient.
- **Issue :** Capitulation adverse : prisonniers, conditions d'honneur, risques de vengeance et fidélités variables.
- **Issue :** Échec : survivants à secourir, territoires perdus, coûts politiques et mission de reconquête ouverte.
- **Issue :** Garnison négligée : raids, désertions, approvisionnement difficile et bascule du contrôle.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- warId, theatreId, territoryIds, claimantClanIds, casusBelli, treatyClauses, diplomaticReputation.
- unitInstanceIds, wounds, supplies, ammunition, morale, convoyRoutes, siegePressure, occupationLoyalty.
- garrisonAssignments, infrastructureDamage, contestedFlags, capturedAssets, refugeeState, nextRaidTime.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Sprites par vraie unité ou rôle et gabarit, silhouettes d'escouade et animations d'ordre, déploiement, repli, blessure.
- Rendu RTS top-down/2.5D avec profondeur et contraintes de terrain, plus conversion fidèle de la même situation en mode latéral.
- HUD stratégique : état réel du ravitaillement, trajectoires, ordre, portée, moral, contrôle et temps de renfort.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Après un siège victorieux, un poste de lavage devient propriété du clan. Le joueur y stationne deux escouades. Le manque de ravitaillement provoque une révolte locale ; un convoi intercepté impose un choix entre détacher la garnison ou abandonner provisoirement la mine.

## Recettes de vérification / définition de fini

- [ ] **SYS-05-QA-01 :** Terminer une bataille dans un mode puis ouvrir un autre ne crédite pas de nouveau la même conquête.
- [ ] **SYS-05-QA-02 :** Un convoi détruit retire son chargement de l'économie et altère réellement l'approvisionnement local.
- [ ] **SYS-05-QA-03 :** Une garnison déplacée n'est plus disponible sur le théâtre d'origine.
- [ ] **SYS-05-QA-04 :** Perdre une forteresse puis recharger conserve adversaires, pertes, dégâts et contestations.
- [ ] **SYS-05-QA-05 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-05-QA-06 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
