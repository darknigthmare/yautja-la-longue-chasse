# Reprise « envois github terminée 2 » — audit du jeu, de la bible et des classeurs

**Date : 9 décembre 2026, Europe/Paris.** Référence publiée relue : `421688b0a9f614d7d25589a84ac86c98ffd0bbea`, arbre `83d320f12756379d0658df0e68149c67f41d9f69`. Les dix priorités ci-dessous correspondent à cette référence. Les livraisons réalisées ensuite doivent recevoir un addendum avec leur propre commit et leurs propres preuves.

## Conclusion de l’audit

Le jeu possède déjà des systèmes persistants de chasse, de soin, de compagnon, d’abordage, de tribunal et de carrière The PIT. Le travail restant consiste souvent à relier leurs parcours, à qualifier les interactions dans une même campagne et à terminer les représentations visuelles. Les fiches de mission, catalogues et scénarios proposés n’établissent pas à eux seuls qu’un contenu est jouable ou fidèle à sa source.

Le point médical a notamment progressé au-delà du premier audit : les trajets physiques vers le poste du vaisseau et celui du clan disposent déjà de preuves navigateur sur `06ce895`. La prochaine recette utile doit partir d’une blessure effectivement reçue en chasse, revenir au soin puis repartir dans la même campagne. Les deux états blessés de la recette existante restent explicitement des préconditions déclarées. [Preuve médicale conservée](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/qa/integration-20261209/ci-06ce895/medical/source-verification.json).

## Ce que signifient les états

| État | Sens dans cet audit |
|---|---|
| Conçu | Une bible, une fiche, un registre ou un scénario décrit le comportement. |
| Présent dans le code | Un chemin d’exécution existe ; la lecture ne prouve pas tous ses parcours. |
| Jouable dans un périmètre | Un raccord permet de jouer le comportement concerné. |
| Vérifié | Un reçu décrit le commit, les préconditions, les actions et les résultats effectivement contrôlés. |
| Fidélité artistique validée | La variante et son édition ont été comparées à leurs références. Ce statut ne résulte ni de la présence du fichier ni d’un test technique. |

Cet audit ne change aucun asset en `validated`, ne certifie aucune nouvelle fidélité 1:1 et ne réétiquette aucune mission historique. Le manifeste de contrôle des fichiers et la revue artistique gardent leurs rôles distincts. [Manifeste des biomasks](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/audit-global-20261209/BIOMASK_FILES_VERIFIED_20261209.json).

## Recompte du socle documentaire

| Source relue | Résultat indépendant | Interprétation |
|---|---|---|
| Inventaire de bible du 3 décembre | 68 missions : 67 « Raccordé », 1 « Mission partielle » | La partielle est R2-M017, Temple des Trois Ombres. « Raccordé » n’est pas un taux de complétion intégrale. |
| Même inventaire, lignes transverses | 145 lignes : 45 raccordées, 100 partielles | Les états historiques sont conservés. |
| Classeur des lots P0–P3 | 21 exigences : 2 P0, 5 P1, 10 P2, 4 P3 ; 7 lignes de livraison | Le classement historique reste une source. |
| Couverture d’intégration R7 | 19 propositions d’intégration | Les avenants de code existants sont séparés. |
| Suivi de production R7 | 246 travaux marqués `not-implemented` | Ce registre de conception ne décrit pas l’absence de 19 systèmes entiers. |
| Scénarios R7 | 290 scénarios uniques dans 28 JSON, marqués `not-executed` | Une recette décrite n’est pas une recette exécutée. |
| Campagnes Amengi | 2 campagnes, 20 missions, 20 personnages ; 0 mission `playable` | Les PNG statiques n’apportent ni animation ni mission jouable. |

Sources : [inventaire de bible](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/production/INVENTAIRE_BIBLE_20261203.xlsx) ; [classeur des lots](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/production/YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx) ; [périmètre du dossier R7](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/campagne/approfondissement-systemique-20261207/README.md) ; [catalogue Amengi](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/campagne/amengi/campaigns.json). Les empreintes SHA-256 des classeurs et des 17 nouvelles références sont conservées dans `AUDIT_REPRISE_ENVOIS_GITHUB_2_20261209.json`.

