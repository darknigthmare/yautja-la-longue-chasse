# Reprise GitHub — état vérifié et dix priorités

Actualisé le 2026-12-10T09:18:42.977673+01:00 (Europe/Paris).

**Statut : 37 sources fusionnées — 53 workflows réussis — production publique vérifiée.**

**consolidation** — Les 37 sources retenues sont fusionnées dans main c8345f74. La PR 311 et les quatre PR sources 307–310 sont fermées comme fusionnées ; aucune PR ne reste ouverte au relevé GitHub du 10 décembre 2026 à 06:58:38 UTC.

**qualification** — La tête admise 113fd49e a réussi ses 53 workflows GitHub Actions et ses 70 jobs. L’arbre complet du main fusionné est identique à cet arbre qualifié. Les preuves cliniques et les parcours natifs restent attribués à leur exécution réelle 113 ; aucun ancien résultat n’est réétiqueté.

**clinical** — Sur 113fd49e, 47 tests, 19 interactions vaisseau/clan et 12 contrôles blessure–retour–soins–reload réussissent ; 2 609 entrées sources et 3 captures sont vérifiées. Le raccord Bad Blood V3 transmet les blessures héritées, sans nouveau traumatisme anatomique. L’effet de combat reste limité à la vitesse ordinaire ; armes, dégâts et précision ne sont pas réduits ou restaurés par cette couche. Deux accès sont distingués par le code : Maison des délégations → Maison des soins, et Plan du vaisseau → Baie médicale. La pose volontaire relève de l’atelier du clan. Le verrou jeunesse « Formation préalable requise » et deux gardes anatomiques de la chasse ordinaire sont constatés par lecture du code, sans nouveau parcours exécuté.

**deployment** — Le jeu est accessible à https://yautja-la-longue-chasse.vercel.app. La production 56n4 est READY après un nouveau build réel ; neuf requêtes publiques renvoient HTTP 200 et sept ressources correspondent aux sources immuables attendues. Elle sert la distribution b1d5, issue du code 98c et vérifiée identique au main c834 pour l’application, les ressources natives et les entrées de build. Les quatre images contrôlées correspondent à des octets déjà décodés : aucun nouveau décodage ni parcours de jeu en production n’est revendiqué par ce contrôle HTTP.

**fidelity** — Les preuves de fichiers et de parcours ne certifient pas la fidélité artistique globale 1:1.

## Rectificatif de provenance clinique du 10 décembre 2026

- **status** : CORRECTION_DOCUMENTAIRE_SANS_NOUVELLE_EXECUTION
- **correctedAtUtc** : 2026-12-10T08:15:44.271468+00:00
- **previousAuditCommit** : f5e70c2884ebc88cf7a4badb3cd155f3171ead3d

### previousArtifacts


#### Élément 1

- **name** : AUDIT_PRIORITES_YAUTJA_RESULTAT_20261209.xlsx
- **bytes** : 76718
- **sha256** : 9cbb4463df268cbfe39e0e2272532f39d68dd9060244b945b4d82d5c3853e3a6

#### Élément 2

- **name** : AUDIT_RESULTAT_REPRISE_20261209.md
- **bytes** : 94377
- **sha256** : bc14412d74fd896234d254e37e6a4f77326ac8b9cf5b7e1ad476138c7a559681

#### Élément 3

- **name** : AUDIT_RESULTAT_REPRISE_20261209.json
- **bytes** : 153056
- **sha256** : 7a9e30b5a8a979fc7c9ba8bfb8f4d7309524c22efeeb6ce3d9d0d862143bf4ce

#### Élément 4

- **name** : VERIFICATION_AUDIT_RESULTAT_20261209.json
- **bytes** : 4913
- **sha256** : d941a48571bd05e1cc9d8c74e83cfc950db19bf252a97ed6e2d960d0e129c408
- **finding** : Le bloc clinique courant de l’export précédent mélangeait la source 113 et quatre champs issus de 19c. La fusion récursive conservait ces champs absents du nouvel overlay.

### corrections


#### Élément 1

- **field** : label
- **previousMixedRecordValue** : PR #311 — exécution médicale réelle sur 19c, fusion globale encore en attente
- **correctedValue** : Exécution médicale vérifiée sur 113fd49e (2026-12-10)

#### Élément 2

- **field** : actualCheckoutCommit
- **previousMixedRecordValue** : 19c9127b7605ca4ecb853d49be5691644b03191e
- **correctedValue** : 113fd49ef7154a796a44e48d518799c0e2e1127f

#### Élément 3

- **field** : jobId
- **previousMixedRecordValue** : 148809360746
- **correctedValue** : 148923709024

#### Élément 4

- **field** : receipt

#### previousMixedRecordValue

- **path** : /tmp/qualification-pr311-19c9127b/medical/CLINICAL_19C_FINAL_RECEIPT.json
- **sha256** : 61a56a6a4582bc7a7bb1548c5da4a844edb7f917d2ef2a3e1e74dc019167d456

#### correctedValue

- **path** : /vercel/sandbox/qualification-pr311-113fd49e-medical/CLINICAL_113_FINAL_RECEIPT.json
- **bytes** : 7449
- **sha256** : 011b2a69fadf082e7b885ba52faac105f45a50535632908c6e4bad86c31bb877
- **currentReceipt** : CLINICAL_113_FINAL_RECEIPT.json
- **currentReceiptSha256** : 011b2a69fadf082e7b885ba52faac105f45a50535632908c6e4bad86c31bb877
- **currentSourceCommit** : 113fd49ef7154a796a44e48d518799c0e2e1127f
- **currentRunId** : 48479631360
- **currentJobId** : 148923709024
- **historical19c** : qualification19c et history.previousClinicalExecutionBeforeFinal restent inchangés. Leurs échecs et réussites ne sont ni transférés ni renommés.
- **scope** : Les résultats 47 / 19 / 12, les 2 609 sources et les trois captures restent ceux de l’exécution 113 déjà consignée. Cette correction ne relance aucun test du jeu et n’étend aucune validation artistique.
- **newGameExecutionPerformed** : Non
- **priorReviewLimit** : La revue structurelle publiée vérifiait les compteurs et la conservation du classeur mais n’a pas détecté ce mélange de provenance.
- **workbookCompatibility** : Le préfixe du namespace de [Content_Types].xml est remplacé par le namespace par défaut. Les types et les cinq feuilles historiques sont conservés. Une importation artifact-tool reste distincte d’une ouverture Excel native.

## Dix chantiers à avancer

### 1. Inventaire et fidélité des assets

**Observé.** Abyss, Cyclone et Vapor sont intégrés comme candidats, avec trois exports CLI et six PNG vérifiés. Dans le lot fusionné de la PR #311, l’éditeur de fitting relie chaque profil au masque, à la tête équipée et au corps. Le catalogue exact de 19c contient 0 profil de calibration commune ; l’outil ne constitue pas une validation artistique.

**Prochain jalon.** Calibrer les couples réellement portés sur les six gabarits ; vérifier les axes liés et indépendants, le pivot, les lentilles et les ports laser dans les scènes natives, puis synchroniser Dev, le manifeste et Excel.

**Acceptation.** Chaque réglage appartient au masque, à la tête équipée et au corps exacts ; export, import et changement de tenue le conservent. Une clé possible ou un curseur ne compte pas comme calibration validée.

**Lore et limites.** Conserver l’œuvre, l’édition et la continuité ; distinguer individu, morphologie, équipement, teinte et warpaint.

- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/data/biomaskFitCatalogueV1.json)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/biomaskFitProfilesV1.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/biomaskFitProfilesV1.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/data/biomaskFitCatalogueV1.json)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/culture-yautja/FILMS_ET_SCENES.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/culture-yautja/FILMS_ET_SCENES.md)

### 2. Animation du chasseur modulaire

