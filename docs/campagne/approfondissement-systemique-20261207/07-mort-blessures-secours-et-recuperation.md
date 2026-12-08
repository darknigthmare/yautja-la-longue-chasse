# SYS-07 — Mort, blessures, évacuation et récupération

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

**Approfondissement R3 du 8 décembre :** [blessures, secours et récupération](SYS07-BLESSURES-SECOURS-RECUPERATION-R3-20261208.md), [quatre politiques de défaite/secours](SYS07-POLITIQUES-R3-20261208.json) et [12 recettes non exécutées](SYS07-SCENARIOS-R3-20261208.json). Les soins et portages situés existants gardent leurs règles ; le complément définit leurs frontières, l'admission et les suites sans mort universelle ni guérison à l'arrivée. [Raccords communs R3](LOT-PARALLELE-SYS07-SYS09-SYS11-R3-20261208.md).

> **Périmètre et priorité.** La défaite doit ouvrir un parcours compréhensible de blessure, secours, capture, récupération ou mort suivant le mode. Le jeu ne doit ni effacer gratuitement les conséquences ni devenir injouable.

**Sources et points de raccord à vérifier lors de l'implémentation :** [clanWarMedicalV92.ts](../../../app/game/systems/clanWarMedicalV92.ts) · [activeHuntSave.ts](../../../app/game/systems/activeHuntSave.ts) · [AVENANT_EXCEL_BIBLE_20261108.md](../../../docs/campagne/AVENANT_EXCEL_BIBLE_20261108.md) · [BIBLE_DE_CAMPAGNE.md](../../../docs/campagne/BIBLE_DE_CAMPAGNE.md). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. healthy : état prêt avec fatigue/effort, protections, composants d'armure et soutien médical disponible
2. wounded : blessure superficielle, sévère ou incapacitante selon l'impact, l'armure, l'espèce et l'anatomie ; réaction animée appropriée
3. downed : membre de l'équipe incapacitant ; fenêtre d'intervention déterministe et annoncée
4. triage : allié identifie saignement, brûlure, fracture, infection, perte d'énergie, contamination ou dysfonctionnement mécanique
5. stabilized : prodiguer soin d'urgence, bandage, médicament, réparation synthétique/implant ou mise en sécurité
6. evacuation : portage, traîneau, navette, monture, civière ou repli sous le feu avec vrai poids/capacité
7. recovery : soins à bord, médecine de clan, atelier cybernétique, convalescence, remplacement d'armure et autorisation de reprendre
8. capture : détention, retrait d'équipement, interrogation ou demande de rançon, déclencheur d'une mission de secours
9. confirmedDeath : conclusion irréversible seulement dans les modes et situations explicitement prévus
10. memorial : archives, rituels, biens, succession, lignées et objectifs de vengeance si pertinents

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Distinguer défaite du joueur, défaite d'un compagnon, destruction d'un véhicule et mort canonique d'un personnage connu.
- Les états sévères ne s'appliquent pas identiquement à une partie principale accessible, un duel The PIT, une mission clanique ou un mode permadeath optionnel.
- Les dégâts persistants sont interprétés par des contraintes crédibles : mouvement, portée, visée, posture, vitesse de grimpe, résistance et équipement adapté.
- Prothèse cybernétique : fabrication/acquisition, compatibilité de gabarit, entretien, calibration, animations et capacités ; ne pas réduire cela à une recoloration.
- Une blessure grave doit être visible, annoncée, soignable/contournable selon règles et sauvegardée ; éviter les handicaps cachés permanents.
- L'IA cherche un abri pour soigner, choisit un porteur ou appelle une navette ; pas de médecin omniscient à portée infinie.
- Toute récupération du corps ou des armes nécessite une localisation, un acteur, du temps et une traversée réelle du terrain.
- Les modes non létaux/entraînement ne tuent pas automatiquement un personnage à la fin de sa barre de vie.
- Si tous les acteurs sont à terre, proposer une issue déterministe (échec de mission, sauvetage narratif déjà justifié, recharge choisie) sans succès fictif.
- Sauvegardes anciennes sans blessures persistantes migrées vers un état sain par défaut, pas vers des blessures inventées.

## Résolutions, incidents et échecs

- **Issue :** Blessure évacuée : récupération effective, temps/ressources, aptitude provisoirement réduite et souvenir de l'événement.
- **Issue :** Compagnon capturé : mission SYS-04 et SYS-12 de sauvetage, conséquences si le délai expire.
- **Issue :** Prothèse adaptée : nouvel équipement enregistré, montage, animation, coût et revue visuelle.
- **Issue :** Corps perdu : objet/armure récupérable via mission, ou perte définitive justifiée selon difficulté.
- **Issue :** Défaite en duel de THE PIT : issue du match, classement et blessure régie par le mode sans décès automatique.
- **Issue :** Mort canonique d'un personnage d'époque : archivage et successeur distinct, sans résurrection jouable.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- actorId, woundIds, severity, bodyPart, treatment, prognosis, prosthesisPartIds, recoveryProgress.
- lastKnownLocation, downedTimer, captorId, emergencyBeaconId, rescueMissionId, cargoWithBody.
- modeDefeatPolicy, deathConfirmedAt, inheritanceDisposition, memorialId, lootRecoveryFlags.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Sprites par gabarit de blessure, mise à genoux, portage, traction, immobilisation, cyber-bras/jambe et masque fissuré.
- SFX de respiration, alarmes vitales biomask, scanner de triage, instruments et mouvements mécaniques des implants.
- HUD donnant la partie touchée, symptômes, urgence et solutions ; distinguer risque imminent de temps de repos.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Au fond d'une mine, un compagnon perd l'usage de son bras. Le joueur doit le stabiliser, désigner un porteur, ouvrir une porte d'entretien, évacuer sous pression, puis débloquer soins et rééducation/prothèse à bord.

## Recettes de vérification / définition de fini

- [ ] **SYS-07-QA-01 :** Un compagnon blessé et affecté en mission ne peut pas être simultanément affiché intact à sa résidence.
- [ ] **SYS-07-QA-02 :** Un joueur en difficulté normale retrouve une voie de sortie après perte d'arme, sans boucle fatale.
- [ ] **SYS-07-QA-03 :** Recharger pendant une évacuation ne duplique pas le corps et ne supprime pas le portage.
- [ ] **SYS-07-QA-04 :** Une prothèse remplace seulement les pivots correspondants et les attaques restent alignées.
- [ ] **SYS-07-QA-05 :** Aucune mort définitive de personnage connu ne peut contredire sa date d'événement en mode principal.
- [ ] **SYS-07-QA-06 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-07-QA-07 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
