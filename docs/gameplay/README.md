# Production gameplay — Recrutements, fidélité, équipements et propriétés

## V29 — Préparation du départ depuis le briefing

- **[Parcours, compatibilité et recette V29](preparation-depart-compagnons-v29.md)** : corrige l’impasse des résidents soignés puis mis en réserve, auxquels le briefing proposait des commandes legacy refusées ou aucune étape pour préparer leur quartier.
- **[Projection commune](../../app/game/systems/companionDepartureV29.ts)** : lit les vrais droits d’embarquement, le recrutement, les soins, les accords, les quartiers et la coque. Préserve les anciennes triades et l’inscription d’une alcôve déjà payée ; aucun nouveau registre ni paiement implicite.
- **[Briefing](../../app/game/InsertionPlanPanel.tsx)**, **[fiche](../../app/game/CompanionResidencePanel.tsx)** et **[session](../../app/game/GameClient.tsx)** : même motif et prochaine étape ; navigation vers les véritables contrôles du Clan Ship pour approcher, amarrer, embarquer, annuler ou désamarrer avant de changer de coque. Les transactions restent soumises aux gardes de session et au writer confirmé.
- **[11 cas de projection](../../tests/companion-departure-v29.test.mjs)**, **[8 cas de composants](../../tests/companion-departure-view-v29.test.mjs)** et **[11 cas de session](../../tests/companion-departure-session-v29.test.mjs)** : 30 cas nouveaux ; avec le socle V28, **242 tests réussis dans 17 suites**, aucun échec ni test ignoré. Les 20 tests de session ont été rejoués après le raccord des véritables commandes d’amarrage. Typegen, typage strict et lint réussis ; contrôles distants à lire sur le SHA publié.
- **[Recette QA reproductible](../../scripts/qa-companion-departure-v29.mjs)** : exports synthétiques préparés avec les réducteurs, le writer et le parseur natifs. Le menu déployé V28 a été inspecté, mais le navigateur a planté pendant la tentative d’import ; le parcours jusqu’au réaménagement puis au briefing reste **non validé en navigateur**.
- **État historique de la livraison V29 :** la PR #285 était maintenue en brouillon et les travaux de #269 et #279 restaient à réconcilier. Ce relevé de branche ne décrit pas les fusions ultérieures.

## V25 — Dhar’sek et le choix d’un instructeur réel