**Observé.** Le rig existant propose 32 chorégraphies paramétrées pour huit familles. Sur 113fd49e, les recettes V112 réussissent 18 contrôles de prélèvement et 12 de cycle de chasse et d’atelier, dans leurs hôtes déclarés. Les 22 contrôles de mécanique et les 14 PASS Atlas explicitement imprimés sont conservés séparément. Cela ne vaut pas 32 nouvelles planches de sprites ni une qualification visuelle intégrale.

**Prochain jalon.** Qualifier marche, course, bond, réception et attaque sur un corps, puis transférer aux autres corps, armes, montures et sièges.

**Acceptation.** Pieds stables, mains sur les prises et proportions conservées à vitesse normale et ralentie, après reprise. Vérifier les vrais rendus et les transitions entre gestes.

**Lore et limites.** La variante du corps et les mandibules précèdent la gestuelle ; identifier tout mannequin de test comme création du jeu.

- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/huntFieldworkPresentationV281.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/hunterSpriteMotion.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/hunterSpriteMotion.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/huntFieldworkPresentationV281.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48479631294)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/culture-yautja/GESTES_ET_VOIX.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/culture-yautja/GESTES_ET_VOIX.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/approfondissement-systemique-20261207/01-chasse-de-la-traque-au-trophee.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/approfondissement-systemique-20261207/01-chasse-de-la-traque-au-trophee.md)

### 3. Blessures et atelier de reconstruction

**Observé.** Sur 113fd49e, 47 tests, 19 interactions vaisseau/clan et 12 contrôles blessure–retour–soins–reload réussissent ; 2 609 entrées sources et 3 captures sont vérifiées. Le raccord Bad Blood V3 transmet les blessures héritées, sans nouveau traumatisme anatomique. L’effet de combat reste limité à la vitesse ordinaire ; armes, dégâts et précision ne sont pas réduits ou restaurés par cette couche. Deux accès sont distingués par le code : Maison des délégations → Maison des soins, et Plan du vaisseau → Baie médicale. La pose volontaire relève de l’atelier du clan. Le verrou jeunesse « Formation préalable requise » et deux gardes anatomiques de la chasse ordinaire sont constatés par lecture du code, sans nouveau parcours exécuté.

**Prochain jalon.** Produire un bras mécanique visible et ses poses ; concevoir des effets légers par zone, puis qualifier les autres membres et les routes Amengi du présent.

**Acceptation.** Même propriétaire et même membre ; soins essentiels gratuits, pose consentie sans double débit, blessure, soin et dossier conservés après reload. Qualifier séparément les effets mécaniques et leur représentation. Qualifier séparément une récupération accessible pour les incapacités non anatomiques précoces, les sauvegardes importées et les futurs soins ; ne pas déduire du double garde anatomique un accès médical universel avant Blooded.

**Lore et limites.** Réparation sans sanction ; défiance élective locale, aucun Bad Blood automatique ni perte de rang. Jotun fournit un exemple officiel de prothèse après perte d’une main, sans règle universelle sur les poses volontaires.

- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48445911616)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/playerProstheticsV1.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/playerProstheticsV1.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/playerProstheticsCombatV1.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/playerProstheticsCombatV1.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/ProstheticsWorkshopPanelV1.tsx)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/ProstheticsWorkshopPanelV1.tsx)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48479631360)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/audit/reprise-envois-github-2-20261210/docs/audit-recovery-20261210/final-closure/CLINICAL_ACCESS_CODE_REVIEW_113.json)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/culture-yautja/CORPS_SOINS_ET_COMPAGNONS.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/culture-yautja/CORPS_SOINS_ET_COMPAGNONS.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/approfondissement-systemique-20261207/07-mort-blessures-secours-et-recuperation.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/approfondissement-systemique-20261207/07-mort-blessures-secours-et-recuperation.md)

### 4. Amengi et continuité entre régions

**Observé.** Vingt adaptations natives sont déclarées ; P01 et A01 ont été jouées dans leur scénario borné, tandis que dix-huit autres routes restent à piloter intégralement. Le README culturel fusionné dans main 5aae distingue la bible intégrale non jouable des adaptations natives. P04 reste une escorte à pied et A10 un kit initial.

**Prochain jalon.** Piloter les dix-huit routes et la chaîne GameClient ; raccorder le skiff de P04 et la fabrication d’A10, puis INT-01 en trois niveaux. Maintenir des statuts distincts dans la bible, les JSON et les rapports : spécifié, adapté, joué et certifié.

**Acceptation.** Même propriétaire et individu après retour et reload ; blessure du présent conservée, souvenir ancestral isolé, récompense unique.

**Lore et limites.** Nommer les créations originales ; préserver les références et les capacités des espèces empruntées.

- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/amengi/INTEGRATION_NATIVE_V2.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/amengiNativeHuntV1.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/amengiNativeHuntV1.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/amengiPlayerMedicalV1.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/amengiPlayerMedicalV1.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/amengi/campaigns.json)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/amengi/campaigns.json)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/amengi/INTEGRATION_NATIVE_V2.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/culture-yautja/README.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/culture-yautja/README.md)

### 5. Abordage et réception des survivants

**Observé.** Sur 75fed, la capture au filet, la sécurisation, le retour, l’admission en stase, le largage complet et la recapture sont joués dans des hôtes natifs isolés. Cette qualification de la Réserve reste acquise. Le transport commun du captif, du fret et de la coque jusqu’au clan demeure à qualifier.

**Prochain jalon.** Jouer un abordage furtif puis une extraction sous sabotage, en conservant le même captif et un conteneur embarqué jusqu’au clan.

**Acceptation.** Seuls les individus et objets réellement embarqués arrivent ; reprise sans duplication, création de passager ou téléportation de coque.

**Lore et limites.** Conserver l’identité des navires ; présenter les intérieurs extrapolés comme des adaptations.

- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48401358917)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/shipBoardingNativeResumeV14.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/shipBoardingNativeResumeV14.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/reserveCaptureIntakeV2.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/reserveCaptureIntakeV2.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/approfondissement-systemique-20261207/19-abordage-infiltration-sabotage-extraction.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/approfondissement-systemique-20261207/19-abordage-infiltration-sabotage-extraction.md)

### 6. Compagnons et départs chronologiques

**Observé.** Le V3 intégré raccorde 20 apprentis aux corps et départs natifs : les deux cadets historiques et 18 adultes originaux, avec contrats, entraînement, équipement, état médical et retour. Ces ajouts ne remplacent pas les 36 identités antérieures. La qualification de la chaîne chronologique complète reste ouverte.

**Prochain jalon.** Qualifier les 20 identités dans leur parcours complet, puis suivre deux compagnons du soin au combat, au retour, au reload et au saut temporel ; réévaluer le préavis et distinguer les héritiers.

**Acceptation.** 54 identités de pilotes sans remplacement des 36 anciennes ; chaque apprenti part seulement après ses conditions réelles. Blessure, retrait, secours et équipement restent attachés au même individu après reprise.

**Lore et limites.** Une fiche historique ne recrute ni n’équipe automatiquement son sujet ; un héritier reste un individu distinct.

- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/gameplay/apprentice-native-v3-20261209.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/apprenticeNativeV3.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/apprenticeNativeV3.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/apprenticeDepartureV3.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/apprenticeDepartureV3.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/gameplay/apprentice-native-v3-20261209.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/approfondissement-systemique-20261207/04-compagnons-loyaute-et-lignees.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/approfondissement-systemique-20261207/04-compagnons-loyaute-et-lignees.md)

### 7. IA et mémoire des alarmes

**Observé.** Mimicry local et continuité sont enrichis. Un réseau persistant entre deux postes, avec transmission réelle des alertes et réserve finie de renforts, n’est pas encore qualifié comme parcours complet.

**Prochain jalon.** Créer deux postes, un relais destructible et des renforts finis ; conserver uniquement les messages réellement transmis.

**Acceptation.** Un garde non informé ignore la cible ; couper une radio n’efface pas les messages déjà reçus ; les renforts ne sont pas recréés au reload.

