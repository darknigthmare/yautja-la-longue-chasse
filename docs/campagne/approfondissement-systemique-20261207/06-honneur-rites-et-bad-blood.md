# SYS-06 — Honneur, rites, Bad Blood et justice des clans

**Approfondissement R1 — 8 décembre 2026 :** [faits, preuves, audiences, sanctions ciblées et réhabilitation](SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md), avec audit des écarts V147, quatre parcours originaux et [12 recettes non exécutées](SYS06-SCENARIOS-R1-20261208.json). Voir les [contrats du lot parallèle](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md). Ce complément reste à implémenter.

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

> **Périmètre et priorité.** Les valeurs Yautja sont des obligations rituelles et sociales contextualisées par le clan, pas une morale humaine générique ou un simple bonus « kill propre ».

**Sources et points de raccord à vérifier lors de l'implémentation :** [BIBLE_DE_CAMPAGNE.md](../../../docs/campagne/BIBLE_DE_CAMPAGNE.md) · [README.md](../../../docs/campagne/README.md) · [HOMEWORLD-CODEX-V64.md](../../../docs/HOMEWORLD-CODEX-V64.md) · [EliteRitesActionV1.tsx](../../../app/game/EliteRitesActionV1.tsx). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. observation : acte contextualisé, proie, rang, intention probable, témoins, preuve et coutume applicable
2. recognition : chasse ou service du clan reconnu selon rite et rapport
3. doubt : suspicion de violation ; rumeur distincte d'une preuve recevable
4. investigation : témoins, biomask, trophée, scènes et archives ; possibilité de contester les faits sans quête policière omniprésente
5. judgment : décision du chef / anciens / assemblée selon la coutume et la gravité
6. sanction : avertissement, compensation, duel, restriction de privilège, exil, traque Enforcer ou classement Bad Blood
7. redemption : épreuve, réparation, preuve nouvelle, grâce ou renoncement sans remise automatique
8. legacy : mémoire, réputation du clan, héritiers, relations et accès aux rites futurs

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Une proie « digne » dépend de la capacité, des circonstances, de la culture du clan et de la légitimité de l'affrontement ; cas explicitement traités par règles contextualisées.
- Ne pas décider qu'un mode furtif est déshonorant : l'intention, les cibles et les règles locales importent.
- Un masque, trophée ou enregistrement biomask peut fournir un indice ; aucun ne constitue à lui seul un jugement irrévocable sans contexte.
- Les rites Young Blood, Blooded, Elite, Elder et positions supérieures suivent les décisions L-01 à L-10 ; aucun ancien numéro ne ressuscite comme verrou.
- Distinguer crime envers le code, dette personnelle, rivalité de clan et délit contre une faction étrangère.
- Les représentants Enforcer doivent être une entité réelle (renseignement, déplacement, poursuite, dialogue, combat, éventuelle arrestation) et non un popup arbitraire.
- Le joueur conserve des voies de défense (témoignages, preuves, duel, rituel) ; les résultats graves demeurent possibles.
- La réputation est au moins multi-axes : honneur individuel, prestige du clan, confiance d'alliés, degré de recherche Enforcer, griefs étrangers.
- Les actions d'un compagnon peuvent engager ou non la responsabilité du chef selon contexte et consignes documentées.

## Résolutions, incidents et échecs

- **Issue :** Rite accompli : reconnaissance et privilèges après cérémonie, pas simple seuil d'expérience.
- **Issue :** Accusation infondée : effacement de la suspicion ou sanction du dénonciateur selon contexte.
- **Issue :** Faute mineure : compensation et conséquences relationnelles sans bannissement automatique.
- **Issue :** Bad Blood avéré : statut et persécution cohérents avec les rites, zones/équipements restreints.
- **Issue :** Réhabilitation : parcours long, conditions vérifiables et mémoire de la faute, pas bouton de remise à zéro.
- **Issue :** Divergence clanique : deux clans peuvent évaluer différemment un même acte sans contradiction de données.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- honorEventId, contextId, targetThreatClass, witnessIds, evidenceType, culturalRuleId, tribunalId.
- honorStandingByClan, reputationByFaction, trialStage, sanctionsActive, enforcerHeat, riteCertificates.
- redemptionTasks, appeals, dutyFlags, rankEligibility, chronicleRecord.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Cinématiques et animations de rite, jugement, offrande, tenue de rang et retrait d'insigne conformes à l'esthétique Yautja.
- Hall des anciens, mausolée de masques, tribunes de clan et dialogues de contestation avec expressions modulaires.
- HUD sans jauge morale manichéenne : dossiers contextualisés, traces de preuve, statuts sociaux et limitations.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Le joueur abat une cible pendant une opération militaire. Un rival invoque une chasse déshonorante ; les enregistrements révèlent le rôle réel de la cible. Un conseil tranche selon la coutume de son clan plutôt qu'une pénalité automatique sur le nombre de victimes.

## Recettes de vérification / définition de fini

- [ ] **SYS-06-QA-01 :** Une rumeur sans preuve ne lance pas immédiatement un ennemi Enforcer invincible.
- [ ] **SYS-06-QA-02 :** Un rite validé et sauvegardé ne se dévalide pas sur un changement de zone.
- [ ] **SYS-06-QA-03 :** Des actions similaires peuvent produire des verdicts différents si coutumes et rangs diffèrent, avec explication visible.
- [ ] **SYS-06-QA-04 :** Un Yautja reconnu Bad Blood ne conserve pas par erreur tous les privilèges du clan victime.
- [ ] **SYS-06-QA-05 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-06-QA-06 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