## Corrections utiles par rapport à l’audit historique

- **Biomasks :** le contrôle conservé couvre 475 masques et 487 images décodées avec alpha. Les 442 fichiers signalés absents lors du checkout partiel étaient présents dans Git. Cette correction technique ne valide pas les silhouettes. Abyss, Cyclone et Vapor demandent toujours leur comparaison exacte.
- **Tribunal :** `deliberateV147` acquitte déjà quand une preuve contraire est établie ou quand `accusationItems === 0`. Le défaut décrit le 8 décembre n’est plus un chantier à refaire.
- **Atelier médical :** le reçu officiel sur `06ce895` porte sur 33 tests Node, 19 contrôles navigateur et deux rechargements complets. Il comprend l’approche et le déplacement natifs vers les deux postes. Les premières blessures sont déclarées par la recette.
- **Rites et prélèvements :** le dossier corrigé comporte des recettes lifecycle 12/12 et GameClient natif 17/17 sur des scénarios délimités. Ces preuves ne couvrent pas toute la campagne, tous les matériels physiques ou la fidélité artistique.

Sources : [contrôle des fichiers](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/audit-global-20261209/BIOMASK_FILES_VERIFIED_20261209.json) ; [délibération du tribunal](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/honorTribunalV147.ts) ; [périmètre médical](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/qa/integration-20261209/ci-06ce895/medical/README.md) ; [clôture de chasse](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/qa/integration-20261209/ci-06ce895/hunt-closure/README.md).

## Dix priorités concrètes

### 1. Inventaire et fidélité des assets

**État constaté.** Le manifeste de contrôle conserve 475 masques et 487 images décodées. Les 442 faux manquants provenaient du checkout sparse. Le registre de vues V185 reste un suivi artistique distinct.

**Preuve et limite.** Présence Git, décodage, alpha et empreintes ont une preuve historique. Aucune silhouette nouvelle ne devient validée 1:1 dans cet audit.

**Prochaine tranche.** Revoir Abyss, Cyclone et Vapor face à leur édition exacte, puis rapprocher les vues et pièces réellement équipables de la page Dev et de l’Excel.

**Condition de sortie.** Même identité et même état dans Dev, manifeste et Excel. Garder séparés fichier présent, affichage, animation et validation humaine de fidélité.

**Cohérence et fidélité.** Conserver l’édition et la continuité. Séparer individu, morphologie, équipement, teinte et warpaint.

Sources : [docs/audit-global-20261209/BIOMASK_FILES_VERIFIED_20261209.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/audit-global-20261209/BIOMASK_FILES_VERIFIED_20261209.json) ; [docs/customisation-yautja-v185-art-angle-backlog.csv](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/customisation-yautja-v185-art-angle-backlog.csv).

### 2. Animation du chasseur modulaire

**État constaté.** Le rig, les clips, le visage, le bond, les visions et l’identité des corps existent. V253 traite les corps et sièges. Les preuves V277 portent sur les contacts ciblés des rites.

**Preuve et limite.** Les recettes ciblées ne démontrent pas les appuis et les prises de toutes les morphologies dans tous les modes. Le mannequin reste un outil de travail original.

**Prochaine tranche.** Qualifier marche, course, bond, réception et attaque sur un corps de référence, puis transférer le réglage aux autres corps, armes, montures et sièges.

**Condition de sortie.** À vitesse normale et ralentie : pieds stables, mains sur les prises, mandibules propres à la variante, silhouette et proportions conservées après reprise.

**Cohérence et fidélité.** Choisir la variante avant la gestuelle et les mandibules. Le mannequin de test reste une création du jeu.