**Lore et limites.** Fonder la perception sur les sens et l’information ; camouflage et vision thermique ne traversent pas universellement les obstacles.

- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/huntSystems.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/huntSystems.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/approfondissement-systemique-20261207/13-ia-ecosystemes-et-memoire.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/approfondissement-systemique-20261207/13-ia-ecosystemes-et-memoire.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/approfondissement-systemique-20261207/17-furtivite-suspicion-alarme-poursuite.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/approfondissement-systemique-20261207/17-furtivite-suspicion-alarme-poursuite.md)

### 8. Armes, économie et ateliers

**Observé.** La récupération de dispositifs et ses 35 tests locaux historiques sont conservées. Le jeu inclut la récupération physique du Smart Disc et la préécoute mimicry séparée du writer. Sur 113fd49e, le job modulaire réussit 634 tests ; le batch de 231 couvre notamment les suites de visée et de poignet, et 15 contrats couvrent le scheduler et son armement. Cette preuve ne certifie ni le port artistique 1:1 ni toute la chaîne perte–réparation.

**Prochain jalon.** Qualifier le disque au sol puis suivre une arme du montage à la perte, à la récupération physique, à la réparation et à la restitution ; vérifier les interruptions sans dupliquer stock ou voix.

**Acceptation.** Incompatibilité refusée, matières et travail conservés, une dépense et une remise après reprise.

**Lore et limites.** Distinguer honneur, rang, faveurs et matériaux ; réparer une arme ne soigne pas son porteur et ne recrée pas ses consommables.

- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48445911471/job/148809360293)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/huntDeviceRecoveryV276.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/huntDeviceRecoveryV276.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/mimicryPreviewV277.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/mimicryPreviewV277.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48479631524)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/approfondissement-systemique-20261207/08-armes-armures-stats-modularite.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/approfondissement-systemique-20261207/08-armes-armures-stats-modularite.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/approfondissement-systemique-20261207/09-economie-provenance-et-circulation.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/approfondissement-systemique-20261207/09-economie-provenance-et-circulation.md)

### 9. Temple, rites et justice

**Observé.** Le Temple reste partiel. Le lot fusionné comprend quatre adultes originaux rencontrés dans le vrai Canvas : traversée pacifique, consentement avant frappe, faits liés aux coups réels et journal de justice persistant. La chaîne complète de preuve, audience et reprise reste à qualifier ; ces rencontres n’ajoutent aucun traumatisme anatomique.

**Prochain jalon.** Qualifier les quatre rencontres, leurs refus et leurs reprises, puis achever le combat, la remise de preuves du Temple et les audiences avec preuve, sans preuve ou sous contrainte.

**Acceptation.** Gestes qualifiants et témoins recevables ; aucune condamnation sans preuve ni dossier répété ; Excel actualisé après le parcours.

**Lore et limites.** Nommer explicitement les créations de clan ; distinguer individu neutre, dissident, exilé et Bad Blood. Aucun rite Blooded ou trophée de campagne n’est attribué par la rencontre technique.

- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/gameplay/bad-blood-native-v3-20261209.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/bloodedTempleV174.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/bloodedTempleV174.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/badBloodNativeV3.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/badBloodNativeV3.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/approfondissement-systemique-20261207/06-honneur-rites-et-bad-blood.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/approfondissement-systemique-20261207/06-honneur-rites-et-bad-blood.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/gameplay/bad-blood-native-v3-20261209.md)

### 10. Carrière The PIT et retour au clan

**Observé.** La carrière existe et la livraison de l’aperçu trouve 201 packs installés, sans manque ni entrée invalide. Cette vérification de contenu ne rejoue pas le préflight historique et ne qualifie pas un rang complet de carrière.

**Prochain jalon.** Qualifier un rang avec les vrais clips, les pièges, la défaite non létale, la victoire, le reload et le retour au clan avant toute extension.

**Acceptation.** Avatar vivant après une défaite non létale ; gain unique ; mêmes rival, équipement et continuité après reprise.

**Lore et limites.** Conserver le roster et la continuité des DLC ; un titre sportif ne confère pas automatiquement un rang rituel.

- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/app/game/systems/pitCampaignCareer.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/app/game/systems/pitCampaignCareer.ts)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/campagne/approfondissement-systemique-20261207/14-the-pit-carriere-rituels-et-resultats.md)
- [Source et preuve](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/19c9127b7605ca4ecb853d49be5691644b03191e/docs/campagne/approfondissement-systemique-20261207/14-the-pit-carriere-rituels-et-resultats.md)


## Lots déjà fusionnés


#### Élément 1

- **sourceCount** : 31
- **integrationPR** : 291
- **merge** : 86fa64f75eca9a109f620591c6a9b9fdddac4679
- **qualifiedHead** : f394b320820891b47d95173e8d775486f92fd851
- **workflowsPassed** : 74
- **workflowsTotal** : 74
- **status** : MERGED
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/291

#### Élément 2

- **sourceCountAfterMerge** : 32
- **integrationPR** : 305
- **merge** : 0165053d205959a1992e29d0fce58ea30dd5cf54
- **qualifiedHead** : 75fed5e1679ea1d480e07877502cde162becc2ad
- **workflowsPassed** : 51
- **workflowsTotal** : 51
- **jobsPassed** : 66
- **jobsTotal** : 66
- **status** : MERGED
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/305

#### Élément 3

- **sourceCountAfterMerge** : 33
- **integrationPR** : 306
- **merge** : 5aae5e8f6d365f3fe7b0d2855f8054d42dde92e9
- **qualifiedHead** : 778910a993cb2a4ab5ffbb254879ea7ed1a57f1b
- **workflowsPassed** : 15
- **workflowsTotal** : 15
- **jobsPassed** : 21
- **jobsTotal** : 21
- **status** : MERGED
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/306

## Consolidation et fusion

- **mergedSourceCount** : 37
- **pendingSourceCount** : 0
- **retainedSourceCount** : 37
- **currentMain** : c8345f74a01ef491f1145fd20d71f72c0cf04766
- **integrationPR** : 311
- **currentAdmittedHead** : 113fd49ef7154a796a44e48d518799c0e2e1127f
- **globalSuccessClaimed** : Oui
- **finalMergeClaimed** : Oui

## Dernier candidat officiel

- **sourceCommit** : daca980d071ca43e1b1a2656bd7d34f39136dc9c
- **tree** : f1c36db381509c92dde9bda0440c2c8874a5e3e6
- **officialGeneratorRun** : 48477372179
- **officialGeneratorStatus** : SUCCESS

### officialArtifact

- **id** : 16368139198
- **bytes** : 1310737
- **sha256** : ebb4d0a6d72d01cc4aefb8632035cb1fa335723c56b1d8759eba19911a71702a

### independentReviews


#### Élément 1

- **path** : /vercel/sandbox/admission-daca/root-review.json
- **bytes** : 7988
- **sha256** : 1d19754ee2d7acf1554b71674dd38e67ecf57f98e9a73ea37aae9b5a6e296d11

#### Élément 2

- **path** : /vercel/sandbox/admission-daca/candidate-review.json
- **bytes** : 32618
- **sha256** : b5b1f533cb3073ae88a8f5d3f48beb9e9f7ae9944a2517bd939f952ab3ddafec
- **admissionHead** : 113fd49ef7154a796a44e48d518799c0e2e1127f

### inventory

- **files** : 6686
- **bytes** : 1296281
- **sha256** : 4c88f56e0f52ac36b9cbd1099ab2fc1b743ac62685b794db0bf7ca69e481d029
- **gitBlob** : 0a0b9564592ef029549f930abaf7eed107316787
- **entryBytes** : 2760850042

### declaration

- **declaredFiles** : 3037
- **allCovered** : Oui
- **allCurrentAppFilesCovered** : Oui
- **admissionState** : ADMITTED_AND_MAIN_MERGED

## Qualification finale

