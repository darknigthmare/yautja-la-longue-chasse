# SYS-19 — Abordage — infiltration, sabotage, extraction et destruction

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

**Approfondissement R6 — 8 décembre 2026 :** [Abordage, sabotage, prise et extraction](SYS19-ABORDAGE-SABOTAGE-PRISE-EXTRACTION-R6-20261208.md). Quatre parcours originaux et douze travaux développent objectif, preuve et personne, portage partagé, sortie réelle, propriété de la coque et retour distinct du service. Les [recettes SYS-19](SYS19-SCENARIOS-R6-20261208.json) et les [raccords communs](LOT-PARALLELE-SYS01-SYS04-SYS08-SYS19-R6-20261208.md) restent à exécuter. Cette extension documentaire conserve les livraisons natives et branches voisines à leurs révisions épinglées ; elle ne les déclare pas nouvellement implémentées.

> **Périmètre et priorité.** L'exemple fondateur : un abordage ne s'arrête pas lorsque l'objectif intérieur est coché ; l'équipage doit récupérer sa cargaison, retrouver le sas, rejoindre son navire et s'échapper, ou capturer le bâtiment.

**Sources et points de raccord à vérifier lors de l'implémentation :** [ShipBoardingV1.tsx](../../../app/game/ShipBoardingV1.tsx) · [shipBoardingV1.ts](../../../app/game/systems/shipBoardingV1.ts) · [SpaceTravelBoardingHandoffV1.tsx](../../../app/game/SpaceTravelBoardingHandoffV1.tsx) · [ship-level-design-v21.md](../../../docs/ship-level-design-v21.md). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. scan : identifier classe du vaisseau, équipage, faction, signatures, ponts, cargo, alerte et méthodes d'entrée
2. intercept : camouflage/route de rapprochement, leurre, assaut, neutralisation de propulsion, abordage ou accostage légitime
3. dock : sas, grappin, navette, brèche ou écoutille ; emplacement physique d'extraction enregistré
4. infiltrate / assault : reconnaissance, patrouilles, cibles, otages, renforts, communications, alarmes et combat
5. objectives : tuer/capturer une proie, récupérer crâne/données/équipement, secourir un allié ou neutraliser un système
6. endChoice : extraction intacte, pillage, capture du vaisseau, désarmement, sabotage, destruction ou changement d'objectif
7. sabotage : choix entre surcharge réacteur, charges physiques, coupe du refroidissement, dépressurisation contrôlée, sabotage retardé
8. countdown : chronomètre calculé sur taille/classe/dégâts et chemin de fuite valide, alarmes, évacuations, portes instables
9. escape : retour jouable via ponts visités, ascenseurs, coursives, zones en feu, ennemis paniqués et obstacles émergents
10. undock : sas, validation des passagers et cargo, fermeture, recul du vaisseau et décollage avec poursuite possible
11. blast : cinématique de destruction conditionnelle, distance de sécurité et risque de débris ; ou prise de contrôle si capture
12. debrief : résultats, morts, trophées, dommages, réputation, droit de prise, épave et carte spatiale persistante

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Furtif : entrer par sas faible signature, neutraliser capteurs, éviter témoins, vol de données intactes, sabotage retardé ; la faction peut ignorer l'agresseur.
- Frontal : brèche spectaculaire, état d'alerte généralisé, barricades, renforts, fuites d'équipage, dégâts et risques de poursuite.
- Hybride : passage immédiat de furtif à frontal sans recharger un niveau ni changer la mission ; conserver données de détection.
- Objectifs divergents : le joueur peut abandonner le sabotage pour sauvegarder les compagnons, terminer sans violence ou revendiquer le navire.
- Un crâne sur le tableau de chasse exige capture/mise à mort/prélèvement cohérent ; un vaisseau détruit ne crédite pas les trophées restés à bord.
- Distinguer alerte locale, secteur, pont et vaisseau ; les transmissions coupées limitent propagation, pas le bruit physique.
- Choisir le chronomètre après une validation de trajet de fuite : temps de base lié aux ponts, au nombre de portes et aux dangers, modulé par difficulté et préparation.
- Les portes bloquées/ascenseurs hors service exigent une solution ou route de secours préparée, pas de soft-lock lors de la fuite.
- Les équipiers restent des entités persistantes ; un compagnon resté à l'objectif peut être perdu, capturé ou secouru selon délai.
- Le saboté peut couper moteur, provoquer une dérive, destruction partielle ou explosion selon technologie ; effets dimensionnés au type de coque.
- Un navire capturé a propriétaire, équipage minimal, réparations, exigences de remorquage et zone de stationnement ; pas de cadeau immédiat si inutilisable.
- Une station non mobile peut nécessiter évacuation par navette et produire une épave durable ou radiation de zone ; pas de « décollage » de la station.
- Tout débrief attend le retour ou la perte de l'équipe, sauf mission explicitement résolue à distance.