Sources : [app/game/hunterSpriteMotion.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/hunterSpriteMotion.ts) ; [app/game/hunterBodyIdentityV253.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/hunterBodyIdentityV253.ts) ; [production/hunt-feedback-v277/verification.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/production/hunt-feedback-v277/verification.json).

### 3. Blessures et atelier de reconstruction

**État constaté.** Sept zones anatomiques, dossier persistant, soins essentiels gratuits et pose volontaire au clan existent. L’autosauvegarde ne coupe plus la marche vers la baie médicale.

**Preuve et limite.** Sur 06ce895 : 33 tests Node et 19 contrôles navigateur réussis, avec arrivée physique au poste du vaisseau et du clan puis deux rechargements exacts. Deux blessures initiales sont déclarées par la recette.

**Prochaine tranche.** Jouer la chaîne blessure reçue, stabilisation, retour au poste, reconstruction et reprise. Ajouter le premier bras mécanique visible sans remplacer tout le corps par Bionic.

**Condition de sortie.** La même blessure et le même membre survivent aux seuils. Soin essentiel accessible sans fonds. Pose élective consentie, un seul débit, aucune sanction thérapeutique.

**Cohérence et fidélité.** Réparation sans sanction. La défiance de l’électif est une coutume locale du jeu. Aucun Bad Blood automatique ni perte de rang.

Sources : [app/game/systems/playerProstheticsV1.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/playerProstheticsV1.ts) ; [app/game/systems/playerProstheticsCombatV1.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/playerProstheticsCombatV1.ts) ; [app/game/systems/playerProstheticsAccessV1.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/playerProstheticsAccessV1.ts) ; [docs/qa/integration-20261209/ci-06ce895/medical/source-verification.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/qa/integration-20261209/ci-06ce895/medical/source-verification.json).

### 4. Grotte et continuité entre régions

**État constaté.** Le retour régional attend l’écriture confirmée et conserve son reçu pour un réessai. La continuité de proie couvre Vey et Cryostalker ; la route R4 est limitée à deux secteurs de Vey.

**Preuve et limite.** INT-01 demeure une opération conçue. Les deux campagnes Amengi comportent 20 missions explicitement non jouables, malgré leurs 20 personnages statiques et le raccord côtier Badlands.

**Prochaine tranche.** Construire INT-01 en trois niveaux avec une proie, un dépôt et un blessé. Commencer une mission Amengi seulement après ses acteurs et ses objectifs jouables.

**Condition de sortie.** Recharger à chaque seuil conserve individus, objets et terrain. Une issue reste praticable et le retour ne duplique pas le règlement. Les créations originales restent nommées.

**Cohérence et fidélité.** Les lieux et créatures originaux sont identifiés. Les espèces empruntées gardent leurs références et leurs capacités.

Sources : [app/game/systems/huntPreyContinuityV1.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/huntPreyContinuityV1.ts) ; [app/game/systems/huntPreyIntersectorR4.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/huntPreyIntersectorR4.ts) ; [docs/campagne/approfondissement-systemique-20261207/INT01-PARCOURS-R7-20261208.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/campagne/approfondissement-systemique-20261207/INT01-PARCOURS-R7-20261208.json) ; [docs/campagne/amengi/campaigns.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/campagne/amengi/campaigns.json).

### 5. Abordage et réception des survivants

**État constaté.** L’abordage V17 possède avaries situées et déplacement du captif vers un couvert. Les trajets de secours et de réception gardent des périmètres séparés pour joueur, coque et chargement.

**Preuve et limite.** Les rapports de lots qualifient des passages déterminés. Le parcours complet captif identifié, fret, coque, sabotage, extraction et accueil au clan reste à rapprocher sur la consolidation.

**Prochaine tranche.** Jouer un abordage furtif puis une extraction sous sabotage avec le même captif et un conteneur réellement embarqué jusqu’au clan.

**Condition de sortie.** Seuls les individus et objets effectivement embarqués arrivent. Reprise avant et après désamarrage sans coque téléportée, récompense double ou passager créé.