- **status** : SUCCESS
- **sourceCommit** : 113fd49ef7154a796a44e48d518799c0e2e1127f
- **observedAtUtc** : 2026-12-10T06:10:29.782Z

### evidence

- **path** : /vercel/sandbox/qualification-pr311-113fd49e/final-ci-receipt.json
- **bytes** : 116634
- **sha256** : 63cf0b711bfb5e6d7217371fcc50e8d2439c970b1a6aab7ba639504fdc626f78
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/311/checks

### workflows

- **success** : 53
- **failure** : 0
- **pending** : 0
- **cancelled** : 0
- **total** : 53

### jobs

- **success** : 70
- **failure** : 0
- **pending** : 0
- **cancelled** : 0
- **total** : 70
- **scope** : All actually triggered Actions and jobs for the exact admitted head; Vercel statuses are tracked separately.

## Fusion finale

- **status** : MERGED
- **mainCommit** : c8345f74a01ef491f1145fd20d71f72c0cf04766
- **mainTree** : 1c8af6f0dd23d99e4f868a30f59582c4b3cfc118
- **qualifiedHead** : 113fd49ef7154a796a44e48d518799c0e2e1127f
- **observedAtUtc** : 2026-12-10T06:13:35.478513+00:00

### evidence

- **path** : /vercel/sandbox/final-main-c8345f74/GITHUB_MERGE_RECEIPT.json
- **bytes** : 5948
- **sha256** : d2e676586a5d42117131911e63b785e45b34847f6ea1003f85d9317ef783b42c
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/commit/c8345f74a01ef491f1145fd20d71f72c0cf04766
- **openPullRequestsAtObservation** : 0

## État final du déploiement

- **status** : READY_PUBLIC_HTTP_VERIFIED
- **observedAtUtc** : 2026-12-10T07:01:59.069585+00:00

### evidence

- **path** : /vercel/sandbox/production-56n4/PROVIDER_MAIN_ALIAS_FINAL_RECEIPT.json
- **bytes** : 2548
- **sha256** : 3cf5220f18eb64e27f97b61e1d701ff91ec51a17d5ff68faad5e94fed082a04e
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/audit/reprise-envois-github-2-20261210/docs/audit-recovery-20261210/final-closure/PRODUCTION_PROVIDER_FINAL.json
- **newProductionPromoted** : Oui

### publicProduction

- **sourceCommit** : b1d5d76626326cf749312f274d951b87055be869
- **deploymentId** : dpl_56n4GEENDX9LKYmHhKuPcbukz6vQ
- **status** : READY
- **url** : https://yautja-la-longue-chasse.vercel.app
- **providerDeploymentUrl** : https://yautja-la-longue-chasse-kk3wmrv9a-darknigthmares-projects.vercel.app
- **observedAtUtc** : 2026-12-10T06:58:38+00:00
- **readyAtUtc** : 2026-12-10T06:57:44.623000+00:00
- **target** : production
- **manualAliasMutation** : Non

### qualifiedPreview

- **status** : READY
- **sourceCommit** : b1d5d76626326cf749312f274d951b87055be869
- **canonicalSourceCommit** : 98c71781c27bed31c3e8173d0b4a30a98a91471d
- **deploymentId** : dpl_H77EnoDoniHpNxNJPfPawq1nwSxb
- **url** : https://yautja-la-longue-chasse-6y5oariul-darknigthmares-projects.vercel.app

#### evidence

- **path** : /vercel/sandbox/delivery-98c71781-live/protected-http-20261210/PREVIEW_HTTP_RECEIPT.json
- **bytes** : 8436
- **sha256** : dded8602471e171d38d533953d166d831a96c543302b0a56f3aebbe0ec2a3d19

### productionSourceIdentity

- **deliveryCommit** : b1d5d76626326cf749312f274d951b87055be869
- **nativeOriginCommit** : 98c71781c27bed31c3e8173d0b4a30a98a91471d
- **mainCommit** : c8345f74a01ef491f1145fd20d71f72c0cf04766
- **qualifiedPreviewDeploymentId** : dpl_H77EnoDoniHpNxNJPfPawq1nwSxb
- **appInputsIdentical** : Oui
- **buildInputsIdentical** : Oui

#### evidence

- **path** : /vercel/sandbox/production-cutover-plan-98c71781/SOURCE_MAIN_DELIVERY_IDENTITY_FINAL.json
- **bytes** : 19329
- **sha256** : 807681c4039b65245382c1ca4bce8ac5e7444facf9920147df4327285039abc9

### publicHttpVerification

- **status** : PASS_SERVED_PUBLIC_BUILD_AND_IMMUTABLE_FILES
- **observedAtUtc** : 2026-12-10T07:01:59.069585+00:00

#### receipt

- **path** : /vercel/sandbox/production-cutover-plan-98c71781/PUBLIC_HTTP_RECEIPT.json
- **bytes** : 8818
- **sha256** : 30bce15959492a386ec5a919ef98e18bf072507f5c01715a304c9999243ddecc
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/audit/reprise-envois-github-2-20261210/docs/audit-recovery-20261210/final-closure/PUBLIC_HTTP_RECEIPT.json
- **sha256** : 30bce15959492a386ec5a919ef98e18bf072507f5c01715a304c9999243ddecc
- **http200Count** : 9
- **matchedNativeFiles** : 7
- **parsedJsonFiles** : 3
- **matchedImageFiles** : 4
- **freshImageDecodes** : 0
- **scope** : Nine real public HTTP requests. Four image payloads match already decoded source bytes; no new image decoding or production gameplay traversal.

### actualProductionBuild

- **status** : PRODUCTION_BUILD_READY_SOURCE_VERIFIED
- **deliveryCommit** : b1d5d76626326cf749312f274d951b87055be869
- **deploymentId** : dpl_56n4GEENDX9LKYmHhKuPcbukz6vQ
- **observedAtUtc** : 2026-12-10T06:58:11.142Z
- **newBuildObserved** : Oui

#### evidence

- **path** : /vercel/sandbox/production-56n4/PRODUCTION_56_READY_RECEIPT.json
- **bytes** : 9871
- **sha256** : 2ee4773f1aac3c130da42c6f8b10bc678463abd752ba8cdcd8671a2cbfeb2e02
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/audit/reprise-envois-github-2-20261210/docs/audit-recovery-20261210/final-closure/PRODUCTION_BUILD_FINAL.json
- **scope** : Provider build, immutable source identity, compiled CSS, native output guard, final static copy, READY and aliases. Public HTTP and browser checks are separate root-owned evidence.

### reviewedAttestation

- **path** : /vercel/sandbox/production-cutover-plan-98c71781/QUALIFIED_DELIVERY_ATTESTATION_FINAL.json
- **sha256** : c23cb6e5a5456979f3fb8a435698248efd654ab6a3098b8f99aa511037bb5d3a
- **independentReviewSha256** : c5b8444bbe5ecab83c940f10b90c563cb4f1c3a547b1517461e630319e3c130c

## Blessures, lieux de soins et prothèses

- **playedJourney** : Checkpoint déclaré juste avant l’impact : frappe native du Guardian, Second Wind, perte du bras droit en mode sévère, retour atomique avec un seul trauma, marche vers l’infirmerie, reconstruction gratuite, même dossier après reload et mouvement réellement repris.

### locations


#### Élément 1

- **place** : Maison des soins du clan, atelier de reconstruction
- **presence** : Entrer et rejoindre le soigneur.
- **services** : Diagnostic, stabilisation, restauration naturelle d’un membre réparable, réparation, reconstruction médicale et pose volontaire.

#### Élément 2

- **place** : Infirmerie du vaisseau personnel
- **presence** : Atteindre physiquement le poste de traitement.
- **services** : Soins essentiels, réparation et reconstruction médicale standard.

### rules