## Résolutions, incidents et échecs

- **Issue :** Extraction furtive normale : rapport discret, caches intacts, faction potentiellement ignorante de l'identité.
- **Issue :** Sabotage retardé : départ avant déclenchement, explosion à distance ou lorsque le joueur est encore à portée selon vitesse réelle.
- **Issue :** Sabotage avec compte à rebours : fuite réussie, désamarrage puis cinématique de déflagration modulée.
- **Issue :** Fuite trop lente : explosion avant désamarrage ; perte probable, voie de secours uniquement préexistante et réussie.
- **Issue :** Abordage frontal : évasion sous feu, possibilité de poursuite et représailles contre clan identifié.
- **Issue :** Capture : équipement et architecture du navire conservés, mais réparations et équipage requis pour l'exploiter.
- **Issue :** Pillage partiel : cargo effectivement transféré, ressources laissées derrière détruites ou perdues.
- **Issue :** Mission échouée : récupération de survivants, épave, alerte de faction et traces du navire en carte interstellaire.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- boardingMissionId, targetShipInstanceId, targetShipClass, attackMode, detectedAt, witnessLedger, crewCasualties.
- interiorDeckGraph, entryAirlockId, returnRoute, objectiveEvidence, sabotageMechanism, countdownRemaining.
- ownShipDockedId, crewBoardedIds, cargoTransferredIds, explosionState, salvageWreckId, diplomacyConsequences.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Intérieurs multi-ponts calibrés par classes, ascenseurs, systèmes de réacteur, quais, postes de sécurité, zones de cargo et boutons interactifs.
- Déploiement grappin/brèche, infiltration camouflée, dégagement de fumée, sirènes, tremblements, étincelles, incendie, sas, moteurs, explosion en plusieurs phases.
- Cinématiques d'approche, retour au sas, séparation des navires, accélération d'évasion et destruction externe avec débris ; sprites 2D à échelle et source identifiables.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Un Yautja aborde furtivement un cargo ; il vole la base de données des prises puis neutralise le refroidissement du réacteur. Le compteur commence lorsqu'il confirme le sabotage. Il traverse trois ponts, ramasse son partenaire blessé, atteint le sas, ferme la trappe et décolle. Le navire explose au loin tandis qu'une escadrille ennemie cherche une signature. Les trophées restés sur place sont perdus.

## Recettes de vérification / définition de fini

- [ ] **SYS-19-QA-01 :** Terminer les objectifs ne peut pas créditer immédiatement le débrief avant retour au sas.
- [ ] **SYS-19-QA-02 :** Fuite sous chrono exige un trajet praticable à chaque phase ; portes et ascenseurs réagissent aux avaries sans enfermer le joueur arbitrairement.
- [ ] **SYS-19-QA-03 :** Passer de furtif à frontal conserve caméras détruites, patrouilles neutralisées, preuves, victimes et identifications.
- [ ] **SYS-19-QA-04 :** Un compagnon non embarqué à T=0 n'est pas automatiquement sauvé dans la cinématique.
- [ ] **SYS-19-QA-05 :** La cinématique de destruction ne joue pas si le navire est capturé ou si le sabotage a été annulé.
- [ ] **SYS-19-QA-06 :** Les marchandises laissées sur la cible au moment de l'explosion ne sont pas ajoutées à l'inventaire.
- [ ] **SYS-19-QA-07 :** L'épave apparaît au bon secteur, une fois, avec faction et conséquence persistantes.
- [ ] **SYS-19-QA-08 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-19-QA-09 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.

---

## Avenant de réalisation — abordage V4, PR #270 (7 décembre 2026)

Cette fiche était une **conception détaillée** au moment de sa création.
Un premier parcours interactif est maintenant développé sur la branche
`feature/ship-boarding-sabotage-escape-v2-20261207`, mais **la PR reste en
brouillon**, et cette section n'atteste ni la réussite CI ni une sortie publique.

### Étapes réellement raccordées dans le code

