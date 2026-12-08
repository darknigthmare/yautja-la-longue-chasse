# Addendum de reprise : dix priorités vérifiables

**Lecture du 8 décembre 2026 — code, bible R7 et classeurs rapprochés.** Cet addendum actualise les actions à mener sans réécrire les preuves historiques. La priorité est de fermer des parcours jouables et de qualifier leurs références, en conservant la distinction entre conception, code présent, test exécuté et validation artistique.

## Périmètre et versions

Le socle relu est `298fab71e2a238288160c7dd3d3b4817e056879f` (PR #291). Les têtes #267, #270, #289, #290 et #292 ci-dessous désignent le rapprochement en cours. Leur présence dans ce rapport ne certifie ni leur fusion, ni leurs résultats après fusion. Le compte rendu final de l’intégration devra rattacher les nouveaux tests au commit résultant.

| PR | Tête concernée |
|---|---|
| #267 | `e3222da6b7f63512127d00689eb9d182ec2a5b4d` |
| #270 | `1fb989279a93e86fadc93b76b4f3b93299e5996b` |
| #289 | `99489b58ce7e626a1ca0e66cb51f15cf798bd23d` |
| #290 | `0f3aa75423a083ddef066fdeb82fe8bfb97fea01` |
| #292 | `a87c9d81f3b6db1194100e0f73f279c155086e2e` |

Les constats de code reposent sur la lecture des fichiers cités. Les preuves techniques déjà présentes dans [la reprise historique](REPRISE_20261208.md), [sa qualification](QUALIFICATION_REPRISE_20261208.md) et [ses données](reprise-evidence.json) conservent leur périmètre et leur version. Cet audit n’ajoute aucun test de gameplay ni aucune validation artistique. Il vérifie en revanche les données et le recalcul du nouveau classeur.

## État de reprise complémentaire du 8 décembre 2026

Le complément médical des Réserves a été intégré par `544df2889eb4a1519b34bf4303f28ff39a097b27`, depuis `aa0e14e92a0cfb1711378033bd6067d0ee8bf9ed`. Il raccorde les deux terrains au dossier versionné, au bilan atomique, à la reprise sans double traumatisme et aux soins essentiels. **32 tests ciblés réussissent : huit nouveaux et 24 existants.** Ces résultats proviennent de la qualification du complément, recoupée avec [reserve-hunt-medical-v1.md](../gameplay/reserve-hunt-medical-v1.md). Ils ne sont pas attribués à l’audit de classeur.

La continuité des Réserves n’est donc plus un développement absent dans la priorité 3. La suite concrète consiste à éprouver le parcours navigateur complet sur l’intégration, puis à produire et examiner les modèles modulaires. La recette visuelle est encore en cours à ce point de reprise ; le statut artistique reste `reference-only`. Faute de localisation précise des coups, les Réserves peuvent produire un traumatisme sérieux du tronc lors d’une véritable mise hors combat, **sans amputation**. Cette règle respecte l’information réellement produite par ces simulations.

La tête de la PR #290 a également avancé vers `0f3aa75423a083ddef066fdeb82fe8bfb97fea01` et se trouve en cours d’intégration. Les constats historiques conservent leur socle `298fab71e2a2` ; les compléments ci-dessus sont identifiés séparément pour éviter de les certifier sous une version antérieure.

## Trois corrections au suivi initial

Le fichier [PRIORITES_YAUTJA_20261208.csv](PRIORITES_YAUTJA_20261208.csv) et [audit-data.json](audit-data.json) restent des instantanés initiaux. Plusieurs formulations y sont dépassées ; ils ne doivent plus servir seuls à planifier le travail. La nouvelle liste est [PRIORITES_YAUTJA_REPRISE_20261208.csv](PRIORITES_YAUTJA_REPRISE_20261208.csv).

1. **Le tribunal a déjà reçu la correction sur l’absence de preuve.** `honorTribunalV147.ts` acquitte lorsqu’aucun élément à charge n’est établi. Il faut maintenant éprouver ensemble preuve, contrainte, acte volontaire, réparation et absence de duplication de dossier ; annoncer le même défaut comme non corrigé serait inexact.
2. **La carrière The PIT existe déjà.** `PitCampaignCareer.tsx`, `pitCampaignCareer.ts` et `pitCampaignCareerSave.ts` définissent six rangs, 18 épreuves et un registre rattaché au propriétaire de campagne. La progression hors ordre, le propriétaire différent et le gain rejoué ont des garde-fous dans le code. Ce qui reste ouvert concerne la qualification des contenus, des combats, des animations, de la réception des gains et du parcours physique. L’ensemble INT-03 de la bible étend cette base ; il ne remplace pas une carrière prétendument absente.
3. **La reconstruction médicale possède déjà une boucle située.** Sept emplacements corporels, blessures persistantes, modes de gravité, interventions de réparation ou électives et contrôles d’accès sont présents. Les 28 tests médicaux et les dix contrôles historiques du panneau sont des preuves locales. Ils ne constituent pas une traversée réelle complète du GameClient depuis la blessure jusqu’au retour en chasse.

Sources : [tribunal](../../app/game/systems/honorTribunalV147.ts), [carrière PIT](../../app/game/systems/pitCampaignCareer.ts), [sauvegarde PIT](../../app/game/systems/pitCampaignCareerSave.ts), [prothèses](../../app/game/systems/playerProstheticsV1.ts), [accès au poste](../../app/game/systems/playerProstheticsAccessV1.ts), [preuve historique](reprise-evidence.json).

## Ce que disent réellement la bible et les Excel

| Source | Données contrôlées | Ce que ces données permettent de conclure |
|---|---|---|
| `INVENTAIRE_BIBLE_20261203.xlsx` | 68 missions : 67 « Raccordé », 1 « Mission partielle » ; 145 lignes transverses ; 49 lignes de PR historiques ; 1 516 lignes de preuves | Instantané métier du 3 décembre. « Raccordé » ne démontre ni une animation fidèle ni un parcours complet testé aujourd’hui. |
| `YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx` | 21 exigences réparties en 2 P0, 5 P1, 10 P2, 4 P3 ; 7 livraisons | Suivi historique conservé, également daté métier du 3 décembre malgré le nom du fichier. |
| Bible R7 : couverture | 19 systèmes, tous `proposed-integration-not-implemented` | Contrats proposés, pas 19 systèmes livrés. |
| Bible R7 : suivi cumulé | 246 lignes, toutes `not-implemented` | Backlog de conception ; ce nombre ne mesure pas un pourcentage global de jeu restant. |
| Bible R7 : scénarios | 28 fichiers, 290 identifiants uniques, tous `not-executed` | Recettes proposées ; aucune réussite de scénario ne se déduit de leur présence. |

La seule mission partielle de l’inventaire historique demeure **R2-M017, Le Temple des Trois Ombres / YoungBlood**. La source de campagne du nouveau classeur est volontairement inchangée : actualiser des priorités n’autorise pas à convertir une mission historique en livraison.

Les deux classeurs historiques et le classeur d’audit ont été identifiés par leurs blobs Git et leur SHA-256, puis lus réellement. Leurs empreintes et les décomptes sont consignés dans [AUDIT_REPRISE_DATA_20261208.json](AUDIT_REPRISE_DATA_20261208.json). Les cinq nouvelles références R22–R26 renvoient à la couverture R7, au suivi R7, à la vérification des scénarios, au registre PIT et au complément médical des Réserves. Sources : [couverture R7](../campagne/approfondissement-systemique-20261207/COUVERTURE-INTEGRATION-19-SYSTEMES-R7-20261208.csv), [suivi R7](../campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv), [vérification R7](../campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R7-20261208.json).

## Dix priorités actualisées

L’ordre ci-dessous facilite la production : une référence artistique doit être identifiée avant de qualifier son animation, et une interaction physique doit être jouée avant de promouvoir son état dans le suivi. Il ne prétend pas attribuer une importance absolue à chaque système. Les trois opérations INT-01, INT-02 et INT-03 offrent des parcours concrets pour relier progressivement les contrats de la bible.

### 1. Inventaire et fidélité des assets

**Code observé.** La réconciliation historique rapproche 60 références de biomask vers 59 identités. Elle corrige 46 faux manquants. Le backlog de 260 vues décrit des demandes, pas un nombre de fichiers absents.

**État de validation.** Les rapports distinguent fichiers présents et validation 1:1. Cet audit ne requalifie pas les pixels ni les ajouts V252.

**Reste à avancer.** Reprendre Abyss, Cyclone et Vapor. Rapprocher les vues et pièces des fichiers réellement disponibles, puis refléter le même état dans la page Dev et le suivi. Fermer un lot de masques, puis un lot d’armes ou de corps, avec édition, source, vues, pivots et état artistique explicites.

**Critère de sortie.** Un identifiant donne le même état dans le jeu, le CSV et Excel. Fichier, raccord, animation et revue artistique restent distincts.

**Fidélité et culture.** Conserver l’édition et la continuité. Séparer individu, morphologie, équipement, teinte et warpaint.

Sources : [customisation-yautja-v185-art-angle-backlog.csv](../../docs/customisation-yautja-v185-art-angle-backlog.csv), [reprise-evidence.json](../../docs/audit-global-20261208/reprise-evidence.json). Références du classeur : S04, S05, R01, R02.

### 2. Animation du chasseur modulaire

**Code observé.** Les moteurs de clips, visage, camouflage, bond, visions et gestes médicaux existent. Les derniers deltas étendent leurs raccords.

**État de validation.** Les preuves historiques portent sur leurs propres versions. Leur fusion ne certifie pas les contacts ni la fidélité des poses sur toutes les morphologies.

**Reste à avancer.** Qualifier un gabarit de référence, puis les pieds, mains, mandibules et équipements sur chaque corps et poste de conduite. Observer marche, course, bond, réception et attaque sur le mannequin, puis appliquer les pivots aux gabarits et aux montures.

**Critère de sortie.** Cinq actions lisibles à vitesse normale et ralentie. Appuis stables, mains sur les prises, pièces alignées et mêmes contacts après reprise.

**Fidélité et culture.** Choisir la variante avant la gestuelle et les mandibules. Le mannequin de test reste une création du jeu.

Sources : [hunterSpriteMotion.ts](../../app/game/hunterSpriteMotion.ts), [huntFacePerformance.ts](../../app/game/huntFacePerformance.ts), [hunt-feedback-v270.md](../../docs/hunt-feedback-v270.md). Références du classeur : S05, S07, R03, R15.

### 3. Blessures et atelier de reconstruction

**Code observé.** Sept emplacements, blessures persistantes, soins gratuits et pose située existent. Le complément 544df2889 raccorde aussi les deux terrains des Réserves au dossier médical, sans amputation non localisée.

**État de validation.** Complément Réserves : 32 tests ciblés réussis (8 nouveaux, 24 existants). La recette navigateur GameClient/Réserves est en cours ; les modèles restent reference-only.

**Reste à avancer.** Qualifier le trajet réel blessure, poste et retour en chasse, y compris après une sortie des Réserves. Produire et examiner une première prothèse modulaire visible. Fermer la recette navigateur blessure, stabilisation, diagnostic, soin ou pose, rechargement et retour ; inclure les Réserves déjà raccordées.

**Critère de sortie.** Soins sans fonds, refus hors poste, aucune double écriture. Réserves sans amputation faute de coup localisé. Retour fonctionnel conservé et prothèse visible examinée.

**Fidélité et culture.** Réparation sans sanction. La défiance de l’électif est une coutume locale du jeu. Aucun Bad Blood automatique ni perte de rang.

Sources : [playerProstheticsV1.ts](../../app/game/systems/playerProstheticsV1.ts), [playerProstheticsAccessV1.ts](../../app/game/systems/playerProstheticsAccessV1.ts), [ProstheticsWorkshopPanelV1.tsx](../../app/game/ProstheticsWorkshopPanelV1.tsx), [reserveHuntMedicalV1.ts](../../app/game/systems/reserveHuntMedicalV1.ts), [reserve-hunt-medical-v1.md](../../docs/gameplay/reserve-hunt-medical-v1.md). Références du classeur : R03, R04, R05, R06, R13, R16, R17, R26.

### 4. Grotte et continuité entre régions

**Code observé.** Vey et Cryostalker ont une continuité ciblée. La route intersectorielle Vey est spécifique. Les Réserves possèdent leur propre sauvegarde d’individus.

**État de validation.** R7 décrit INT-01 avec huit espaces et onze liaisons. Ses tâches restent not-implemented et ses recettes not-executed.

**Reste à avancer.** Relier une véritable grotte à trois niveaux, ses seuils, sa proie, ses dépôts, les charges et le résultat en attente de réception. Implémenter INT-01 sur une grotte, une proie identifiée, un dépôt et une voie de repli utilisable avec un blessé.

**Critère de sortie.** Rechargement à chaque seuil sans dupliquer proie ou objet. Même original extrait et reçu. Terrain conservé et sortie praticable.

**Fidélité et culture.** Les lieux et créatures originaux sont identifiés. Les espèces empruntées gardent leurs références et leurs capacités.

Sources : [huntPreyContinuityV1.ts](../../app/game/systems/huntPreyContinuityV1.ts), [huntPreyIntersectorR4.ts](../../app/game/systems/huntPreyIntersectorR4.ts), [INT01-EXPEDITION-GROTTE-PISTE-SECOURS-R7-20261208.md](../../docs/campagne/approfondissement-systemique-20261207/INT01-EXPEDITION-GROTTE-PISTE-SECOURS-R7-20261208.md). Références du classeur : S10, S11, S12, R14, R22, R23, R24.

### 5. Abordage et réception des survivants

**Code observé.** Le combat, l’extraction, le retour à la coque et les checkpoints d’abordage existent. Le delta V16 est inclus dans le rapprochement demandé.

**État de validation.** La tête #270 1fb98927 est en cours d’intégration. Les rapports V15/SYS-02 restent historiques ; leurs tests ne qualifient pas les nouvelles résolutions.

**Reste à avancer.** Éprouver ensemble captif, passagers, fret et coque. INT-02 ajoute une réception partielle et une réparation de poste encore conçues. Rejouer un abordage avec captif et conteneur, une issue furtive et une extraction sous sabotage, jusqu’à la réception au clan.

**Critère de sortie.** Seuls les individus et objets embarqués arrivent. Reprise avant et après désamarrage. Pas de coque, prime ou trophée doublé.

**Fidélité et culture.** Conserver les identités des navires. Les intérieurs extrapolés restent des adaptations du projet.

Sources : [shipBoardingNativeSessionV13.ts](../../app/game/systems/shipBoardingNativeSessionV13.ts), [ABORDAGE_V15_FINAL_20261208.json](../../docs/audit-global-20261208/ABORDAGE_V15_FINAL_20261208.json), [INT02-POSTE-CONVOI-ABORDAGE-R7-20261208.md](../../docs/campagne/approfondissement-systemique-20261207/INT02-POSTE-CONVOI-ABORDAGE-R7-20261208.md). Références du classeur : R08, R09, R22, R23, R24.

### 6. Compagnons et départs chronologiques

**Code observé.** Préparation V29, soins, exercices, équipement et plafond commun de maîtrise sont raccordés. Un compagnon prêt doit encore être réellement embarqué.

**État de validation.** Les preuves des branches couvrent des périmètres séparés. Une recette complète partagée après fusion reste nécessaire.

**Reste à avancer.** Relier les disponibilités aux changements de coque et d’époque. Éprouver le préavis de départ des héros et la distinction de leurs héritiers. Suivre deux compagnons du soin au combat, avec exercice réservé, changement de coque et transition temporelle annoncée.

**Critère de sortie.** Aucun compagnon occupé au départ. Équipement unique, bonus borné et préavis revalidé avant la mission qui avance l’époque.

**Fidélité et culture.** Un héritier est une personne distincte. Une fiche historique ne donne pas automatiquement recrutement ou équipement.

Sources : [preparation-depart-compagnons-v29.md](../../docs/gameplay/preparation-depart-compagnons-v29.md), [INT03-PIT-RIVALITE-MANDAT-RELEVE-R7-20261208.md](../../docs/campagne/approfondissement-systemique-20261207/INT03-PIT-RIVALITE-MANDAT-RELEVE-R7-20261208.md). Références du classeur : S14, S15, R10, R19, R22, R23.

### 7. IA et mémoire des alarmes

**Code observé.** Suspicion, occlusion, dernière position connue et réception d’alertes existent déjà dans les systèmes de chasse.

**État de validation.** SYS-13 et SYS-17 documentent les groupes, messages datés et renforts finis. R7 conserve ces extensions au stade de conception.

**Reste à avancer.** Créer une mémoire de site persistante entre cellules, avec relais destructible, messages effectivement reçus et réserve limitée. Relier deux postes et une seule escouade aux observations locales, à la transmission, à la recherche puis au retour au calme.

**Critère de sortie.** Un garde non informé ignore la position cachée. Couper un relais ne gomme pas un message reçu. Recharger ne recrée pas de renfort.

**Fidélité et culture.** La perception dépend des sens et de l’information reçue. Le camouflage et le thermique ne traversent pas universellement les obstacles.

Sources : [huntSystems.ts](../../app/game/systems/huntSystems.ts), [SYS17-ALERTES-RECHERCHE-R2-20261208.md](../../docs/campagne/approfondissement-systemique-20261207/SYS17-ALERTES-RECHERCHE-R2-20261208.md). Références du classeur : S16, S17, S18, R22, R23.

### 8. Armes, économie et ateliers

**Code observé.** Achats, forge, réparations, soutiens et équipements ont des propriétaires. Les nouveaux contrats de lots et de services se superposent à ces systèmes.

**État de validation.** Les contrôles locaux ne démontrent pas toute la chaîne de prélèvement, transport, commande, interruption et livraison.

**Reste à avancer.** Suivre un exemplaire d’arme et ses matières jusqu’à la récupération et la remise. Raccorder le spécialiste, sa disponibilité et l’incident de service. Faire passer une arme par montage, usage, panne ou perte, récupération physique, réparation et restitution au propriétaire.

**Critère de sortie.** Montage incompatible refusé avant départ. Matières et travail conservés après interruption. Paiement et restitution appliqués une seule fois.

**Fidélité et culture.** Honneur, rang, faveurs et matériaux restent distincts. Réparer une arme ne soigne pas son porteur ni ses consommables.

Sources : [SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md](../../docs/campagne/approfondissement-systemique-20261207/SYS09-ECONOMIE-PROVENANCE-ATELIERS-R3-20261208.md), [SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md](../../docs/campagne/approfondissement-systemique-20261207/SYS11-BASES-SERVICES-INCIDENTS-R3-20261208.md). Références du classeur : S19, S20, R19, R22, R23.

### 9. Temple, rites et justice

**Code observé.** Le tribunal acquitte déjà en l’absence d’élément à charge. Le rang de carrière conserve ses seuils. R2-M017 reste partielle dans la source Excel.

**État de validation.** Le défaut initial du tribunal est résolu dans le code. Aucun nouveau parcours du Temple ou examen artistique n’est exécuté par cet audit.

**Reste à avancer.** Produire les acteurs et animations manquants du Temple. Séparer clairement seuil de carrière, rite accompli et reconnaissance narrative. Jouer les prises qualifiantes du rite et une audience couvrant absence de preuve, contrainte, acte établi et réparation.

**Critère de sortie.** Aucun rite accordé par simple seuil. Pas de condamnation sans preuve ni dossier doublé. R2-M017 ne devient complète qu’après parcours réel.

**Fidélité et culture.** Distinguer code du clan et faits de source. Exil, désaccord et Bad Blood ne sont pas synonymes.

Sources : [honorTribunalV147.ts](../../app/game/systems/honorTribunalV147.ts), [honorProgressionV166.ts](../../app/game/systems/honorProgressionV166.ts), [INVENTAIRE_BIBLE_20261203.xlsx](../../production/INVENTAIRE_BIBLE_20261203.xlsx). Références du classeur : S01, S03, S21, S23, R11.

### 10. Carrière The PIT et retour au clan

**Code observé.** La carrière existe déjà : 18 épreuves sur six rangs, duels, relais ou mêlée, champions, avatar personnel et progression liée à la campagne.

**État de validation.** Le registre refuse un propriétaire différent et les gains rejoués. Cette lecture ne certifie pas tous les combats, animations, arènes et reprises.

**Reste à avancer.** Qualifier les contenus des 18 épreuves et le parcours physique entrée, vestiaire et retour. La rivalité, le mandat et la relève d’INT-03 restent conçus. Éprouver un rang existant de bout en bout avec ses vrais clips, pièges, récompenses et reprise, puis étendre aux six rangs.

**Critère de sortie.** Victoire reçue une fois, défaite non létale, avatar correct et reprise sans gain doublé. Clips, hitboxes et transitions qualifiés pour chaque rival.

**Fidélité et culture.** Le roster original et les DLC gardent leur continuité. Le titre sportif n’accorde pas automatiquement un rang rituel.

Sources : [PitCampaignCareer.tsx](../../app/game/PitCampaignCareer.tsx), [pitCampaignCareer.ts](../../app/game/systems/pitCampaignCareer.ts), [pitCampaignCareerSave.ts](../../app/game/systems/pitCampaignCareerSave.ts), [INT03-PIT-RIVALITE-MANDAT-RELEVE-R7-20261208.md](../../docs/campagne/approfondissement-systemique-20261207/INT03-PIT-RIVALITE-MANDAT-RELEVE-R7-20261208.md). Références du classeur : S24, R12, R22, R23, R25.

## Traitement des blessures et prothèses

Le raccord médical doit conserver une distinction lisible entre stabiliser sur le terrain, obtenir un diagnostic, recevoir un soin, faire poser une reconstruction et acheter une augmentation volontaire. Le poste clanique ou l’atelier qui remplit ce rôle doit être accessible par un trajet réel ; une fenêtre de personnage ne constitue pas à elle seule une preuve d’accès au lieu. La continuité médicale des deux terrains des Réserves est maintenant livrée techniquement ; leur trajet visuel vers les lieux de soins reste à qualifier.

Le socle observé propose déjà les modes `assisted`, `standard` et `severe`. La perte de membre doit rester attachée aux conditions sévères choisies, avec une voie fonctionnelle de récupération. Les soins essentiels sont gratuits : perdre une fonction ne doit pas obliger à accumuler une monnaie en état d’impuissance. Une répétition d’impact ne doit ni régénérer un membre absent ni appliquer une seconde transaction.

Pour l’électif, le code observé utilise une défiance locale de traditionalistes (−4 au premier électif d’un emplacement, sauf état Bad Blood), sans transformer automatiquement le personnage en Bad Blood ni lui retirer un rang. Ce réglage est une convention du clan du jeu. Il ne constitue pas la preuve d’une interdiction universelle des prothèses dans toutes les continuités Yautja. La réparation d’un membre déficient ne doit pas subir cette sanction. Les modèles bras, jambe et œil conservent leur statut `reference-only` tant que leur art modulaire n’a pas été produit et examiné.

Source : [playerProstheticsV1.ts](../../app/game/systems/playerProstheticsV1.ts). La relecture de culture du projet impose d’identifier une création et sa coutume locale : [RELECTURE_DES_CREATIONS.md](../campagne/culture-yautja/RELECTURE_DES_CREATIONS.md). Les nouveaux réglages et parcours ajoutés pendant la fusion devront être évalués sur leur version finale.

## Vérification du classeur livré

Le fichier [AUDIT_PRIORITES_YAUTJA_REPRISE_20261208.xlsx](AUDIT_PRIORITES_YAUTJA_REPRISE_20261208.xlsx) est une copie révisée du classeur d’audit réellement publié. Il conserve les quatre feuilles et leur ordre, toutes les données de `Campagne source`, les quatre formules et les 47 hyperliens historiques. Cinq sources supplémentaires portent le total à **52 liens**. Les textes des dix priorités distinguent désormais code observé, portée des vérifications et travail restant.

Les valeurs finales sont **68 missions, 67 raccordées, 1 partielle, 10 priorités**. Pour contrôler le recalcul, une mission a été temporairement déplacée de « Raccordé » vers « Mission partielle » : les formules ont donné 66 et 2, puis de nouveau 67 et 1 après restauration. Les 68 lignes finales sont identiques à leur source. Aucune erreur de formule n’a été détectée. Les 97 cellules de contenu modifiées appartiennent au périmètre déclaré ; les sources historiques restent inchangées.

Les définitions natives d’impression et les paramètres de calcul du fichier d’origine ont été préservés après export. Le contrôle typographique passe ; les rendus des zones modifiées ont été relus sans débordement constaté. Le classeur a été recalculé par Artifact Tool, sans ouverture par Microsoft Excel natif dans cette session. Cette limite est consignée dans [VERIFICATION_AUDIT_REPRISE_20261208.json](VERIFICATION_AUDIT_REPRISE_20261208.json).

## Livrables de cette reprise

- [Addendum de reprise](ADDENDUM_REPRISE_20261208.md).
- [Classeur révisé](AUDIT_PRIORITES_YAUTJA_REPRISE_20261208.xlsx).
- [Dix priorités en CSV](PRIORITES_YAUTJA_REPRISE_20261208.csv).
- [Constats structurés et identités des sources](AUDIT_REPRISE_DATA_20261208.json).
- [Preuve de conservation et de recalcul](VERIFICATION_AUDIT_REPRISE_20261208.json).

Aucun fichier historique de cet audit, aucun classeur de production source et aucun état artistique n’a été réécrit par cette reprise.