- **essentialCareCostMarks** : 0
- **electiveHealthyArmOrLegCostMarks** : 40
- **electiveHealthyEyeCostMarks** : 30
- **electivePlacementRequiresClanWorkshop** : Oui
- **electivePlacementRequiresExplicitConsent** : Oui
- **electiveTraditionalistStandingPenalty** : -4
- **penaltyFrequency** : Une seule fois par emplacement.
- **alreadyBadBloodException** : Oui
- **honorOrRankLoss** : Non
- **automaticBadBlood** : Non
- **traditionalistStandingScope** : Score local persistant et affichage de l’atelier ; aucun effet général qualifié sur prix, recrutement ou dialogues.
- **persistentRecords** : Traumas, perte anatomique, prothèse et reçus persistants. La reconstruction ne transforme pas une amputation en repousse naturelle.

### actualGameplayEffects

- **ordinarySpeedInjured** : 0.94
- **ordinarySpeedStabilized** : 0.97
- **ordinarySpeedTreatedFunctionalProsthesisOrAssisted** : 1
- **stacking** : Non
- **configuration** : Figée au départ.
- **connectedContexts** : Déplacement ordinaire HuntCanvas ; Réserve à pied hors esquive et monture ; présent Amengi.
- **unconnectedOrUnchanged** : Marche du pont et du clan non raccordée. Armes disponibles, dégâts et précision inchangés. Aucun pouvoir spécial d’implant qualifié.
- **meaningOfRestoredFunction** : État clinique rétabli et suppression du ralentissement ordinaire.
- **amengiBoundary** : Le présent Amengi conserve le dossier et fige son mode au départ. Échec avec Second Wind : trauma générique grave possible, sans amputation anatomique inventée. Les souvenirs ancestraux n’écrivent pas le dossier présent. Six cas métier vérifiés sur AD2 ; aucune chaîne clinique navigateur complète Amengi revendiquée.

### currentVerifiedExecution

- **status** : SUCCESS
- **label** : Exécution médicale vérifiée sur 113fd49e (2026-12-10)
- **source** : 113fd49ef7154a796a44e48d518799c0e2e1127f
- **qualifiedHead** : 113fd49ef7154a796a44e48d518799c0e2e1127f
- **executedSourceCommit** : 113fd49ef7154a796a44e48d518799c0e2e1127f
- **actualCheckoutCommit** : 113fd49ef7154a796a44e48d518799c0e2e1127f
- **sourceTree** : 1c8af6f0dd23d99e4f868a30f59582c4b3cfc118
- **sourceBindingVerified** : Oui
- **observedAtUtc** : 2026-12-10T05:43:47.959403+00:00
- **runId** : 48479631360
- **jobId** : 148923709024
- **artifactId** : 16370920959
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48479631360
- **jobUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48479631360/job/148923709024

#### receipt

- **path** : /vercel/sandbox/qualification-pr311-113fd49e-medical/CLINICAL_113_FINAL_RECEIPT.json
- **bytes** : 7449
- **sha256** : 011b2a69fadf082e7b885ba52faac105f45a50535632908c6e4bad86c31bb877
- **receiptPath** : /vercel/sandbox/qualification-pr311-113fd49e-medical/CLINICAL_113_FINAL_RECEIPT.json
- **receiptSha256** : 011b2a69fadf082e7b885ba52faac105f45a50535632908c6e4bad86c31bb877

#### originalClinicalReceipt

- **path** : /vercel/sandbox/qualification-pr311-113fd49e-medical/CLINICAL_113_FINAL_RECEIPT.json
- **bytes** : 7449
- **sha256** : 011b2a69fadf082e7b885ba52faac105f45a50535632908c6e4bad86c31bb877

#### auditSchemaMappingReceipt

- **path** : /vercel/sandbox/qualification-pr311-113fd49e-medical/CLINICAL_113_AUDIT_SCHEMA_MAPPING.json
- **sha256** : 5ea451f24b29c4627ad05aa732413ecaa31e4ddc4f2b25a5cac5194b801003d8
- **nativeTestsPassed** : 47
- **shipAndClanChecksPassed** : 19
- **injuryReturnCareReloadChecksPassed** : 12
- **verifiedSourceEntries** : 2609
- **verifiedSourceBytes** : 65783145
- **verifiedCaptures** : 3
- **shipAndClanReloads** : 2
- **injuryChainReloads** : 1
- **browserErrors** : 0
- **missingAssets** : 0

#### observedClinicalResult

- **initialAnatomicalTraumas** : 0

#### nativeStrike

- **version** : 1
- **missionId** : ruins-ancient-guardian
- **attackId** : guardian-blade
- **slot** : right-arm
- **encounterRun** : 0
- **mode** : severe
- **severity** : severed
- **observedAtSeconds** : 12.900000000000045
- **healthBefore** : 8
- **appliedDamage** : 34
- **maxHealth** : 160
- **secondWindTriggered** : Oui
- **recordedTraumas** : 1
- **persistentSlot** : right-arm
- **underlyingLossRemainsAfterTreatment** : Oui

#### installedProsthesis

- **modelId** : clan-arm
- **reason** : medical
- **installedAt** : 2026-12-10T05:37:46.813Z
- **damaged** : Non

#### intervention

- **id** : prosthetics:_r_1d_:2:1
- **revision** : 3
- **action** : restore
- **slot** : right-arm
- **modelId** : clan-arm
- **reason** : medical
- **mode** : Non établi
- **cost** : 0
- **standingDelta** : 0
- **at** : 2026-12-10T05:37:46.813Z
- **locationId** : ship-medbay
- **freeTreatment** : Oui
- **clinicalHistoryRetained** : Oui
- **actualMovementAfterDocumentReload** : Oui

#### evidenceScope

- One declared native pre-impact Guardian encounter; the fixture has no anatomical trauma before the played strike. This is not an entire campaign qualification.
- The first station journey includes declared injured saves; the second separately plays the injury, return, physical treatment and movement.
- No new Next production, artwork calibration or physical controller qualification is implied.
- The three prosthesis catalogue models remain reference-only; movement recovery does not prove a reconstructed weapon capability or a complete modular visual.
- The audio producer transition and The Isles qualification belong to their separate reports.
- **newGameExecutionPerformedByThisCorrection** : Non

### limits

- Checkpoint déclaré avant l’impact, puis blessure native, retour, soin, reload et mouvement : cette preuve ne couvre pas une campagne entière.
- La perte anatomique demeure ; la prothèse médicale ne prouve ni repousse ni restauration d’une capacité d’arme spécifique.
- Le score traditionalistStanding est persistant et affiché ; aucune réaction générale de PNJ, prix, quête ou recrutement n’est démontrée.
- Les rencontres Bad Blood V3 héritent des paramètres cliniques ; six cas ciblés les vérifient, sans créer de nouveau trauma anatomique.
- Aucune certification visuelle des prothèses ou fidélité artistique globale 1:1.

### currentAccessCodeReview

- **status** : EXACT_SOURCE_CODE_REVIEW_COMPLETE_NO_NEW_GAMEPLAY_EXECUTION
- **sourceCommit** : 113fd49ef7154a796a44e48d518799c0e2e1127f
- **mainCommit** : c8345f74a01ef491f1145fd20d71f72c0cf04766

#### homeworld

- **buildingId** : clan-lodge
- **buildingDisplayedName** : Maison des délégations
- **district** : clans
- **outsideInteraction** : Entrer · Maison des délégations
- **insideServiceId** : medbay-service
- **insideServiceDisplayedName** : Maison des soins
- **npcDisplayedName** : Soigneuse des délégations

#### route

- Entrer dans la Maison des délégations.
- Marcher jusqu’au point physique Maison des soins.
- Interagir avec ce point puis choisir Accéder au service.
- **panelEyebrow** : Maison des soins · chambre de reconstruction
- **panelHeading** : Retrouver la chasse
- **presence** : The saved location must belong to this save owner and the native actor must be near the original service point inside clan-lodge. Merely opening a menu does not establish presence.

#### youthRestriction

- **displayedLabel** : Formation préalable requise
- **condition** : A save with a prologue remains in youth appearance/access mode until getChronicleRank(prologue.chronicle) is blooded, adjutant, elite, elder or ancient.