| SYS-19 | Réalisation actuellement présente | Preuve de code / réserve |
|---|---|---|
| scan / intercept | Rencontres identifiées et abordage offensif/défensif depuis la route ; combat spatial piloté séparé selon l'entrée | `spaceTravelBoardingV1.ts`, `clanShipSpaceBattleV1.ts` |
| dock / infiltrate / assault | `HuntCanvas` génère des ponts authentiques au seed de classe, avec accès furtif ou frontal ; l'IA relève ses propres alertes | `ShipBoardingV1.tsx`, `shipBoardingV1.ts` |
| objectives / endChoice | Objectifs de chasse, honneur préexistant ; décision de laisser, revendiquer, saboter ou se retirer | Pas de propriété de flotte ni de prisonnier inventé |
| sabotage | Retour à la console des machines/passerelle et interaction maintenue pour armer ; annulation possible **uniquement avant** armement | `shipBoardingResolutionV2.ts` |
| countdown / escape | Compteur après armement, trois modes, avaries locales (vide, feu, cryogénie), vannes, portes, tourelles, survivants issus du combat aller | Moteur de retour dédié : pas encore la physique complète de `HuntCanvas` |
| undock | Verrouiller le sas sous interaction, égaliser la pression, puis propulser réellement le vaisseau hors de la distance de sécurité | Le timer continue pendant les deux dernières étapes |
| blast / debrief | Sorts distincts : détruit, intact, prise déclarée, perte ou retrait ; vignette CSS/SFX provisoire et journal de voyage | Aucune cinématique de franchise certifiée 1:1 |
| save / resume | Un point V4 pour le contact exact, sauvegardé dès le début du retour, renouvelé périodiquement, restauré depuis la carte | `shipBoardingResumeV4.ts`, `GameClient.tsx`; combat initial non restauré par cette clé |

### Matrice de décisions et conséquences

| Situation | Mécanique attendue | Contrôle ajouté |
|---|---|---|
| Chasse gagnée, coque laissée intacte | Retour complet, sas pressurisé, séparation, rapport de coque épargnée | Pas de dégâts de réacteur ni de propriété attribuée |
| Chasse gagnée, prise revendiquée | Retour complet et déclaration au clan | Le navire reste **non pilotable** tant qu'aucun remorquage/équipage n'est implémenté |
| Surcharge du réacteur | Se rendre à la console, l'armer, fuir à travers ponts et compartiments dépressurisés | Pas de timer avant armement ; risque de vide + sas + rayon d'explosion |
| Charges physiques | Même armement, risque d'incendie sur le retour | Temporisation différente, possibilité de confiner le danger |
| Sabotage différé | Armement plus long, plus de temps de fuite, refroidissement cryogénique endommagé | Pas de destruction reportée avant l'action réelle |
| Sabotage annulé avant armement | Conserver position et progression, retour avec coque intacte | Pas d'explosion fictive, aucun reroll des gardes |
| Retraite avant objectif | Retour depuis le **vrai x** de la chasse, sans victoire ni butin supplémentaire | Route et position des survivants reportées du moteur d'aller |
| Fermeture sans finir le retour | Reprise au bon contact / bon voyage depuis le dernier état écrit | Import owner-bound, refus d'un pont raccourci, abandon explicite possible |
| Explosion au sas ou avant la distance de sécurité | Échec réel, non crédité en victoire | Le verrouillage et la poussée consomment encore du temps |

### Contrats d'honneur et limites non simulées

Le camouflage n'est **pas** considéré comme déshonorant en soi.
Aucun trophée n'est octroyé pour repousser à nouveau un combattant
déjà présent pendant l'aller, ni pour détruire une coque.
Les captifs, les civils, les passagers, les acolytes et les soutes
ne doivent pas être présumés sauvés, morts ou récupérés en l'absence
d'entités de jeu et de reçus physiques. Une prise déclarée n'est pas
une acquisition effective : il manque ses droits de transfert,
son équipage, son état mécanique et sa logistique.

### Priorités pour atteindre SYS-19 complet

1. **Moteur physique unifié** : traversée retour dans une vraie instance
   de `HuntCanvas`, portes et ascenseurs, collisions, IA survivantes,
   détresses, états de coque et évacuation sans double ennemi.
2. **Passagers, acolytes et prisonniers** : présence vérifiée à l'aller,
   regroupement au sas, blessures et choix de départ qui les attend,
   les abandonne ou tente de les sauver, avec conséquences durables.
3. **Fret et droits de prise** : objets réellement pris et transportés,
   inventaire à capacité limitée, remorquage et réception au clan,
   épave visitable seulement après scène de création authentique.
4. **Visuels et sons** : sas à pièces animées, équipement du joueur
   aligné, coursives de classe, réacteur, vannes, équipages et
   explosion externe multi-étages en pixels validés, référence par
   référence, sans déclarer 1:1 un blocage CSS.
5. **QA intégration** : exécuter les tests de `ship-boarding-v1`,
   `ship-boarding-resolution-v2`, `ship-boarding-journal-v2`,
   `ship-boarding-resume-v4`, `space-travel-boarding-v1` et
   `hunt-physical-retreat-v1`, puis parcours PC/manette/mobile,
   reprise après rechargement et déploiement.

**État de preuve :** les tests déterministes de moteur pur ont déjà été
exercés sur 300 combinaisons synthétiques, mais **aucune réussite globale
TypeScript, CI ou navigateur n'est affirmée**. Le suivi le plus précis
reste `docs/ship-boarding-v2-lifecycle-20261207.md` et
`production/ship-boarding-v2-20261207/manifest.json`.