**Cohérence et fidélité.** Conserver les identités des navires. Les intérieurs extrapolés restent des adaptations du projet.

Sources : [app/game/systems/shipBoardingNativeSessionV13.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/shipBoardingNativeSessionV13.ts) ; [docs/campagne/approfondissement-systemique-20261207/README.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/campagne/approfondissement-systemique-20261207/README.md) ; [docs/campagne/approfondissement-systemique-20261207/INT02-PARCOURS-R7-20261208.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/campagne/approfondissement-systemique-20261207/INT02-PARCOURS-R7-20261208.json).

### 6. Compagnons et départs chronologiques

**État constaté.** Préparation V29, soins, exercices, équipement unique, plafond commun et préavis de saut temporel sont déjà raccordés.

**Preuve et limite.** Le parcours partagé doit encore suivre les mêmes deux compagnons entre soin, exercice, embarquement, combat et changement d’époque.

**Prochaine tranche.** Suivre deux compagnons du soin au combat puis au saut temporel. Réévaluer le préavis juste avant confirmation et présenter les héritiers comme de nouveaux individus.

**Condition de sortie.** Un compagnon occupé ne part pas. Équipement unique, bonus borné et préavis actualisé. Le départ historique ne remplace jamais silencieusement le personnage par son héritier.

**Cohérence et fidélité.** Un héritier est une personne distincte. Une fiche historique ne donne pas automatiquement recrutement ou équipement.

Sources : [docs/gameplay/preparation-depart-compagnons-v29.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/gameplay/preparation-depart-compagnons-v29.md) ; [docs/gameplay/alerte-saut-temporel-compagnons-v12.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/gameplay/alerte-saut-temporel-compagnons-v12.md).

### 7. IA et mémoire des alarmes

**État constaté.** La chasse possède déjà suspicion, mémoire de dernière position, occlusion et réception des alertes locales. Le dossier SYS-17 R2 décrit le réseau persistant proposé.

**Preuve et limite.** Les 19 propositions d’intégration R7, 246 travaux et 290 scénarios restent des registres déclaratifs. Ils ne mesurent pas la présence de tous les systèmes déjà livrés.

**Prochaine tranche.** Créer un site à deux postes, un relais destructible et une réserve finie de renforts. Conserver les messages réellement transmis pendant une reprise.

**Condition de sortie.** Un garde non informé ignore la cible cachée. Couper la radio empêche un futur envoi mais ne gomme pas un message reçu. Recharger ne recrée pas les renforts consommés.

**Cohérence et fidélité.** La perception dépend des sens et de l’information reçue. Le camouflage et le thermique ne traversent pas universellement les obstacles.

Sources : [app/game/systems/huntSystems.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/huntSystems.ts) ; [docs/campagne/approfondissement-systemique-20261207/SYS17-ALERTES-RECHERCHE-R2-20261208.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/campagne/approfondissement-systemique-20261207/SYS17-ALERTES-RECHERCHE-R2-20261208.md).

### 8. Armes, économie et ateliers

**État constaté.** Forge, achats, réparations, soutiens et équipements ont des propriétaires. L’arsenal Badlands et ses conditions chronologiques apportent des modèles supplémentaires.

**Preuve et limite.** Les stocks et services isolés ne prouvent pas encore la chaîne complète d’un exemplaire perdu, récupéré, réparé puis restitué après interruption.

**Prochaine tranche.** Suivre une arme possédée depuis son montage jusqu’à sa perte, sa récupération physique, sa réparation et sa restitution. Interrompre la commande une fois.

**Condition de sortie.** Incompatibilité refusée au départ, matières et travail conservés, une seule dépense et une seule remise. Réparer l’arme ne soigne ni son porteur ni ses consommables.

**Cohérence et fidélité.** Honneur, rang, faveurs et matériaux restent distincts. Réparer une arme ne soigne pas son porteur ni ses consommables.