#### servicesLocked

- armory
- customization
- training
- medbay
- pit
- **legacyWithoutPrologue** : Existing adult access remains available when prologue is absent.
- **notUniversalEarlyCampaignAccess** : Oui
- **evidenceBoundary** : The current station browser proof begins at the declared interior entrance and walks to the real service. The exterior building entry path was established by code reading here; it was not a newly executed exterior journey.

#### ship

- **roomId** : medical-bay
- **roomDisplayedName** : Baie médicale

#### route

- Depuis le débrief, Retour au vaisseau.
- Ouvrir Plan du vaisseau puis choisir Baie médicale.
- Depuis Passerelle de navigation : ascenseur nord vers Galerie des trophées, puis porte est vers Baie médicale.
- Confirmer les passages de porte réels pendant la marche guidée.
- Rejoindre le poste si nécessaire, puis Utiliser · Baie médicale.
- **panelEyebrow** : Infirmerie du vaisseau
- **panelHeading** : Retrouver la chasse
- **controls** : Use the displayed interaction binding or its button; keyboard bindings can be customized.
- **presence** : The native actor must approach the medical station; every intervention rechecks the real position.
- **careScope** : Essential free treatment and reconstruction are available onboard. Elective replacement requires the clan workshop.
- **evidenceBoundary** : This native walking/door/service chain was actually executed in the distinct official 113 medical run; no new run was made for this note.

#### youthAnatomicalCrossCheck

- **ordinaryHuntInputGate** : GameClient disables playerTraumaEnabledV1 unless evaluateClanShipAccess allows autonomous operations and the first jungle-vey is already completed.
- **independentSettlementGate** : GameClient passes protectedEncounter=true when the same clan-ship rank gate refuses access, and during the first incomplete jungle-vey.
- **settlementConsequence** : settlePlayerProstheticsHuntV1 ignores anatomical evidence in a protected encounter and playerTraumaFromFailedHuntV1 returns no generic incapacity for a protected encounter.
- **rankRelation** : evaluateClanShipAccess uses the same blooded/adjutant/elite/elder/ancient rank list; a valid campaign locked by the youth medical gate is protected against the ordinary native anatomical event.
- **otherWritersRead** : Amengi rejects anatomical evidence outright; Reserve and capture writers author torso severe-incapacitation records rather than severing evidence.
- **establishedConclusion** : No native pre-Blooded limb-loss write is established along these reviewed campaign paths. The ordinary hunt is protected both before the hit observer and at settlement.
- **remainingPriority3Criterion** : Do not infer universal access for every possible non-anatomical youth incapacity, imported save, future scene or future medical writer. Their early-care/recovery route remains a specific coverage criterion until individually established.
- **noPostQualificationCodeChange** : Oui

#### limits

- This is a derived code-reading note; the official medical receipt, ZIP, source proof and package index remain unchanged.
- It does not certify final prosthetic art or additional weapon functionality.
- It does not create or presume a production READY or public HTTP result.

#### evidence

- **reviewPath** : /vercel/sandbox/clinical-access-code-review-113fd49e.json
- **reviewSha256** : 0e842cae274211ac94703c72f7eb3b42e786d6b244c9e7992511b84c4f13507a
- **reviewBytes** : 14207
- **qualifiedHead** : 113fd49ef7154a796a44e48d518799c0e2e1127f
- **kind** : EXACT_SOURCE_CODE_REVIEW_NOT_NEW_EXECUTION
- **plannedEvidenceUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/audit/reprise-envois-github-2-20261210/docs/audit-recovery-20261210/final-closure/CLINICAL_ACCESS_CODE_REVIEW_113.json

## Aperçu servi et production publique

- **status** : READY_PUBLIC_HTTP_VERIFIED
- **observedAtUtc** : 2026-12-10T07:01:59.069585+00:00

### evidence

- **path** : /vercel/sandbox/production-56n4/PROVIDER_MAIN_ALIAS_FINAL_RECEIPT.json
- **bytes** : 2548
- **sha256** : 3cf5220f18eb64e27f97b61e1d701ff91ec51a17d5ff68faad5e94fed082a04e
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/audit/reprise-envois-github-2-20261210/docs/audit-recovery-20261210/final-closure/PRODUCTION_PROVIDER_FINAL.json
- **newProductionPromoted** : Oui

### publicProduction

- **sourceCommit** : b1d5d76626326cf749312f274d951b87055be869
- **deploymentId** : dpl_56n4GEENDX9LKYmHhKuPcbukz6vQ
- **status** : READY
- **url** : https://yautja-la-longue-chasse.vercel.app
- **providerDeploymentUrl** : https://yautja-la-longue-chasse-kk3wmrv9a-darknigthmares-projects.vercel.app
- **observedAtUtc** : 2026-12-10T06:58:38+00:00
- **readyAtUtc** : 2026-12-10T06:57:44.623000+00:00
- **target** : production
- **manualAliasMutation** : Non

### qualifiedPreview

- **status** : READY
- **sourceCommit** : b1d5d76626326cf749312f274d951b87055be869
- **canonicalSourceCommit** : 98c71781c27bed31c3e8173d0b4a30a98a91471d
- **deploymentId** : dpl_H77EnoDoniHpNxNJPfPawq1nwSxb
- **url** : https://yautja-la-longue-chasse-6y5oariul-darknigthmares-projects.vercel.app

#### evidence

- **path** : /vercel/sandbox/delivery-98c71781-live/protected-http-20261210/PREVIEW_HTTP_RECEIPT.json
- **bytes** : 8436
- **sha256** : dded8602471e171d38d533953d166d831a96c543302b0a56f3aebbe0ec2a3d19

### productionSourceIdentity

- **deliveryCommit** : b1d5d76626326cf749312f274d951b87055be869
- **nativeOriginCommit** : 98c71781c27bed31c3e8173d0b4a30a98a91471d
- **mainCommit** : c8345f74a01ef491f1145fd20d71f72c0cf04766
- **qualifiedPreviewDeploymentId** : dpl_H77EnoDoniHpNxNJPfPawq1nwSxb
- **appInputsIdentical** : Oui
- **buildInputsIdentical** : Oui

#### evidence

- **path** : /vercel/sandbox/production-cutover-plan-98c71781/SOURCE_MAIN_DELIVERY_IDENTITY_FINAL.json
- **bytes** : 19329
- **sha256** : 807681c4039b65245382c1ca4bce8ac5e7444facf9920147df4327285039abc9

### publicHttpVerification

- **status** : PASS_SERVED_PUBLIC_BUILD_AND_IMMUTABLE_FILES
- **observedAtUtc** : 2026-12-10T07:01:59.069585+00:00

#### receipt

- **path** : /vercel/sandbox/production-cutover-plan-98c71781/PUBLIC_HTTP_RECEIPT.json
- **bytes** : 8818
- **sha256** : 30bce15959492a386ec5a919ef98e18bf072507f5c01715a304c9999243ddecc
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/audit/reprise-envois-github-2-20261210/docs/audit-recovery-20261210/final-closure/PUBLIC_HTTP_RECEIPT.json
- **sha256** : 30bce15959492a386ec5a919ef98e18bf072507f5c01715a304c9999243ddecc
- **http200Count** : 9
- **matchedNativeFiles** : 7
- **parsedJsonFiles** : 3
- **matchedImageFiles** : 4
- **freshImageDecodes** : 0
- **scope** : Nine real public HTTP requests. Four image payloads match already decoded source bytes; no new image decoding or production gameplay traversal.

### actualProductionBuild

- **status** : PRODUCTION_BUILD_READY_SOURCE_VERIFIED
- **deliveryCommit** : b1d5d76626326cf749312f274d951b87055be869
- **deploymentId** : dpl_56n4GEENDX9LKYmHhKuPcbukz6vQ
- **observedAtUtc** : 2026-12-10T06:58:11.142Z
- **newBuildObserved** : Oui