- **[Contrat des mentors V25](acolytes-mentors-clan-v25.md)** : Dhar’sek « Balafre de Cendre » rejoint Lance-Fendue après son accord du Clan Ship et son installation gérée sur la coque du cadet. Un poste historique seul ne suffit pas.
- **[Identités et conseils](../../app/game/systems/cadetMentorsV25.ts)**, **[choix au cercle](../../app/game/CompanionResidencePanel.tsx)** : deux mentors pour les mêmes exercices V24, conseils par phase, portrait propre et comptes rendus attribués à l’instructeur réservé ; les doctrines et récompenses restent inchangées.
- **[Réservation et compatibilité](../../app/game/systems/companionResidence.ts)** : une nouvelle séance par cercle, un seul cadet par mentor, anciennes séances textuelles conservées, interruption pendant une opération et annulation après transfert/réserve/suspension. Le rite Elder V168 reste un parcours du joueur.
- **Validation locale :** 153 tests Node réussis ; quatre combinaisons cadet/mentor jouées dans Chromium, tactile, pause, refus d’écriture et rechargement vérifiés. [Recette, captures et portée exacte](acolytes-mentors-clan-v25.md#vérification-du-lot) conservées dans le dépôt ; la CI, la fusion et la publication restent distinctes.

## V24 — Lance-Fendue et exercices mobiles des deux cadets

- **[Livraison et contrat V24](acolytes-mentorat-arene-v24.md)** : mentor recruté, installé sur la coque et disponible ; une seule séance à la fois, présence déplacée de l’alcôve au cercle.
- **[Moteur des exercices](../../app/game/systems/cadetSparringV24.ts)** et **[arène jouable](../../app/game/CadetSparringArenaV24.tsx)** : piste, scan avec ligne de vue, collisions et escorte pour Saar-Kesh ; parades temporisées, passage du partenaire et fermeture du sas pour Vrakh-Sen.
- **[Sauvegarde propriétaire](../../app/game/systems/companionResidence.ts)** : même preuve V22 que les choix V23, relecture des entrées avant réussite, ancienne séance compatible, arrêt sans récompense après transfert/suspension, annulation récupérable depuis un poste réel.
- **Validation locale :** 145 tests Node réussis sur sept suites, TypeScript global et ESLint réussis ; détails et limites de navigateur et CI dans le document de livraison. La fusion et la production restent distinctes de ces résultats.

## V23 — Exercices tactiques des acolytes au cercle physique

- **[Bible des exercices et doctrines V23](acolytes-entrainement-tactique-v23.md)** : Saar-Kesh pisteur et Vrakh-Sen garde possèdent chacun trois situations de simulation distinctes, le mentor Blooded joueur, une preuve de chasse et de vraies stations sur la coque occupée.
- **[Scripts de simulation et règles](../../app/game/systems/companionTrainingV23.ts)** et **[transaction sauvegardée](../../app/game/systems/companionResidence.ts)** : accord, chambre installée, choix vérifiés, annulation non payante, preuve V22 unique et fatigue 30/60, récupérée uniquement par extraction vivante.
- **[Atelier de quartier](../../app/game/CompanionResidencePanel.tsx)** : défis de poste et état par cadet ; [combat réel](../../app/game/systems/huntInsertion.ts) : spécialiste pisteur suivant à 220 au lieu de 205, défenseur tenant un couloir à sélection 115 au lieu de 100 et frappe bornée à 108.
- **[Mission et HUD](../../app/game/HuntCanvas.tsx)**, **[catalogue en lecture seule](../../app/game/systems/acquisitionProgressionV1.ts)** : doctrine figée à l'entrée de chasse, stats de source non transmises aux héros historiques.
- **[Tests](../../tests/companion-residence.test.mjs)**, [**CI V23–V24**](../../.github/workflows/yautja-cadet-training-v23.yml) et [**suivi V23/V24**](plan-production-ecosysteme-v1.csv) : les erreurs de syntaxe V22 et de reçu terminé V23 sont corrigées dans le lot V24. Les anciennes situations textuelles restent disponibles à côté de l’exercice mobile. Les nouvelles animations de duel et les sprites 1:1 restent à produire.

## V24 — Remorque articulée, collision et intégrité de rapatriement

- **[Bible V24 et contrôle des limites](remorquage-articule-v24.md)** : les droits Yautja de récupération V23 sont inchangés ; la pièce transporte toujours une carcasse **ordinaire originale sans propriétaire**, jamais le bien d’un héros connu ou d’un clan allié.
- **[Géométrie et collisions indépendantes](../../app/game/systems/mobility/towRigV24.ts)** : angle de remorque persisté, attelage arrière, emprise 2D orientée, collisions SAT avec obstacle, murs et convois, baisse d’intégrité lors de contacts violents.
- **[Simulation native](../../app/game/systems/mobility/course.ts)** : une remorque de 150 kg se déplace avec lacet limité à **1,35 rad/s**, ralentit vitesse/accélération/braquage/freinage et bloque le rapatriement si l'attelage est endommagé sous **35 %** ; les anciennes courses sans ce champ facultatif restent lisibles.
- **[Piste et HUD](../../app/game/MobilityDrivingYard.tsx)** : remorque visuelle réellement articulée séparément du porteur, gabarit plus long, affichage de l'intégrité, raccord au même état que le collisionneur. **[Reçu](../../app/game/systems/mobility/derelictRecoveryV23.ts)** : intégrité du retour facultativement sauvegardée et contrôlée, sans produire de véhicule avant l'expertise payée.
- **[Tests du moteur et de la compatibilité](../../tests/mobility-articulated-tow-v24.test.mjs)** et [CI V20–V24](../../.github/workflows/yautja-vehicle-livery-v20.yml) : sept scénarios supplémentaires ; pas de déclaration de CI verte, de fusion ou de recette navigateur avant preuve.
- **Reste à produire** : sprites modulaires 1:1, roues et suspensions, attache/détache détaillé, cinématiques maître des Forges, environnement libre multi-niveaux et convois/Clan Ship pouvant porter de véritables épaves.


## V23 — Rapatriement d'une carcasse entière sous droit de clan

- **[Bible complète, lore et statut V23](rapatriement-carcase-yautja-v23.md)** : **source vs invention** clairement séparées, une carcasse de moto ordinaire fictionnelle et sans ayant droit connu. Ni véhicule de film, ni propriété d'un Yautja vivant, ni droit universel du Codex.
- **[Mandat et reçu V23](../../app/game/systems/mobility/derelictRecoveryV23.ts)** : maître des Forges original, preuve de trophée déjà exposée, rang Blooded, 100 points d'honneur, statut judiciaire non exilé/Bad Blood, permissions enregistrées sans récompense gratuite.
- **[Moteur physique de sortie](../../app/game/systems/mobility/course.ts)** et **[registre natif](../../app/game/systems/mobility/ledger.ts)** : seul le **Trophy Carrier personnel** peut remorquer la carcasse complète de **150 kg** sur un attelage **extérieur** (transport récupéré plus long que le porteur), après les balises, arrimage, retour et déchargement. Le moteur applique une réduction de vitesse, accélération, braquage et freinage sous remorque. Un mauvais trajet ne donne aucune coque ; la collision de remorque articulée et ses sprites 1:1 restent à faire.
- **[Forges](../../app/game/MobilityGarage.tsx)** : après le retour, le joueur **choisit** de restituer l'objet au clan sans propriété/Marques/XP, ou de réimmatriculer à titre personnel contre **210 Marques**, état **20 %**, énergie **5 %**, modules à zéro. Réparation et recharge indépendantes.
- **[Registre d'instances](../../app/game/systems/mobility/chassisV21.ts)**, **[inventaire](../../app/game/systems/ownershipRegistryV1.ts)** et **[statistiques](../../app/game/systems/acquisitionProgressionV1.ts)** : engin V23 avec ID physique, provenance, usure et équipements propres, partageant le plafond V21 et le vrai moteur de conduite.
- **[Tests du clan, du droit, des sorties et des restaurations](../../tests/mobility-derelict-clan-v23.test.mjs)** et [CI V20–V23](../../.github/workflows/yautja-vehicle-livery-v20.yml) : validation GitHub/build/navigateur à confirmer sur SHA stable, sans déclarer les sprites 1:1 terminés.
- **Restent à produire :** sprites réels de carcasse 1:1 (corps, réacteurs, plaques, sangles, porteur), montages cinématiques, site du monde natal raccordé à la grande carte, missions multi-régions, IA de récupérateurs et garages de Clan Ship.


## V28 — Soins et rapatriement aux postes de bord

- **[Parcours, sauvegarde et recette V28](soins-rapatriement-compagnons-v28.md)** : les soins proposés depuis la fiche d'un blessé sont désormais confirmés au poste médical de son véritable navire. Le briefing indique le service à rejoindre ; le paiement exige sa présence physique.
- **[Transaction de résidence](../../app/game/systems/companionResidence.ts)** : rapatriement de 60 marques vers `recovering`, puis soins de 20 marques vers `ready`. Propriétaire, révision, stade attendu, accords, coque, mission et observation sont relus avant le débit. Le writer habituel enregistre le solde, le roster et la révision ensemble.
- **[Fiche et commandes](../../app/game/CompanionResidencePanel.tsx)**, **[patients](../../app/game/CompanionQuartersScene.tsx)** : prix, solde, destination et refus affichés ; les réservistes et anciennes triades peuvent recevoir une admission temporaire au clan sans obtenir d'alcôve ni changer d'affectation. La galerie montre cinq patients par page. Les anciens postes du clan restent indisponibles pendant leur convalescence.
- **[Tests du service](../../tests/companion-recovery-v28.test.mjs)**, **[composants](../../tests/companion-recovery-view-v28.test.mjs)** et **[session native](../../tests/companion-recovery-session-v28.test.mjs)** : commandes réelles, SSR et callbacks de `GameClient`, erreurs de stockage et rapprochement d'une écriture non confirmée. Ces preuves ne constituent pas une partie navigateur.
- **Qualification locale :** 212 tests réussis dans 14 suites, typage strict du projet complet, lint de 21 fichiers et contrôle du workflow. La recette navigateur reste ouverte ; les résultats distants doivent être vérifiés sur le SHA publié.
- **Intégration :** même branche de travail que V27, PR #285 conservée en brouillon. Les exercices de #269 et l'atelier/durabilité de #279 restent à réconcilier avant fusion ; leurs nouvelles réservations ne sont pas déclarées intégrées ici.

## V27.3 — Mêlée des compagnons : passage physique et diagnostic de frappe

- **[Bible des armes portées V27](equipement-combat-armes-compagnons-v27.md)** : portée/stance et slots d'armes existantes, distinction des créations originales, des personnages de films et des héritiers, production d'animations et pièces 1:1 toujours ouverte.
- **[Source Loadout et portée](../../app/game/systems/companionCloseCombatV27.ts)** : combistick physique 146 unités, wristblades 108, défense rapprochée d'appoint 108 si le kit ne déclare aucune des deux. Choix dynamique Suivre/Couvrir contre Tenir/Regrouper/Extraction ; **aucun nouveau canon, disc, masque ou arme signature créé**.
- **[Combat d'escorte V27.3](../../app/game/systems/huntInsertion.ts)** et **[HuntCanvas](../../app/game/HuntCanvas.tsx)** : une même évaluation choisit la frappe autorisée et explique son attente dans le panneau. Le joueur et les compagnons bloquent le couloir ; une cible alternative dégagée reste prioritaire sur un refus. Le plafond V26.1 et le cooldown normal s'appliquent au coup réellement accepté.
- **[Repositionnement physique](../../app/game/systems/companionMeleeRepositionV27.ts)** : en Suivre, recherche bornée d'un recul puis d'un saut dégagé au sol. Le trajet utilise les collisions du moteur ; un obstacle ou un passage dangereux peut le refuser. Les autres ordres gardent leur objectif.
- **[Fiche d'allié dans les quartiers](../../app/game/CompanionResidencePanel.tsx)** : PV, frappe, cadence et source des deux postures, sans mutation de l'inventaire ni faux accès aux équipements historiques.
- **[Tests de combat](../../tests/companion-close-combat-v27.test.mjs)**, **[déplacements](../../tests/companion-melee-reposition-v27.test.mjs)**, **[projection et quartiers](../../tests/companion-close-combat-view-v27.test.mjs)** et [**CI V27**](../../.github/workflows/yautja-companion-melee-kit-v27.yml) : 35 profils, 350 combinaisons de projection, portée, couverts, corps alliés, cible alternative, diagnostic et progression vérifiée. Les résultats d'exécution et les limites sont consignés dans la bible V27.
- **[Recette navigateur](../../scripts/qa-companion-melee-browser-v27.mjs)** : composant de chasse réel, commandes pointeur/clavier et rencontres préparées. Compilation effectuée ; **exécution navigateur bloquée par l'absence de Chromium**, sans validation visuelle revendiquée. Branche non fusionnée.


## V26 — Loyauté personnelle réellement branchée à la maîtrise terrain sans bonus cumulatif

- **[Bible complète de réconciliation V26](reconciliation-maitrise-terrain-loyaute-v26.md)** : sources V22 (maîtrise de terrain 1–50), V1/V23 (six chasses personnelles, XP de coopération et serment), plafonnement V25.1 : max(terrain 0–4, loyauté 0–3) + serment réel 0/2 = **6 dégâts au maximum**, jamais +9.
- **[Pont V26.1 de gameplay source-aware](../../app/game/systems/companionLoyaltyMasteryBridgeV26.ts)** : **une seule projection certifiée de combat** renvoie la maîtrise V22 des vrais membres originaux **même sans arc de loyauté**, plus la maîtrise V26 et le serment des seuls compagnons ayant débriefé leurs six quêtes. Elle lit le vrai SaveGame, les XP, la coque/alcôve, les deux passagers, la disponibilité, les leases de mission et les échéances historiques ; GameClient ne transmet plus les reçus de maîtrise bruts au combat.
- **[Départ en mission](../../app/game/GameClient.tsx)**, **[combat et HUD](../../app/game/HuntCanvas.tsx)**, **[salles du clan](../../app/game/CompanionResidencePanel.tsx)** : photographie V22/V26 au lancement, bonus de technique plafonné par la vraie simulation de frappe, affichage distinct des XP de terrain, de loyauté et du serment.
- **[Tests du vrai cycle](../../tests/companion-loyalty-mastery-bridge-v26.test.mjs)** et [**CI V26**](../../.github/workflows/yautja-companion-loyalty-v26.yml) : recrutement réel de Saar-Kesh, six contrats/débriefs, sauvegardes, anti-fraude, cohérence du roster, dégâts du moteur et sorties historiques. **Code poussé, CI/QA sur SHA final à confirmer ; pas de fusion ni publication.**
- **À ne pas fusionner brut :** ancienne PR #281 (pré-V22) ajouterait une deuxième fois son bonus de loyauté ; ce pont en reprend le comportement sans écraser les travaux de #279 et #282 ni inventer d'assets 1:1.


## V25 — Couverture, regroupement et extraction de la triade, ordres tactiques physiques

- **[Contrat de plafonnement V25.1](../../app/game/systems/companionCombatBalanceV251.ts)** : les gains de maîtrise terrain V22 et de loyauté V23 prennent le **meilleur** niveau de dégâts (≤+4) plutôt que de s'ajouter ; serment réel +2 séparé, total maximum +6. Le moteur actuel conserve sa puissance V22 ; la PR #281 doit encore être réconciliée avant que sa source V23 soit effectivement raccordée.

- **[Bible des cinq postures et recette V25](triade-ordres-tactiques-physiques-v25.md)** : Suivre, Tenir, Couvrir, Regrouper, Extraction. Le garde passe devant le joueur ; le partenaire en regroupement revient derrière sans engager des patrouilles sans attaque ; l'extraction exige de rejoindre la balise **à pied** avant le vrai embarquement.
- **[Règles de formation sans état fictif](../../app/game/systems/huntTacticalOrdersV25.ts)** et **[simulation réelle](../../app/game/systems/huntInsertion.ts)** : collisions, obstacles, cadence, fatigue/soins, hostiles réels, line-of-sight et reprise des ordres en checkpoint. Aucun droit de propriété, XP, rang ou statistique offert.
- **[Commandes dans la chasse](../../app/game/HuntCanvas.tsx)** : trois boutons individuels supplémentaires, statuts et refus explicites hors de la phase extraction ; Suivre/Tenir/Stabiliser/Abandon préexistants inchangés.
- **[Tests du vrai moteur](../../tests/hunt-insertion.test.mjs)** et [**CI V25**](../../.github/workflows/yautja-triad-tactics-v25.yml) : trajectoire devant/derrière, ennemis, checkpoint, tentatives de téléportation et sas. **Code poussé en branche séparée ; CI et QA navigateur du SHA final à confirmer.**
- **À réconcilier avant fusion :** la maîtrise V22 du jeu et la loyauté V23 de la PR #281 ne doivent pas cumuler accidentellement leurs propres bonus de dégâts. La V25 ne change aucun de ces calculs.


## V22 — Ravin des épaves et refonte d'une pièce récupérée

- **[Bible des épaves V22](recuperation-epaves-ravin-v22.md)** : véritable sortie de récupération au ravin périphérique avec deux balises avant arrimage de 25 kg, troisième balise, retour au sas et remise du véhicule. Un vieux morceau de blindage est récupéré, **pas une seconde moto**, et les images 1:1 de ce contenu sont toujours à produire.
- **[Route et chargement](../../app/game/systems/mobility/course.ts)**, **[reçu d'épave et validation](../../app/game/systems/mobility/wreckSalvageV22.ts)**, **[réducteur natif](../../app/game/systems/mobility/ledger.ts)** : une archive par campagne après sortie réellement réussie, avec identité du trajet, masse, révisions et provenance ; échecs/remorquages sans butin.
- **[Piste et assemblage visible](../../app/game/MobilityDrivingYard.tsx)**, **[garage/refonte](../../app/game/MobilityGarage.tsx)** : poste physique réel et moto personnelle préparée (≥65 % état, ≥70 % énergie), choix du châssis destinataire, coût de refonte **35 Marques**, armure **+1 niveau (plafond 3)**, aucune réparation ni copie de véhicule gratuite.
- **[Registre](../../app/game/systems/ownershipRegistryV1.ts)** et **[statistiques](../../app/game/systems/acquisitionProgressionV1.ts)** : l'origine du module reste liée au véritable exemplaire renforcé ; le moteur de conduite calcule ensuite les performances normales de l'armure.
- **[Tests du ravin](../../tests/mobility-wreck-salvage-v22.test.mjs)** et **[CI mobilité](../../.github/workflows/yautja-vehicle-livery-v20.yml)** : code/tests déposés, validation GitHub au dernier SHA à vérifier, pas de prétention à une recette web ou à un art canon certifié.
- **Reste à livrer :** récupération de carcasses entières dans les régions libres, démontage/animation 1:1, transport par cargo ou Clan Ship, ateliers nomades, économie des pièces et événements climatiques de récupération.


## V22 — XP, niveaux et techniques de terrain des compagnons Yautja

- **[Bible complète de maîtrise V22](compagnons-maitrise-terrain-v22.md)** : 1–50, XP calculés à partir de vrais reçus d'extraction vivante, paliers 5/15/20/30/40/45 ; identité physique originale, exclusions historiques et plafonds.
- **[Moteur de progression](../../app/game/systems/companionMasteryV22.ts)** et [**résidence / règlement de mission**](../../app/game/systems/companionResidence.ts) : `masteryV22` facultatif, source originale validée, mission réellement liée, identité d'extraction, anti-doublon et sauvegarde sans compteur arbitraire.
- **[Combat d'escorte](../../app/game/systems/huntInsertion.ts)** et [chasse active](../../app/game/HuntCanvas.tsx)** : bonus de maîtrise individuel de 0 à 4 dégâts et cadence ×0,94 maximum, indépendants du bonus de loyauté ; photographie du bon acteur à l'entrée de mission.
- **[Fiche d'allié](../../app/game/CompanionResidencePanel.tsx)** et [catalogue d'acquisition](../../app/game/systems/acquisitionProgressionV1.ts)** : XP et palier réellement enregistrés sans promouvoir un Young Blood au rang social Elite.
- **[Tests](../../tests/companion-residence.test.mjs)**, [simulation de combat](../../tests/hunt-insertion.test.mjs)** et [CI dédiée](../../.github/workflows/yautja-companion-mastery-v22.yml)** : code enregistré dans la PR #269, validation CI du SHA courant nécessaire avant fusion. **Ni sprites 1:1, ni nouvelles cartes de loyauté, ni déploiement Vercel ne sont certifiés.**

## V21 — Tenues cosmétiques personnelles des compagnons Yautja originaux

- **[Bible des tenues individuelles V21](compagnons-tenues-individuelles-v21.md)** : les quatre réglages de dreadlocks, pigments et visée du rig existant sont maintenant reliés au **registre de résidence** et à une station physiquement présente, avec contrôle du recrutement, de la coque et de la disponibilité de l'allié.
- **[Transaction et compatibilité](../../app/game/systems/companionResidence.ts)** : `wardrobesV21` optionnel par individu, `equip-wardrobe` révisé et validé, sauvegarde non destructive et identités filmiques verrouillées. Pas de transfert d'arme, de rang ou de bonus de combat.
- **[Éditeur à bord](../../app/game/CompanionResidencePanel.tsx)**, **[avatars des quartiers/soins](../../app/game/CompanionQuartersScene.tsx)** et **[chasse réelle](../../app/game/HuntCanvas.tsx)** : aperçus et silhouettes du compagnon concernés ; la chasse fige la tenue à son démarrage.
- **[Tests](../../tests/companion-residence.test.mjs)** : autorisation du bon atelier, pièces film interdites, achat/recrutement distincts, conservation de l'apparence et intégrité des sauvegardes. **Code poussé sur la PR #269 ; CI du dernier SHA, intégration navigateur, 1:1, fusion et déploiement non certifiés.**

## V24.1 — PHG : formes réelles, teintes, peintures et compatibilités séparées

- **[Rapprochement de 20 références PHG](../../app/game/systems/biomaskSourceReconciliationV241.ts)** depuis les sources officielles déjà recensées : 3 géométries, 8 teintes, 6 warpaints, 3 contraintes de compatibilité. **Ni 20 nouveaux biomasks ni 20 assets certifiés**.
- **[Inventaire Dev enrichi](../../app/dev/biomask-production-v24.tsx)** : catégorie, fiche/source PHG, étude originale V132 liée, résultat de rapprochement et action artistique attendue ; aucune acquisition gratuite.
- **[Tests](../../tests/biomask-customization-audit-v24.test.mjs)** et [**CI avec checkout sparse des masques réels**](../../.github/workflows/biomask-source-audit-v24.yml) : preuves attendues sur le SHA définitif, **toujours sans clôturer les 46 masques annoncés manquants**.


## V24 — Biomasks : 33 identités sélectionnables, fichiers physiques et usage par les héros

- **[Bible des biomasks V24](reconciliation-biomasks-asset-audit-v24.md)** : 14 références V62, 11 coques de clan conservées et partagées, 7 concepts originaux V133, un Elder original ; rapprochement à faire avec le signalement antérieur de **46 manquants**, non supprimé.
- **[Catalogue source-aware](../../app/game/systems/biomaskProductionV24.ts)** : identifiants réels de MASK_OPTIONS, liens aux presets de HUNTER_PRESETS, provenance et chemins candidats, 0 file/rig/silhouette certifié par la seule présence d'une fiche.
- **[Script d'audit réel des fichiers](../../scripts/audit-biomask-customization-v24.mjs)** : existence publique, fichiers PNG/WebP, dimensions, alpha et SHA-256 ; distingue manquant, invalide et accessible sans inventer de fidélité artistique.
- **[Interface Dev](../../app/dev/biomask-production-v24.tsx)** : recherche, filtres, coques partagées, liens de presets et bouton volontaire pour tester les HEAD HTTP des chemins, sans confondre HTTP avec pixel 1:1.
- **[Tests](../../tests/biomask-customization-audit-v24.test.mjs)** et [CI + rapport JSON](../../.github/workflows/biomask-source-audit-v24.yml) : validation à confirmer sur SHA définitif, branche empilée non fusionnée et non publiée.


## V23 — Maîtrise de combat réelle des compagnons à partir des chasses de loyauté

- **[Bible V23 et recette de gameplay](compagnons-maitrise-combat-loyaute-v23.md)** : 2, 4 ou 6 vrais débriefs + seuils d'XP issus de reçus validés → bonus d'attaque +1 / +2 / +3 dans la chasse ; ne remplace ni rang, ni identité, ni les +2 d'un serment pledged déjà présent.
- **[Projection de campagne](../../app/game/systems/companionCooperationCombatV23.ts)** : sélection de la vraie triade, coque/alcôve, accord, disponibilité, validité des chasses et fenêtre temporelle. Aucun second compteur d'XP ni sauvegarde créée.
- **[Caps combat légères](../../app/game/systems/companionCooperationMathV23.ts)** et **[frappe dans la vraie simulation](../../app/game/systems/huntInsertion.ts)** : seules les attaques réellement déclenchées reçoivent le bonus ; pas de PV changés ni de manipulation des checkpoints.
- **[HuntCanvas](../../app/game/HuntCanvas.tsx), [GameClient](../../app/game/GameClient.tsx) et [quartiers](../../app/game/CompanionResidencePanel.tsx)** : préparation avant mission, statistiques figées pendant la chasse et lecture des débriefs confirmés.
- **[Tests](../../tests/companion-cooperation-combat-v23.test.mjs)** et [CI](../../.github/workflows/companion-cooperation-v23.yml) : cycle d'acquisition réel, six chasses/choix, fraude, indépendance, combat et régressions. **QA du SHA final en attente, PR non fusionnée.**


## V22 — Registre de production des sprites modulaires et animations 1:1 (huit domaines)

- **[Bible de production V22](personnalisation-art-registre-production-v22.md)** : 8 domaines (Acolytes, compagnons, chiens, montures, véhicules, vaisseaux personnels, Clan Ship, maisons), provenance, morphotypes, vues, pièces séparées, gestes, critères de certification 1:1 et recette.
- **[File de tâches source-aware](../../app/game/systems/customizationAssetQueueV22.ts)** : dérivée des vrais registres d'acteurs et de biens ; tickets déterministes, priorités P0/P1/P2, 0 propriété ou recrue accordée, 0 sprite nouveau certifié.
- **[Inventaire Dev et export CSV](../../app/dev/customization-production-v22.tsx)** : filtres catégorie/étape/statut/recherche, 120 cartes visibles pour éviter le surcharge UI, export intégral du filtre pour lots de production.
- **[Contrôles V22](../../tests/customization-asset-queue-v22.test.mjs)** : stabilité/identifiants, couverture des 8 catégories, vues G/D/dos/face/démasqué, 6 calibrages des Yautja connus et compatibilité avec les précédents registres.
- **Statut :** code en PR de développement stackée, **non fusionnée et non publiée** ; aucun atlas, sprite, animation ou certification artistique 1:1 n'est déclaré créé. Les tests de CI restent à vérifier sur le SHA définitif, tout comme l'intégration V21 parallèle.


## V21 — Plusieurs châssis physiques d'un même véhicule

- **[Bible multi-châssis V21](garage-multi-chassis-v21.md)** : achat réel d'un exemplaire supplémentaire pour les **machines effectivement vendues** aux Forges, trois exemplaires maximum par modèle, cinquante au total ; ancien modèle V1 conservé sans migration destructive.
- **[Registre physique V21](../../app/game/systems/mobility/chassisV21.ts)** et **[transactions natives](../../app/game/systems/mobility/ledger.ts)** : série d'immatriculations `chassis-v21-0001`, reçu de prix/révision, contrôle rang/permis/dette, sauvegarde facultative `chassisV21`. Aucune deuxième récompense de Sevrak ou faux objet accordé.
- **[Garage](../../app/game/MobilityGarage.tsx)** : sélection du châssis, achat, entretien/peinture et modules par exemplaire. **[Plans d'atelier](../../app/game/systems/mobility/workshop.ts)** et **[conduite](../../app/game/systems/mobility/controller.ts)** : les calculs suivent l'instance réellement sortie.
- **[Rendu de piste](../../app/game/MobilityDrivingYard.tsx)** : pigments et overlays vectoriels des modules réellement installés, identifiés par la sortie. **[Registre de propriété](../../app/game/systems/ownershipRegistryV1.ts)** : une ligne par châssis additionnel acheté, sans confondre l'ancien exemplaire et le nouveau.
- **[Fiches de progression individuelles](../../app/game/systems/acquisitionProgressionV1.ts)** : une carte par immatriculation additionnelle avec vrais 8 indices, modules 0–3, état, réserve, distance, prix/reçu et peinture ; stade d'atelier réel, sans XP inventée.
- **[Tests](../../tests/mobility-multi-chassis-v21.test.mjs)** et [workflow V20/V21](../../.github/workflows/yautja-vehicle-livery-v20.yml) : compatibilité V1/V20, fraud checks et QA moteur. Résultat CI du dernier SHA à contrôler avant fusion.
- **Non livré :** vrai art 1:1 de carrosserie par morceau, remorque/garage de Clan Ship, vente/revente, échanger des pièces via loot, récupération d'épaves, plusieurs voitures en escouade.


## V20 — Héros historiques, héritiers, factions et 53 presets réconciliés

- **[Bible complète de couverture V20](heros-historiques-heritiers-factions-v20.md)** : **7 chasseurs historiques filmés ajoutés** (Wolf 2004, Crucified/Classic, Berserker, Falconer, Tracker en 2010 ; Fugitive et Upgrade en 2018), **7 successeurs originaux** sans parenté officielle inventée. Les Super Predators et Upgrade ne proposent qu'une **trêve alternative Bad Blood**, pas un recrutement honorable gratuit.
- **[Source V20](../../app/game/systems/additionalCanonicalHeroesV20.ts)** : dates de l'histoire et non de la commercialisation, rang/honneur/justice, trois décisions, mission réelle, équipement déjà catalogué, id du personnage distinct, droits de départ. Le calendrier contient **12 échéances**, le recrutement **36 profils pilotables** dont les originaux antérieurs, et **33 parcours de loyauté de six chasses = 198 contrats de terrain** sur maps existantes.
- **[Inventaire des 53 presets](../../app/game/systems/additionalHeroSourceAuditV20.ts)** : les 19 derniers presets (Lost Tribe, Bull, Bonegrill, gardes de temple, Stone Heart, Cleopatra, Valkyrie, Bionic, Hashori, etc.) sont recensés dans **56 dossiers de couverture**, sans prétendre qu'un rôle est un individu ni qu'un chasseur vivant a un héritier posthume.
- **[Plans d'animation V20](../../app/game/systems/additionalHeroArtV20.ts)** : **14 ensembles de héros/héritiers, 168 nouvelles pièces à dessiner** ; total du chantier historique et V20 **21 ensembles / 227 pièces**. Rigs existants seulement, **zéro nouveau PNG ou sprite certifié 1:1**. Double plasmacaster/fouet de Wolf, drone Falconer, meute Tracker et géométrie Upgrade restent des productions spécifiques.
- **[Tests du roster V20](../../tests/canonical-heroes-v20.test.mjs)**, **[sources 53/53](../../tests/additional-hero-source-audit-v20.test.mjs)**, **[sprites](../../tests/known-hunter-modular-art-v1.test.mjs)** et **[CI dédiée](../../.github/workflows/yautja-canonical-heroes-v20.yml)** : code/tests commités, mais **CI et typecheck non attestés verts**. La PR est encore en conflit avec `main`, et les vraies cinématiques DLC ne sont pas déclarées jouables.
- Backlog : **au moins 927 tâches**, dont **295 lignes V20** (14 dossiers d'acteurs, 84 étapes de loyauté, 168 pièces modulaires, 19 références sources et 10 travaux transversaux). Classeurs Excel natifs non modifiés dans cette passe.

## V20 — Peintures payantes des véhicules réellement possédés

- **[Bible V20 et recette détaillée](peintures-vehicules-reels-v20.md)** : 18 Marques proposées pour un service réel au garage, 3 canaux, 6 livrées, **un véhicule déjà possédé** et aucun ajout de modèle.
- **[Peinture validée](../../app/game/systems/mobility/vehicleLiveryV20.ts)** et **[réducteur natif](../../app/game/systems/mobility/ledger.ts)** : sauvegarde optionnelle `owned[].liveryV20`, paiement et révision atomiques, refus de double clic et couleurs injectées ; les modules, distances et dégâts sont inchangés.
- **[Éditeur au comptoir](../../app/game/MobilityLiveryPanelV20.tsx)**, **[garage](../../app/game/MobilityGarage.tsx)**, **[piste 2D](../../app/game/MobilityDrivingYard.tsx)**, **[registre de provenance](../../app/game/systems/ownershipRegistryV1.ts)** : les motifs de l'exemplaire se voient pendant la conduite, jamais sur une monture ou un engin emprunté.
- **[Tests du vrai moteur](../../tests/mobility-vehicle-livery-v20.test.mjs)** et **[workflow dédié](../../.github/workflows/yautja-vehicle-livery-v20.yml)** : code enregistré ; l'exécution CI, le build et la recette navigateur ne sont **pas automatiquement validés** par la présence des tests.
- **Reste à produire** : plusieurs exemplaires physiques identiques, pigments gagnés dans le monde, teintes par pièce 1:1, véritables peintures de réacteurs et de véhicules historiques.


> **PR #269 — branche de développement, audit V5 (07/12/2026)**. Le lot rassemble les bibles de conception et une **première livraison de code V3 non fusionnée** (2 Acolytes recrutables en réserve et déployables en trio après accord/alcôve, presets cosmétiques et plans de garage, registres de propriété). `main` n'est pas modifié ; aucune CI complète / recette navigateur / fidélité artistique 1:1 n'est encore revendiquée.

## V19 — Sellerie des montures : fatigue réelle, origine et BOND

- **[Bible des selles V19](sellerie-montures-v19.md)** : fabrication à partir de **trois matériaux de clan CL7/CL15**, contre de vrais trophées échangés. Monture préalablement recrutée par épreuves ou tournoi, BOND ≥50, blessures <50 et fatigue <80, sans séance ni chevauchée engagée.
- **[Métier de forge](../../app/game/systems/mountSaddleForgeV19.ts)** : devis, stock, clan, individu, lieu réel et reçu V153 validés ; applique la nouvelle selle à un seul animal sans achat de monture, coût en Marques ni XP.
- **[État de monture et effet réel](../../app/game/systems/mobility/mountsV153.ts)** : reçu `saddleForgeV19` facultatif et contrôlé (version, clan, matériaux, réduction), **fatigue -2 par exercice V153 réussi**, mais panique et blessures inchangées. Les registres anciens sans selle restent lisibles.
- **[UI du comptoir](../../app/game/MobilityMountsV153.tsx)**, [**garage**](../../app/game/MobilityGarage.tsx) et [**transaction durable**](../../app/game/GameClient.tsx) : confirme `mountsV153` et `inventory` ensemble seulement depuis les Forges réelles.
- **[Stats d'acquisition](../../app/game/systems/acquisitionProgressionV1.ts)** et [**registre propriétaire**](../../app/game/systems/ownershipRegistryV1.ts) : indiquent le clan, la présence de la selle et la fatigue d'entraînement réellement réduite. La coloration cosmétique de selle ne confère pas d'équipement.
- **[Sept tests V19](../../tests/mount-saddle-forge-v19.test.mjs)** : vrai recrutement, source matériaux, BOND 50, fatigue native 8→6, panique non soignée, anti-duplication, fraude et importation. **Le workflow GitHub sur le commit `90ad983fe5217c825a505d6d63d8922e6ef961bc` a été signalé success sur les deux jobs (`crafting` et `repository-typecheck`).**
- Le backlog suit **au moins 610 tâches uniques**, dont dix nouveaux `MOUNTCRAFT-xxx`. Les sprites UHD 1:1, pièces séparées, chevauchées avec selle visuellement intégrée, armures et extensions de dressage restent **à produire**.

## V19 — Mémoire des cinq héritiers après les films

- **[Rapport V19](heritiers-memoires-historiques-v19.md)** : les cinq Yautja originaux Vek'Thar, Rha'Vek, Kha'Rek, Tor'Kaal et Cha'Ruun consultent uniquement les vrais dossiers du chasseur historique qu'ils honorent.
- **[Moteur de continuité](../../app/game/systems/historicalLegacyConnectionsV1.ts)** : distingue absence d'entretien historique, témoignage partiel, trois adieux complets, et missions de loyauté **propres au nouvel individu** ; ne fabrique pas d'entretiens ni d'héritage XP ou armes.
- **[Panneau d'héritage](../../app/game/CompanionResidencePanel.tsx)** : provenance du témoignage, nombre de conversations sauvegardées, loyauté du défunt et prochaine chasse réellement disponible pour l'héritier.
- **[Tests](../../tests/historical-legacy-connections-v19.test.mjs)** et [workflow historique étendu](../../.github/workflows/yautja-historical-v13.yml) : profils originaux, fenêtre temporelle, anciens fichiers invalides et non-duplication, avec typecheck ; les résultats CI réels sont encore à confirmer.
- Le suivi contient **au moins 590 tâches uniques** ; sept chantiers `HEIR-001..007` distinguent la partie de gameplay/archives de la production cinématique 1:1 toujours manquante.

## V18 — Harnais individuel des chiens, forge réelle et santé de chasse

- **[Bible des harnais V18](harnais-chiens-chasse-v18.md)** : fabrication à partir de deux matériaux CL7/CL15 échangés contre un vrai trophée, BOND ≥ 25, chien vivant et réellement recruté, présence au Chenil des Pisteurs CITY-28.
- **[Réducteur pur de forge](../../app/game/systems/houndHarnessForgeV18.ts)** : consomme les 2 unités du même clan, donne **un seul harnais à l'individu** sans deuxième chien, BOND, soin ou Marques gratuits. Les chiens résidents Brèche/Silex/Rhazor exigent toujours leur admission et leur habitat réels.
- **[HoundV147 + santé de chasse](../../app/game/systems/huntingHoundsV147.ts)** : reçu facultatif `forgeHarnessV18`, +8 PV de base réellement calculés dans la simulation lors d'une nouvelle chasse ; anciens checkpoints sans double bonus, mémoire des chiens tombés conservée.
- **[Protection à l'import](../../app/game/save.ts)** : refuse un reçu falsifié plutôt que supprimer silencieusement le chien. Les anciennes sauvegardes sans harnais restent valides.
- **[Chenil et Homeworld](../../app/game/HoundKennelPanelV147.tsx), [proximité physique](../../app/game/HomeworldHub.tsx), [validation/commit natif](../../app/game/GameClient.tsx)** : stock exact par clan, BOND, actions au vrai chenil, reçu et matériaux sauvegardés ensemble.
- **[Catalogue et propriété](../../app/game/systems/acquisitionProgressionV1.ts)** : bonus de PV, provenance CL7/CL15 et état propre au chien individuel. La couleur cosmétique du harnais reste distincte.
- **[7 tests V18](../../tests/hound-harness-forge-v18.test.mjs)** : vrai échange, stats combat, deux individus, mort permanente, dégâts, source et sauvegardes falsifiées. Workflow V16/V18 `forge-crafting-v1.yml` : **les jobs crafting et typecheck ont tous deux réussi** sur le SHA de test `7d353a26ba7d9f3bbac9e5aab2548f02bce7ad44`.
- **Au moins 600 travaux** dans le backlog, dont `HOUNDCRAFT-001..010` ; les sprites modulaires du harnais et ses VFX/SFX **restent à produire**.

## V18 — Adieux des chasseurs historiques avant leur départ

- [Rapport V18 des rites d'adieux](adieux-historiques-v18.md) : **Jungle Hunter, City Hunter, Scar, Celtic et Chopper** disposent de trois conversations originales chacun, dans les vraies archives du vaisseau, proposées à trois voyages ou moins de leur événement de film.
- [Scripts de dialogue et validation](../../app/game/systems/historicalFarewellsV1.ts) : 5 profils / 15 étapes, réponses honorables enregistrées, refus d'une décision contraire au code, aucun objet ni rang ou équipement filmique donné.
- [Sauvegarde optionnelle](../../app/game/systems/companionResidence.ts) : champ `historicalFarewellsV1` conservé après le départ ; aucun héritier n'obtient rétroactivement les adieux ou l'XP du personnage historique.
- [UI des quartiers](../../app/game/CompanionResidencePanel.tsx), [prévision du calendrier](../../app/game/GalacticChronologyPanelV1.tsx) et [avertissement temporel](../../app/game/TemporalDepartureDialogV1.tsx) : compteurs 0/3 et adieux non conclus visibles **avant** de confirmer le saut.
- [Tests de résidence/continuité](../../tests/companion-residence.test.mjs) et [tests de l'alerte](../../tests/temporal-departure-warning-v1.test.mjs) : ordre de choix, date, archive persistante, import/export et absence de duplicata. Les tests Node/typecheck/UI ne sont pas déclarés passés sans preuve.
- Backlog : **au moins 590 tâches**, dont les dix nouveaux `FARE-001..010` ; les **cinématiques et sprites animés 1:1 de ces scènes** restent à créer.

## V17 — Meuble artisanal unique depuis les ressources des clans

- **[Bible des matériaux et mobilier V17](mobilier-maison-materiaux-v17.md)** : fabrication dans l'intérieur de la résidence active avec mission de seuil, rang, respect et droit d'aménager reconnus.
- **[Métier de forge pour la maison](../../app/game/systems/residenceForgeV1.ts)** : deux matériaux d'échange **CL7 ou CL15** sont consommés pour créer une **applique mémorielle forgée** originale, identifiée par la maison d'origine et unique même après transfert. Aucun nouveau droit de propriété, meuble duplicable ou XP gratuit.
- **[Panneau intérieur de maison](../../app/game/ResidencePanelV149.tsx)** : compte le stock réel par clan, montre la disponibilité selon l'adresse et permet de fabriquer, puis de placer via les emplacements du coffre/établi/exposition V149 déjà gérés. **Aucun sprite 1:1 inédit n'est certifié** ; le nom de l'applique est une création du jeu.
- **[Écriture durable](../../app/game/GameClient.tsx)** : vérifie la session, l'intérieur réel, les droits et le propriétaire puis confirme atomiquement l'inventaire consommé et l'objet unique dans `residenceV149`. Le moteur bloque aussi les déménagements anciens mal normalisés.
- **[7 tests V17](../../tests/residence-forge-v1.test.mjs)** : source matérielle, cadeau unique, maison verrouillée, déménagement, qualité conservée, placement physique et écriture indivisible. Le premier passage CI a identifié puis permis de corriger un déménagement mal formé ; la nouvelle exécution est à vérifier.
- Le suivi comprend **au moins 590 tâches uniques**, avec **8 nouveaux chantiers `HOMECRAFT-xxx`** séparant gameplay, tests, art et recettes complémentaires.

## V16 — Fabrication matérielle à partir de vrais trophées

- **[Bible des matériaux et fabrications V16](recyclage-trophees-artisanat-v16.md)** : 2 matériaux d'échange CL7 ou CL15, fabrication physique à l'armurerie et renfort du Flaying Tool. Les futures recettes pour Acolytes, chiens, montures, véhicules, vaisseaux, Clan Ships et maisons sont toujours **à produire**.
- **[Recette jouable](../../app/game/systems/fieldToolForgeV1.ts)** : une opération réelle consomme 2 unités du dépôt V112 gagnées par [échange V147](../../app/game/systems/trophyUsagesV147.ts), applique le bonus natif d'usure de 5 à 4 points par utilisation et interdit une deuxième remise.
- **[Reçu additif, sauvegarde ancienne préservée](../../app/game/systems/harvestInventoryV112.ts)** : `forgedToolReceiptV1` note le clan CL7/CL15 et la quantité. Une ancienne partie dotée de `reinforcedTool` reste légitime sans provenance inventée ; les reçus falsifiés sont refusés.
- **[Interface de l'armurerie](../../app/game/ConservationPanelV112.tsx)** : stock exact par clan, conditions de fabrication, tier T2 et niveau conseillé 11 de **conception**, sans XP ni grade gratuit ; l'enregistrement passe par [GameClient](../../app/game/GameClient.tsx) et le commit existant.
- **[Tests du craft et de ses échanges](../../tests/field-tool-forge-v1.test.mjs)** : vrais trophées retirés, solde, source CL7/CL15, usure moteur, doublons, absence de forge dans la Salle des trophées, anciennes sauvegardes et reçus corrompus.
- **[Workflow GitHub V16](../../.github/workflows/forge-crafting-v1.yml)** : tests de mécanique indépendants du typecheck global ; la suite historique V14/V15 comporte encore des erreurs non liées dans les modules de Clan Ship et de niveaux spatiaux.
- Le suivi [CSV](plan-production-ecosysteme-v1.csv) compte **au moins 565 travaux**, dont 16 nouveaux ID `MATCRAFT-xxx`. Les fiches restent distinctes des systèmes réellement jouables, et les animations 2D 1:1 restent à créer.

## V15 — Peinture par coque V161 réellement acquise (code branché, QA en cours)

- **[Dossier de migration et de recette V15](livrees-coques-individuelles-v15.md)** : les anciennes couleurs par modèle sont conservées ; les nouvelles livrées sont rattachées à l'**identifiant physique** du vrai reçu du chantier V89/V161, jamais à une sélection de catalogue déguisée en propriété.
- **[Réducteur cosmétique V15](../../app/game/systems/shipAppearance.ts)** : `byHull` facultatif et validé, palette d'origine explicite, identité de modèle contrôlée, couleurs hexadécimales strictes, API `shipPaintForHullV15` / `repaintOwnedHullV15`. Ce champ **ne crée pas** de seconde coque.
- **[Raccordement réel UI](../../app/game/GameClient.tsx)**, **[hangar](../../app/game/ShipHub.tsx)** et **[éditeur](../../app/game/ShipAppearancePanel.tsx)** : peinture au reçu de la coque acquise, déco de pont et carte galactique alignées. Avant acquisition, simple aperçu de modèle.
- **[Tests](../../tests/ship-appearance.test.mjs)** : indépendance de deux clés d'exemplaires en fixture, migration V1, import/export, retour à l'origine, couleurs invalides, clé non autorisée, contrôle statique de la vérification du reçu. Première exécution Node de ce test **réussie** ; le premier Next typegen était bloqué par l'absence de `scripts/` dans le checkout CI et a été corrigé dans le workflow.
- **[Workflow ciblé](../../.github/workflows/yautja-hull-paints-v15.yml)** : les résultats Node, Next typegen, TypeScript et lint doivent être relus sur le **dernier HEAD**, avant tout merge.
- **Limites non levées** : un seul droit de coque V161 réellement acquis aujourd'hui ; multiple coques, moteurs modulaires, arrière d'engin, peintures de Clan Ship, équipages propres aux films et art 1:1 demandent d'autres travaux.

## V13 — Pièce de récupération des Forges réellement attribuable

- **[Réducteur de mobilité](../../app/game/systems/mobility/ledger.ts)** : une livraison `forge-delivery` achevée, déjà munie de son reçu natif, rend éligible **une pièce de refroidissement restaurée**. L'action `claim-forge-cooling` est distincte du retour de mission, à usage unique, owner/revision-bound. Elle monte **un seul niveau** sur la moto possédée (maximum 3/3), sans inventer de second véhicule, réparer ou recharger son moteur, modifier l'honneur ou payer des Marques.
- **[Forges / garage](../../app/game/MobilityGarage.tsx)** : action de remise visible au comptoir après la vraie livraison, avec motifs précis de refus ; aucun loot automatique au chargement.
- **[Catalogue de statistiques](../../app/game/systems/acquisitionProgressionV1.ts)** : preuve de module et numéro de reçu visibles sur la moto, sans transformer le modèle de catalogue en bien supplémentaire.
- **[5 tests d'acquisition et d'anti-duplication](../../tests/mobility-forge-cooling-v1.test.mjs)** : devis physique, achat normal indépendant, propriétés du véhicule inchangées, rejet double clic, état futur/corrompu et plafonds d'amélioration. Les tests sont enregistrés mais **aucune réussite CI ou recette navigateur n'est revendiquée ici**.
- **[Registre des biens enrichi](../../app/game/systems/ownershipRegistryV1.ts)** : affiche provenance/contrat réellement enregistré et progression effective (BOND des chiens/montures, module d'un engin, étapes de loyauté, titres de résidence, droit naval/collectif). **Ne pas déduire une adoption en boutique à partir du seul identifiant d'un chien** : la V147 ne conserve pas son mode d'adoption dans tous les cas. Les compagnons blessés ou disparus portent le statut natif, les invités historiques partis et les animaux tombés restent en archives.
- **[Vue Clan Ship](../../app/game/OwnershipRegistryPanelV1.tsx)** : détails provenance/progression, exclusion des mémoriaux et serments suspendus du compteur des actifs ; [tests de provenance et d'états](../../tests/ownership-workshops-v1.test.mjs) ajoutés, sans prétendre que l'ensemble des tests est déjà vert.
- **[Diagnostic V11 protégé](../../app/game/systems/acquisitionReadinessV2.ts)** : les identités de chiens corrompues ou dupliquées ne créent pas artificiellement de nouvelles places d'adoption, avec [régression associée](../../tests/acquisition-readiness-v2.test.mjs).
- Le suivi compte désormais **541 tâches uniques**, dont six demandes `FORGECOOL-xxx` séparant code, reçus, tests, art modulaire encore manquant et futures caches physiques de récupération.

Ce mécanisme original est une **récompense d'atelier après une mission jouée**, pas encore une pièce ramassable librement dans la nature ou un drop de film. La création d'un sprite de module séparé, la cache de terrain, les événements de loot et les validations 1:1 restent ouverts.

## V13 — Préparation des départs historiques et chasses de loyauté

- **[Bible V13, huit domaines et prochaines tranches](personnalisation-continuite-loyaute-et-acquisitions-v13.md)** : calendrier, 15 voies d'acquisition, niveaux/statistiques, vaisseaux et Clan Ships, Acolytes, animaux, montures, véhicules, maisons, équipement, héritiers, QA et dépendances. **Les travaux V14–V20 ne sont pas livrés.**
- **[Échéancier individuel read-only](../../app/game/systems/historicalCompanionDeadlinesV13.ts)** : seuls les chasseur(s) réellement recrutés, contacts acceptés et archives de la sauvegarde figurent dans la prévision. Un import ancien dont le départ n'est pas réconcilié est indiqué distinctement d'une vraie archive.
- **[Quartiers des compagnons](../../app/game/CompanionResidencePanel.tsx)** : état actif/contact/suspendu/à réconcilier/archivé, échéance 1987–1997–2004 calculée en arrivées réellement enregistrées, chapitre de loyauté, chasse et débrief restants.
- **[Dialogue de perte temporelle](../../app/game/TemporalDepartureDialogV1.tsx)** : affiche la progression S1–S6 et les tâches non conclues **avant** de confirmer un voyage franchissant réellement la date du film ; aucun nouveau transfert d'arme ni XP fictif.
- **[Tests dédiés](../../tests/historical-companion-deadlines-v13.test.mjs)** et **[CI ciblée](../../.github/workflows/yautja-historical-v13.yml)** : cas 1987/1997/2004, aucune perte fantôme, consentement inchangé, débrief en attente, anciennes sauvegardes. Tests ajoutés mais **pas attestés verts**, PR encore à réconcilier et non déployée.
- Douze nouvelles tâches **TMLIFE-001 à TMLIFE-012** inscrites au backlog ; les nouveaux visuels 1:1, 120 missions cinématiques, années-cibles au briefing des futurs rangs, héritiers scénarisés et les voies d'acquisition encore design-only restent à produire.

## V12 — Confirmation avant un saut temporel entraînant le départ d'Acolytes

- **[Dossier de production V12](alerte-saut-temporel-compagnons-v12.md)** : les voyages entraînant réellement un changement d'époque avertissent **avant leur lancement**. Un futur rang/mission avançant l'année est protégé **avant sa validation en sauvegarde** ; une véritable alerte au briefing de ces futures missions nécessitera d'ajouter leur année cible dans la bible/code. Les rangs actuels qui n'avancent pas le temps n'affichent aucune alerte trompeuse.
- **[Moteur de prévision](../../app/game/systems/temporalDepartureWarningV1.ts)** : noms, dates de films, compagnons recrutés, états des quartiers et reconnaissances encore ouvertes. Un personnage seulement dans le codex n'est pas compté comme perdu.
- **[Dialogue Annuler / Confirmer](../../app/game/TemporalDepartureDialogV1.tsx)** : permet de terminer les six missions personnelles avant de partir, informe sur les alcôves libérées et la mémoire conservée.
- **[Consentement rattaché au vrai voyage](../../app/game/systems/spaceRoutesV159.ts)** : unique au propriétaire, au numéro de voyage et aux personnes concernées. Départ annoncé avant `engage` ; contrôle à l'arrivée pour les sauvegardes anciennes ou modifiées.
- **[Progression rang et mission](../../app/game/GameClient.tsx)** : le réducteur commun refuse aussi une validation de rang qui modifierait réellement l'année sans confirmation, puis applique la perte de compagnons dans la même sauvegarde.
- **[7 tests ciblés](../../tests/temporal-departure-warning-v1.test.mjs)** : 1987, 1997, 2004, ancien contact, consentement lié, refus de travaux financés et de mission en cours, rang sans saut. L'exécution CI, la recette navigateur et la résolution des conflits GitHub restent **non attestées**.
- Backlog : **523 tâches uniques**, dont huit nouvelles tâches de sécurité temporelle.

## Correctifs V11 — diagnostic réel des acquisitions et fidélité chronologique

- **[Diagnostic par catégorie et voie V11](../../app/game/systems/acquisitionReadinessV2.ts)** : lit le véritable registre de la famille choisie et donne un état concret (**bloqué**, **dossier en cours**, **préconditions connues mais présence au lieu requise**, **déjà acquis**, **non implémenté**, **sans transfert de propriété** ou **sauvegarde à vérifier**). Il **n'autorise aucun achat ni action à distance**.
- **[Terminal d'acquisition enrichi](../../app/game/AcquisitionProgressionPanelV1.tsx)** : raisons du verrou affichées pour chaque voie (chenil CITY-28, garage, Acolytes, montures, chantier, Clan Ship, résidence). Les actions de vente et consentement restent aux véritables PNJ, postes et réducteurs.
- **[Trois récompenses de véhicules réellement existantes réconciliées](../../app/game/systems/acquisitionProgressionV1.ts)** : moto ordinaire de Sevrak après six chasses, Sand Skimmer après chasse et trophée de Serekh-9, porteur après agrandissement de la Salle des trophées. **Ni nouveau modèle 51, ni deuxième exemplaire d'une moto déjà possédée.**
- **[Chronologie corrigée](../../app/game/systems/ownershipRegistryV1.ts)** : un Young Blood parti pour sa mission filmique conserve son serment en archive mais **n'est plus compté comme combattant actuellement disponible**, y compris si la sauvegarde importée attend encore le nettoyage des quartiers.
- **[Tests V11 d'éligibilité et d'anti-duplication](../../tests/acquisition-readiness-v2.test.mjs)** : contrôles des droits, de la date, des marqueurs de contrat, du permis et du coût, des méthodes non implémentées, des sauvegardes futures, de l'unicité des chiens et des récompenses natives. **Tests ajoutés, réussite CI non encore certifiée.**

**Important :** ces changements n'implémentent pas toutes les quinze voies d'acquisition sur toutes les familles ; il s'agit d'un diagnostic vérifiable basé sur les fonctionnalités réelles de la V10, avec les futurs contenus encore étiquetés `design-only`. Aucune nouvelle animation 1:1 ni nouvel événement physique n'est prétendu terminé.

## Livraison V6 — deux champions Elite et 24 contrats de loyauté jouables

**[Rapport V6 et limites exactes](recrues-rares-loyaute-jouable-v6.md)**. Le code désormais enregistré dans la PR propose :

- Sevrak (création originale du Serpent Clan, **pas Viper**) et Cendre-de-Fer (autre Yautja mémoriel, **pas Wolf**) : rang Elite, honneur ≥5 000, missions préalables, nouvelle chasse liée, 3 choix puis 60 marques de quartier et vrai roster de combat ;
- Saar-Kesh, Vrakh-Sen, Sevrak et Cendre-de-Fer : **six contrats de chasse chacun**, avec membre engagé, extraction vivante, score/scans, reçu unique et débrief réel aux archives. **Ce ne sont pas 24 nouvelles cartes ou les 120 quêtes narratives finales** ;
- deux issues : serment ou allié indépendant qui refuse un déploiement automatique ;
- XP et **niveau de coopération** déduits des preuves (pas niveau biologique, rang ou buff d'attaque), état conservé via l'extension facultative `companionResidence.loyalty` ;
- UI en jeu dans les quartiers ; tests de progression, preuve et anti-doublon en attente de CI.

## Audit V5 — éléments connus, races, classes et moyens de production

- **[Audit franchise détaillé de 48 candidats](audit-franchise-races-archetypes-vehicules-v5.md)** : 13 familles, doublons/alias, Yautja, faune Genna, véhicules NECA/Badlands, armes PHG, créatures non canines. L'absence de profil jouable n'est pas l'absence de fiche dans l'index.
- **[48 dossiers structurés et niveaux de conception](../../app/game/data/loreCoverageCandidatesV5.json)** : sources, réconciliation des IDs actuels, statut de l'art, fonctions manquantes, provenance, voie d'acquisition potentielle et tier sans XP donné.
- **[22 archétypes de métier/compétence](../../app/game/systems/hunterArchetypeDesignV5.ts)** : rôles Yautja sans ajouter artificiellement de races, grades ou mandats.
- **[Statistiques candidates selon anatomie et équipement](../../app/game/systems/loreCandidateStatsV5.ts)** : fiches complètes pour faune, boss, plantes, armes et gadgets ; aucun dégât inventé ni certification artistique.
- **[Page Dev d'inventaire](../../app/dev/lore-inventory.tsx)** : consultation sur `/dev`, recherche, filtrage, rareté, niveaux conseillés, source et rattachements existants ; ni nouveau marchand, ni personnage/objet conféré.
- **[Tests du rapprochement des sources V5](../../tests/lore-coverage-v5.test.mjs)** : 48 IDs, 22 rôles, six morphs de référence, stats nulles et absence de contenu fictif.

## Chronologie galactique V10 — héros vivants, départs des films et pactes de clan

- **[Rapport V10 complet : chronologie et diplomatie](chronologie-evolutive-film-et-alliance-dek-v10.md)** : années de campagne calculées sur les **voyages spatiaux achevés**, sans horloge externe et sans réécrire les branches du Warp. Les paliers temporels sont **proposés**, non donnés au mot près dans les classeurs.
- **[Moteur des cinq départs](../../app/game/systems/galacticChronologyV1.ts)** : Jungle Hunter (1987), City Hunter (1997), Scar/Celtic/Chopper (2004). **[Départ atomique](../../app/game/systems/historicalDepartureV1.ts)** : conserve les traces et serments, libère la cabine et retire l'acteur du roster sans transférer masque ni arme.
- **[Cinq personnalités historiques](../../app/game/systems/historicalYoungBloodsV1.ts)** recrutables avant leur année filmique selon rang, honneur, nouvelle chasse et accord. Leurs **cinq héritiers mémoriels originaux** sont disponibles après l'événement sans prétendre être des descendants canoniques.
- **19 arcs de six contrats = 114 chasses de terrain** sur les cartes existantes. Les **120 quêtes originales** à produire restent une autre tâche.
- **[Alliance du clan de Dek](../../app/game/systems/dekClanAllianceV1.ts)** : Conseil du Clan Ship, époque lointaine **proposée** (2400 n'est pas la date officielle de Badlands), deux nouveaux résultats de chasse et choix d'alliance/indépendance. **Dek, Thia et Bud ne sont pas ajoutés à l'inventaire ni au roster.**
- **[Plans détaillés de 59 pièces d'armes et biomasks](../../app/game/systems/knownYoungBloodModularArtV1.ts)**, pour sept personnages/variantes : pivot, perspective et source restent à **valider** ; aucun sprite 1:1 nouveau n'est prétendu livré.
- **[Tests de chronologie](../../tests/galactic-chronology-v1.test.mjs)**, **[tests de diplomatie](../../tests/dek-clan-alliance-v1.test.mjs)**, **[tests d'assets](../../tests/known-hunter-modular-art-v1.test.mjs)** : ajoutés, mais compilation/CI et test navigateur **encore à confirmer**.
- Suivi étendu à **523 tâches uniques** avec 42 chasses temporelles V10, 59 pièces modulaires et 16 travaux transversaux.

## Acolytes connus V8 — 5 recrutements et 30 chasses de loyauté supplémentaires

- [Bilan détaillé V8](acolytes-connus-et-heritage-v8.md) : **Scar, Celtic, Chopper restent décédés**. Trois nouveaux Yautja originaux de leur tradition peuvent honorer leur mémoire sans être leurs clones, leurs fils canoniques ou des copies d'équipement.
- Exalted One (PHG) et Dark (AVP 2010) sont des **invités connus de missions alternatives**, jamais vendus ni automatiquement rétrogradés.
- **12 arcs × 6 étapes = 72 contrats de terrain** (30 nouvelles étapes V8). Les 120 chapitres narratifs originaux de la bible restent distincts.
- Les cinq recrutements utilisent la chasse liée, les épreuves, l'alcôve payée, le rang/honneur/justice, puis l'équipe native et les états de santé. Pas de sprite 1:1 affirmé.
- Développement artistique des armes, masque, corps et VFX, campagnes de loyauté inédites et contrôle des époques encore à produire.

## Tranche V7 — recrutement rare, loyauté et récompense authentique

- [Rapport technique et limites de la tranche V7](livraison-verticale-recrues-loyaute-v7.md) : **7 arcs × 6 contrats = 42 chasses de loyauté** avec score, scans, vraie extraction et débrief aux archives ; ces étapes réutilisent les cartes existantes.
- Les deux champions originaux Sevrak et Cendre-de-Fer exigent Elite, honneur, missions et accord ; Wolf/Viper ne deviennent pas des clones recrutables.
- Une moto de clan ordinaire est attribuable une seule fois après le serment de Sevrak : le garage conserve l'unicité même si une moto avait déjà été achetée. Le contrat de livraison reste utilisable avec la moto reçue.
- Un partenaire réellement assermenté reçoit +2 dégâts de défense lorsqu'il est présent et déployé ; rien n'est attribué à un acteur absent.
- Reste à implémenter : les 120 véritables chapitres cinématiques V2 et les quêtes des spécialistes non combattants, les sprites 1:1 et la QA navigateur.

## État de la livraison réelle

Lire d'abord **[V4 — 15 voies, niveaux et statistiques par catégorie](economie-acquisitions-niveaux-statistiques-v4.md)** puis **[V3 — Code raccordé, limites et tests](livraison-code-intermediaire-v3.md)** avant de qualifier un élément de jouable. La PR a ajouté des interfaces et actions contrôlées dans les six domaines, mais **les 120 chapitres de loyauté restent non implémentés**. Les couleurs de pigments ne sont pas un éditeur génétique ; les plans de véhicules ne sont pas une carrosserie modulaire.

## Démarrer

1. **[Écosystème de propriétés et personnalisation](ecosysteme-propriete-recrutement-personnalisation-v1.md)** — audits des modules existants ; Acolytes, compagnons, montures, véhicules, vaisseaux personnels, Clan Ships, personnel et habitation ; règles d'acquisition, identité, sauvegarde, 8 domaines et critères.
2. **[Matrice de factions et de recrutement rare](matrice-recrutement-rare-et-factions-v1.md)** — Chasseur / Enforcer / Bad Blood, JusticeDeclaration distincte de l'affiliation et du mandat, quêtes spécifiques, absence de « vente d'individu ».
3. **[Bible des Acolytes, héritiers et missions de loyauté](acolytes-loyaute-heritage-narration-v2.md)** — mort du personnage historique ≠ résurrection ; nouveau membre de clan original, quête de vengeance, six chapitres, conséquences, IA, dialogue, animation, QA.
4. **[Personnages connus et vivants : loyauté propre](recrues-connues-loyaute-et-transmission-v2.md)** — audit de survie/époque, recrutement temporaire ou permanent, mentor/chef non rétrogradé, six quêtes sur mesure avant d'être considéré jouable.

## Catalogue technique V4.1

- **[Statistiques cibles complètes pour 8 familles](../../app/game/systems/acquisitionStatBlueprintsV1.ts)** : champs par type, non définis quand le gameplay manque, jamais de chiffres de combat imaginaires.
- Le terminal du Clan Ship peut être filtré par **15 voies d'acquisition**, par statut de mise en œuvre, par domaine et par possession. Il indique niveau conseillé, stade réel (lorsqu'il existe), provenance et verrouillage.
- La **capture sauvage** d'une monture ne doit pas être confondue avec les épreuves de confiance actuellement implémentées. Aucune découverte/capture d'une créature ou d'une épave n'attribue une propriété sans reçus.

## Catalogue technique V4

- **[Économie, 15 modes d'acquisition, niveau/rareté/stats](economie-acquisitions-niveaux-statistiques-v4.md)** : sources, voies en place et manquants de chaque domaine.
- **Catalogue de jeu :** acquisitionProgressionV1.ts construit une fiche pour chaque modèle connu et lit uniquement les états natifs ; AcquisitionProgressionPanelV1.tsx est consultable sur le Clan Ship. Les niveaux 1–50 et indices de coque restent de **l'équilibrage proposé**, non du gameplay déjà connecté.
- **[Tests du catalogue](../../tests/acquisition-progression-v1.test.mjs)** : refus des faux droits, prix effectifs, tous domaines, stats et provenance ; contrôle CI encore à confirmer.

## Catalogues scénaristiques structurés (tous `design-only`)

| Fichier | Arcs | Missions prévues | Nature |
| --- | ---: | ---: | --- |
| [Héritiers originaux](arcs-heritage-v2.json) | 8 | 48 | Nouveaux Yautja liés à des morts historiques sans parenté canonique inventée |
| [Compagnons et Acolytes](arcs-loyaute-compagnons-v2.json) | 12 | 72 | Recrues originales déjà en jeu + candidats Acolytes/voies de faction ; aucun déblocage direct |
| [Index et contrat des catalogues](acolytes-quetes-loyaute-v2.json) | **20** | **120** | Manifeste de design et garanties |
| [Personnages connus et vivants](recrues-connues-loyaute-et-transmission-v2.md) | à qualifier individuellement | six par recruté | Chaque personnage nommé exige son dossier source et **un arc sur mesure** ; ne pas compter comme missions écrites tant que la source n'est pas approuvée |

**Le mot « mission » dans ce tableau désigne une fiche narrative à développer, non un niveau jouable.** Les lieux proposés ne sont pas déclarés intégrés. Les relations à des personnages connus sont des créations du jeu quand non attestées.

## Suivi et validations

- [Backlog CSV pour Excel : au moins 590 tâches identifiées](plan-production-ecosysteme-v1.csv) — import UTF-8 ; colonnes ID, jalon, domaine, priorité, état, modules sources, demande, acceptation et dépendance. Chaque `ARC-001..020` est une vraie mission narrative **à implémenter** sur six épisodes.
- [Test statique de conformité](../../tests/acolyte-story-design-v2.test.mjs) — commande proposée : `node --test tests/acolyte-story-design-v2.test.mjs` après checkout de la PR. Le test vérifie les statuts non implémentés, 20 arcs, 120 chapitres, les liens d'héritiers originaux, au moins 573 tâches et des ID uniques.
- **Preuves statiques du connecteur** : fichiers JSON et CSV relus et cohérence structurelle contrôlée. Les tests Node et le parcours navigateur **ne sont pas déclarés exécutés** par les documents.
- **Excel et bibles** : `docs/YAUTJA_V112_SUIVI.xlsx` et classeurs précédents, bible V6 et suivi Clan War V140 restent sources à rapprocher **cellule par cellule** par les futures tâches INT-009/KNOWN-001 ; ne jamais écrire « Excel entièrement intégré » sur la base de cette PR.

## Architecture de jeu à préserver

`companionResidence` = recrutement/réserve/installation ; `clanShipOperations` = six contrats de bord ; `huntingHoundsV147` = chenil animal ; `mountsV153` = montures ; `mobilityV1` = machines/garage ; `shipAcquisitionV89` = chantier et droits de coque ; `residenceV149` = droits de résidence et meubles ; `justice`/`honorTribunalV147` = déclarations légales ; `clanChronicle` = rangs et rites. Le futur `acolyteStoriesV1` doit être **un sidecar d'histoires et de preuves**, non un second inventaire d'êtres.

## Prochain ordre de réalisation recommandé

1. Vérifier les feuilles Excel et les individus réellement disponibles selon version/branche.
2. Développer reçus d'alignement, mandat, provenance et sidecar de loyauté avec migration de sauvegarde.
3. Livrer un **Acolyte original de référence** : recrutement réel → six missions complètes → fin → retour au Clan Ship, avec tests QA.
4. Livrer un **héritier original** d'un chasseur mort après vérification de la source, avec une branche d'honneur non létale et une branche de vengeance sanctionnable.
5. Généraliser ensuite aux six membres de bord, à la triade, aux autres candidats, puis aux personnages connus vivants individuellement approuvés.
6. Étendre l'éditeur universel et les infrastructures aux animaux, montures, véhicules, vaisseaux, Clan Ships et maisons, avec QA rig, pivots, transactions et persistance.

Aucun nouvel objet ou PNJ présenté dans le design ne doit être compté comme réellement possédé, recruté ou utilisable avant preuve métier, tests navigateur et validation 1:1.