Sources : [docs/campagne/approfondissement-systemique-20261207/SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/campagne/approfondissement-systemique-20261207/SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md) ; [docs/campagne/approfondissement-systemique-20261207/SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/campagne/approfondissement-systemique-20261207/SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md).

### 9. Temple, rites et justice

**État constaté.** R2-M017 conserve son statut de mission partielle. La bible décrit des salles, appuis et preuves déjà jouables, mais les combats avec acteurs autonomes restent ouverts. Le tribunal acquitte déjà quand aucune preuve à charge n’est établie.

**Preuve et limite.** Le défaut historique du tribunal signalé le 8 décembre n’est plus actuel. Les classeurs source restent à 67 missions raccordées et une partielle, sans certification de toute la campagne.

**Prochaine tranche.** Achever le combat natif et la remise de preuves du Temple, puis jouer une audience sans preuve, sous contrainte et avec acte établi. Garder distincts Young Blood et Blooded.

**Condition de sortie.** Le rite découle de gestes qualifiants et de témoins recevables. Pas de condamnation sans preuve ni de dossier répété. Modifier le statut Excel après le parcours réel.

**Cohérence et fidélité.** Distinguer code du clan et faits de source. Exil, désaccord et Bad Blood ne sont pas synonymes.

Sources : [docs/campagne/BIBLE_DE_CAMPAGNE.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/campagne/BIBLE_DE_CAMPAGNE.md) ; [app/game/systems/honorTribunalV147.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/honorTribunalV147.ts) ; [production/INVENTAIRE_BIBLE_20261203.xlsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/production/INVENTAIRE_BIBLE_20261203.xlsx).

### 10. Carrière The PIT et retour au clan

**État constaté.** La carrière The PIT possède six titres et dix-huit épreuves avec progression, propriétaire de campagne et protection des gains rejoués.

**Preuve et limite.** L’existence des épreuves ne valide pas tous les clips, hitboxes, transitions et retours de chaque combattant. L’opération narrative INT-03 est encore conçue.

**Prochaine tranche.** Qualifier un rang complet avec ses vrais clips, pièges, défaite non létale, victoire, rechargement et retour au clan avant d’étendre aux autres rangs.

**Condition de sortie.** L’avatar de campagne survit à la défaite non létale. Gain unique après reprise. Rival, équipement et continuité restent les mêmes pendant tout le parcours.

**Cohérence et fidélité.** Le roster original et les DLC gardent leur continuité. Le titre sportif n’accorde pas automatiquement un rang rituel.

Sources : [app/game/systems/pitCampaignCareer.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/pitCampaignCareer.ts) ; [app/game/systems/pitCampaignCareerSave.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/pitCampaignCareerSave.ts) ; [docs/campagne/approfondissement-systemique-20261207/INT03-PARCOURS-R7-20261208.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/campagne/approfondissement-systemique-20261207/INT03-PARCOURS-R7-20261208.json).

## Reconstruction : règles présentes et prochaine qualification

Le code relu distingue sept zones anatomiques : les deux bras, les deux jambes, les deux yeux et le torse. Le dossier et son historique persistent. Le poste du clan et la baie médicale du vaisseau demandent une arrivée physique. Le vaisseau assure le soin thérapeutique ; la pose élective se fait au clan. [Règles de reconstruction](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/playerProstheticsV1.ts) ; [Accès aux postes](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/playerProstheticsAccessV1.ts).

| Situation | Comportement du jeu à la référence relue |
|---|---|
| Membre blessé, déficient ou absent | Stabiliser, soigner, réparer ou reconstruire est essentiel et gratuit. Pas de perte d’honneur ni de rang. |
| Membre sain remplacé volontairement | Consentement explicite ; 40 marques pour un bras ou une jambe, 30 pour un œil. |
| Clan traditionnel, pose élective | Défiance locale de 4 points, une seule fois par emplacement. Cette règle est présentée comme une coutume locale du projet. |
| Statut Bad Blood | Pas de cette conséquence locale ; le coût de la pose volontaire reste applicable. La pose ne transforme pas automatiquement le personnage en Bad Blood. |
| Confort standard | Pas d’amputation implicite. La mobilité reste au moins à 94 %, puis 97 % après stabilisation. |
| Confort assisté | Pas de pénalité de déplacement liée à ces blessures. |
| Mode risqué explicite | Un événement anatomique grave rédigé peut retirer un membre ; une reconstruction essentielle reste accessible. |
| Membre naturel absent sous une prothèse | L’absence naturelle reste inscrite ; la prothèse ne réécrit pas le passé biologique. |