#### evidence

- **path** : /vercel/sandbox/production-56n4/PRODUCTION_56_READY_RECEIPT.json
- **bytes** : 9871
- **sha256** : 2ee4773f1aac3c130da42c6f8b10bc678463abd752ba8cdcd8671a2cbfeb2e02
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/audit/reprise-envois-github-2-20261210/docs/audit-recovery-20261210/final-closure/PRODUCTION_BUILD_FINAL.json
- **scope** : Provider build, immutable source identity, compiled CSS, native output guard, final static copy, READY and aliases. Public HTTP and browser checks are separate root-owned evidence.

### reviewedAttestation

- **path** : /vercel/sandbox/production-cutover-plan-98c71781/QUALIFIED_DELIVERY_ATTESTATION_FINAL.json
- **sha256** : c23cb6e5a5456979f3fb8a435698248efd654ab6a3098b8f99aa511037bb5d3a
- **independentReviewSha256** : c5b8444bbe5ecab83c940f10b90c563cb4f1c3a547b1517461e630319e3c130c

## Sources primaires et règles propres au jeu

- **conclusion** : Des exemples cybernétiques officiels existent. Les sources primaires retenues n’établissent pas une interdiction universelle des prothèses volontaires chez tous les Yautja.
- **designChoices** : Le coût électif de 30/40 marques, le compteur traditionaliste −4 une fois par membre et l’exemption locale des Bad Blood sont des règles du jeu, pas un barème canonique universel. Les soins essentiels coûtent zéro et ne diminuent ni honneur ni rang.

### references


#### Élément 1

- **source** : IllFonic — The Jotun Predator Has Arrived
- **date** : 2026-01-20
- **url** : https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412
- **scope** : Main perdue et prothèse cybernétique. Son rejet est décrit en lien avec sa soif de sang ; aucune interdiction universelle de la prothèse n’en est déduite.

#### Élément 2

- **source** : IllFonic — Patch Notes 2.42, Bionic Predator
- **url** : https://forum.predator.illfonic.com/t/patch-notes-2-42/28894
- **scope** : Exemple cybernétique officiel ; ne prouve pas une interdiction générale.

#### Élément 3

- **source** : NECA — Stone Heart, Concrete Jungle
- **url** : https://store.necaonline.com/products/predator-7-scale-action-figure-concrete-jungle-stone-heart-predator
- **scope** : Transformation cybernétique sous licence ; pas une approbation générale des poses volontaires par les clans.

## Rapprochement avec l’audit franchise

- **sourceLibraryFileId** : libfile_867f7b18f4188191b266fbd9a8dd52fa
- **name** : Yautja_Audit_Franchise_et_Projet_2026-12-09.zip
- **url** : https://chatgpt.com/library?file_id=libfile_867f7b18f4188191b266fbd9a8dd52fa&account_id=personal
- **sourceDate** : 2026-12-09
- **projectBaseline** : 86fa64f75eca9a109f620591c6a9b9fdddac4679
- **reviewedRows** : 192
- **scope** : Ces 192 lignes du classeur ne comportent pas de capture ou reçu probant. Ce constat ne signifie pas que tous les assets du dépôt sont absents.
- **effectOnPriorityRanking** : Aucun changement de rang, de statut runtime ou de qualification ; rapprochement documentaire seulement.

## Limites vérifiées

- **sharedCalibrationProfiles** : 0
- **amengiNativeMissions** : 20
- **amengiFullyPilotedRoutes** : 2
- **amengiRemainingUnpilotedRoutes** : 18

### amengiQualifiedMissionIds

- AME-P-M01
- AME-A-M01
- **fullBiblePlayable** : Non
- **fullGameClientAmengiCoverage** : Non
- **prosthesisVisualQualification** : Non
- **limbSpecificWeaponAbilityRestored** : Non

## Provenance des contributions

- **count** : 37
- **merged** : 37
- **pending** : 0
- **admission** : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/qa/current-integration-20261208/admission.json

### ancestryEvidence

- **path** : /vercel/sandbox/final-main-c8345f74/GITHUB_MERGE_RECEIPT.json
- **bytes** : 5948
- **sha256** : d2e676586a5d42117131911e63b785e45b34847f6ea1003f85d9317ef783b42c

### mainIdentityEvidence

- **path** : /vercel/sandbox/production-cutover-plan-98c71781/SOURCE_MAIN_DELIVERY_IDENTITY_FINAL.json
- **bytes** : 19329
- **sha256** : 807681c4039b65245382c1ca4bce8ac5e7444facf9920147df4327285039abc9

### sourceHeads


#### Élément 1

- **number** : 231
- **head** : 332343cb2fac64a05a6748e1fa418efc5a5f0008
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/231

#### Élément 2

- **number** : 252
- **head** : e509330c016fe38ff6dff4f32bc380632f25e6c1
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/252

#### Élément 3

- **number** : 264
- **head** : e9adfef579b2b290d6e709976b3ee1d231e473d5
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/264

#### Élément 4

- **number** : 265
- **head** : 35fe86b1b28f458b3d086fe79f97b704bade1ddc
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/265

#### Élément 5

- **number** : 266
- **head** : c082a3b50d151f07856d4307a94f8ec6cbf89892
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/266

#### Élément 6

- **number** : 267
- **head** : 6dba1779ac733f1c1893a4b5de2642891e1ae2e4
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/267

#### Élément 7

- **number** : 268
- **head** : 582cfbdae292e6f0556a55760891b437371b55db
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/268

#### Élément 8

- **number** : 269
- **head** : 9aa0c4a1bdce9655d46c5b06d5b3ecfa899d9bf4
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269

#### Élément 9

- **number** : 270
- **head** : c0194a9020bf558e621d0930eb703f64c6e66b88
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270

#### Élément 10

- **number** : 278
- **head** : 2401e5deb66362e79923b4b6aa7dbf9cf13c3cbc
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/278

#### Élément 11

- **number** : 279
- **head** : 88ca2a3e0a5b97cfd90353a9450bde44624602d1
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/279

#### Élément 12

- **number** : 280
- **head** : 1d0f21456add215cf3b14cbb1df7a263b02a633a
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/280

#### Élément 13

- **number** : 281
- **head** : d24c1e4dfabac3243a5ab9a28b30413cb7b5180d
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/281

#### Élément 14

- **number** : 282
- **head** : ed96b2ab1039013e0119c39b58b4b91dc519e3d2
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/282

#### Élément 15

- **number** : 283
- **head** : 33220c2076147dc45b5c0e594bf39873a42279b7
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/283

#### Élément 16

- **number** : 284
- **head** : 83f9fdc2942f3b44ffd5a0e81fd0e04698851519
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/284

#### Élément 17

- **number** : 285
- **head** : d9ec4fa3a23149bab47498bc272b4db9bdbc8b55
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/285

#### Élément 18

- **number** : 287
- **head** : cf14bccebc86dd692415ffb444cefc86a84ef201
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/287

#### Élément 19

- **number** : 288
- **head** : 05fb8d1dd35936e743440a5ddb0a2c20b7d601f9
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/288

#### Élément 20

- **number** : 289
- **head** : 99489b58ce7e626a1ca0e66cb51f15cf798bd23d
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/289

#### Élément 21

- **number** : 290
- **head** : 8d82b8977787bfda693502f35849f412cec5a3fe
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/290

#### Élément 22

- **number** : 292
- **head** : f42716b0187e5d555828020953809e407c070e6e
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/292

#### Élément 23

- **number** : 293
- **head** : a95e472a36dfe45818dd47ca11e0d85c6587f4b0
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/293

#### Élément 24

- **number** : 294
- **head** : f305d2e1b3f15c892ab2811c6a151bb1d87cdf94
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/294

#### Élément 25

- **number** : 295
- **head** : ba3d4340d1787fd05c2f9fad08062765f8f1ac46
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/295

#### Élément 26

- **number** : 296
- **head** : d1931effbb491a6f3a667d66b6941ddc9a29f1ef
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/296

#### Élément 27

- **number** : 298
- **head** : b365b59cfc6bc5b2a423d6acf3612ae5c9d09800
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/298

#### Élément 28

- **number** : 299
- **head** : a17400c39c648524de5febb160fbd6954a6adaec
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/299

#### Élément 29

- **number** : 300
- **head** : 512abc8f8fb072610d182e327ba7a9e9fa10116c
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/300

#### Élément 30

- **number** : 301
- **head** : bc371ce5ec9a05b6293bc98e5fa6ba38ea2733fd
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/301

#### Élément 31

- **number** : 302
- **head** : c3857b55ffa144aaa92fe68a828ddac14988471d
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/302

#### Élément 32

- **number** : 303
- **head** : 5995d718ede15852bba072e5a8230fa580f45224
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/303

#### Élément 33

- **number** : 304
- **head** : 2ff5cdd226b0d27cb380e76ebdfc54437954aeaf
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/304

#### Élément 34

- **number** : 307
- **head** : 5cbc1dbfab3122d64bb184c08f475cfc627c8bc4
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/307

#### Élément 35

- **number** : 308
- **head** : 636432384922ca3858512948148b37dfa4bb7f83
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/308

#### Élément 36

- **number** : 309
- **head** : 07b90735663adae2a94fa65cdc34b1321772ec35
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/309

#### Élément 37

- **number** : 310
- **head** : 4424afec33262f5b02f1e099a0a2cae6e0196885
- **retainedInAncestry** : Oui
- **pullRequestUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/pull/310
- **versionedAdmissionUrl** : https://github.com/darknigthmare/yautja-la-longue-chasse/blob/113fd49ef7154a796a44e48d518799c0e2e1127f/docs/qa/current-integration-20261208/admission.json
- **admissionCommit** : 113fd49ef7154a796a44e48d518799c0e2e1127f
- **admissionGitBlob** : 21afb3c942654bad9de318edbf4736e587faa0ef

## Qualification historique exacte de 19c

- **status** : PARTIAL_SUCCESSES_WITH_ISLES_FAILURE_CORRECTION_PENDING
- **globalSuccessClaimed** : Non
- **mergeMainClaimed** : Non

### v112

- **runId** : 48445910922
- **nativeJobId** : 148809357562
- **mountedJobId** : 148809357262
- **nativeTests** : 510

#### nativeBatches

- 456
- 17
- 19
- 18
- **mountedBrowserChecks** : 67

#### mountedBreakdown

- **mechanics** : 22
- **harvestPreview** : 18
- **lifecycle** : 12
- **atlas** : 15
- **nativeCheckout** : 873087f8a3cd884677fc764a2fe88495da11d661
- **nativeCheckoutTree** : 2dafaeab5d423b4dd764472e9c98bca81376da76
- **nativeTreeEquals19c** : Oui
- **mountedReportsDeclare** : 19c9127b7605ca4ecb853d49be5691644b03191e
- **sourceFilesRehashed** : 17
- **sourceBytesRehashed** : 1944328
- **harvestCapturesVerified** : 18
- **nativeAssetGitIdentitiesVerified** : 157
- **nativeTypecheckLintWorkbookCpuSteps** : SUCCESS
- **groundRecipes** : STRUCTURALLY_REVIEWED_AND_ADMITTED_NOT_EXECUTED
- **wholeGameClientCountNotAdded** : Oui

#### receipts

- **native** : /tmp/qualification-pr311-19c9127b/v112-native/receipt.json
- **mounted** : /tmp/qualification-pr311-19c9127b/v112-mounted/MOUNTED_V112_FINAL_REVIEW.json
- **mountedSha256** : 40e52fc16dc4b215635835095593599e16e72b815209925bb369127eb7fd18c6
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48445910922

### arsenal

- **runId** : 48445911471
- **jobId** : 148809360293
- **status** : SUCCESS
- **actualCheckoutCommit** : 19c9127b7605ca4ecb853d49be5691644b03191e
- **tests** : 626

#### batches

- 231
- 199
- 189
- 7
- **failed** : 0
- **skipped** : 0
- **aimPassed** : 24
- **wristPassed** : 5
- **scope** : Les 24 et 5 cas sont inclus dans le batch 231, lui-même inclus dans les 626. Aucun cumul entre versions ou preuve artistique.

#### receipt

- **path** : /tmp/qualification-pr311-19c9127b/successes/arsenal/receipt.json
- **sha256** : 9663bad0883a917a39fe1e597c41937f15fea6dff144c472836e2fb021575650

#### checkoutReceipt

- **path** : /tmp/qualification-pr311-19c9127b/successes/arsenal/checkout-identity.json
- **sha256** : ed810002761a3e280c5962adf72d1cd660675ac375c38c9ce678f67553cc8275
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48445911471

### theIsles

- **runId** : 48445911471
- **jobId** : 148809360976
- **status** : FAILURE
- **recipeGuards** : 16
- **passed** : 6
- **expected** : 21
- **sourcesIdentical7f19c** : 970
- **diagnosis** : La séquence attendait le Roar distant et un relevé d’état avant Growl ; les 348 ms de double audio sur B se situaient entre deux rendus espacés de 681,1 ms.
- **roarReceiveToGrowlSendMs** : 1734.3
- **positiveOverlapBMs** : 348
- **frameGapBMs** : 681.1001
- **positiveObservedSpanAMs** : 264.3
- **noOomOrCrashDemonstrated** : Oui
- **patchSource** : bb237ada04ec487bbfd3c4ae2b380582a8cbe180
- **patchScope** : Premier Roar isolé inchangé, attente de fin et du stop naturels lié au même pair/session/séquence, puis nouveau scénario armé avec second Roar et Growl publics parallèles. La barrière conditionnelle n’est pas présentée comme une garantie de rendu supplémentaire.
- **checksPreserved** : 21
- **assertionsPreserved** : 59
- **nodeCheck** : PASS
- **browserCorrectedVerdict** : PENDING

#### correctionReceipt

- **path** : /tmp/integration307-310-20261209/corrections-isles-overlap-19c9127b/CORRECTION_RECEIPT.json
- **sha256** : ddc2db6d8f944c4465897430bc3d3366ac6bdfda667e7de06f03133a853fe2a7

#### independentReview

- **path** : /tmp/integration307-310-20261209/corrections-isles-overlap-19c9127b/INDEPENDENT_REVIEW.json
- **sha256** : d3c8a0d6db4cd709000b7255ccc082fb8befdd06f791737ebece48d93278b4ad
- **status** : PASS
- **reportedBy** : prosthesis_lore
- **historical7fPass** : 21/21 multiclient + 13/13 receiver, conservés séparément
- **url** : https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48445911471

### globalWorkflowResults

- **success** : 52
- **failure** : 1
- **total** : 53
- **source** : 19c9127b7605ca4ecb853d49be5691644b03191e
- **soleFailure** : The Isles multiclient
- **provenance** : Conclusion complète transmise par root le 10 décembre 2026 ; aucun PASS global.

## Provenance de la reconstruction et périmètre de vérification

Ce document provient d’un nouveau générateur identifié après l’indisponibilité du poste. Il ne prétend pas être le fichier de 160 Ko ni le générateur de 36 Ko perdus. Les quatre anciennes versions sauvegardées restent distinctes. Le JSON compagnon conserve le modèle préparatoire du 9 décembre à 20:58 UTC comme historique, sans lui attribuer les résultats récents.

Les contrôles structurels préservent les cinq feuilles du classeur Git de référence, leurs cinq formules et valeurs mémorisées, leurs 90 liens et relations. Il n’y a ni recalcul Excel, ni ouverture dans Excel natif, ni nouveau test du jeu par le programme d’export.

## Annexe — audit initial, baseline 421688b0, conservé intégralement

Le texte ci-dessous est historique. Ses statuts ne remplacent pas l’état actualisé en tête de ce rapport.

---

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