Ces règles sont vérifiables dans le code et son contrat de jeu. Aucune interdiction universelle des prothèses volontaires n’est établie par cet audit ; la conséquence sociale doit donc rester clairement attribuée au clan du projet. Réparer une blessure ne doit pas être confondu avec une faute d’honneur. [Contrat médical et limite de lore](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/campagne/atelier-reconstruction-v1-20261208.md).

Un événement du gardien relie déjà une attaque qui touche effectivement le bras droit au système de blessure, avec exclusion de la parade, de l’invulnérabilité et du bouclier, et déclenchement réel du medicomp Second Wind. La recette suivante doit conserver cette provenance jusqu’au retour au poste et à la nouvelle chasse. Le premier membre visible devra rester une pièce modulaire du personnage, sans substituer tout son corps par une variante Bionic. [Adaptateur de combat](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/app/game/systems/playerProstheticsCombatV1.ts).

## Mise à jour du classeur

Le fichier `AUDIT_PRIORITES_YAUTJA_REPRISE2_20261209.xlsx` reprend le classeur du 9 décembre. Les feuilles Priorités et Constats contiennent les dix chantiers actualisés. Sources reçoit 17 références épinglées à `421688b`, avec empreintes dans le JSON compagnon. Actualisation conserve ses lignes historiques et ajoute une section de reprise.

Les 68 missions de Campagne source, les anciennes lignes de Sources et les 75 premières lignes d’Actualisation sont inchangées cellule par cellule. Les cinq formules historiques et les 73 liens natifs sont conservés ; 17 liens natifs sont ajoutés. Les compteurs finaux sont 68 missions, 67 raccordées, une partielle et dix priorités.

Le contrôle de recalcul a provisoirement changé une mission raccordée en partielle : les compteurs ont répondu 66 et 2, puis sont revenus à 67 et 1 après restauration exacte. Le fichier sauvegardé ne conserve aucune modification de cet état historique. La recherche d’erreurs de formule, l’ordre XML des feuilles, les caches et les contrôles de typographie/prose sont passés. Les cinq vues des plages modifiées ont été inspectées ; les textes restent lisibles. Ces contrôles utilisent le moteur de génération et le fichier XLSX sauvegardé, sans prétendre à une ouverture dans Excel natif.

## Limites de cet audit et suivi de consolidation

Cet audit a relu le code et les documents à une référence fixe, recompté les sources et contrôlé le nouveau classeur. Il n’a pas exécuté un nouveau gameplay, un nouveau build ou une revue artistique. Les résultats médicaux et de chasse cités proviennent des reçus officiels conservés sur `06ce895` ; ils ne sont pas automatiquement transférés à un commit ultérieur.

La PR #291 est publiée sur `421688b`. Les fusions finales, les résultats CI et les nouvelles modifications médicales doivent être rapportés séparément avec leurs commits. Une réussite de build sur un runner de 15,3 Gio ne prouve pas à elle seule une réussite sur un environnement Vercel de 8 Gio. [Qualification de la consolidation et limites matérielles](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/421688b0a9f614d7d25589a84ac86c98ffd0bbea/docs/qa/integration-20261209/QUALIFICATION_CORRECTIONS_20261209.md).

Fichiers compagnons : `AUDIT_REPRISE_ENVOIS_GITHUB_2_20261209.json` pour les états et les empreintes ; `VERIFICATION_AUDIT_REPRISE2_20261209.json` pour la conservation et les contrôles du classeur.
