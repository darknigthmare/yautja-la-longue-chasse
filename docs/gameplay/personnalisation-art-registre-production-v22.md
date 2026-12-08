# V22 — Registre de production des assets de personnalisation (huit domaines)

**Projet :** Yautja — La Longue Chasse.  
**Branche :** développement empilé sur PR #269 ; PR #279 conserve la propriété des garde-robes individuelles V21.  
**Statut :** inventaire et panneau Dev programmés, **assets non générés**. Ni fusion sur main, ni déploiement Vercel, ni certification de fidélité 1:1 ne résultent de cette livraison.

## 1. Pourquoi ce registre

Les bibles V1–V21 couvrent déjà contrats, 15 voies d'acquisition, stats, progression, archive temporelle, héritiers, équipements de forge, 50 modèles de mobilité, châssis individuels, maisons et Clan Ship. La nouvelle nécessité est **de transformer l'absence réelle de sprites séparés, rigés, animés, placés et vérifiés en travaux unitaires consultables et exportables**, non de renommer des concept arts « 1:1 ».

**Code :**
- app/game/systems/customizationAssetQueueV22.ts : génère des tickets déterministes à partir des registres existants. Aucun achat, contrat, sauvegarde, droit de coque, statut judiciaire, rang, XP ou nouveau PNJ.
- app/dev/customization-production-v22.tsx : filtre par domaine, étape, statut, nom/identifiant/vues ; affiche les 120 premiers résultats pour rester navigable ; exporte **tous** les résultats filtrés en CSV UTF-8 séparé par point-virgule.
- app/dev/lore-inventory.tsx : héberge l'outil au sein de l'inventaire Dev préexistant.
- tests/customization-asset-queue-v22.test.mjs : invariants, reproductibilité, non-duplication, liens UI/CSV et distinction entre art demandé et art réellement certifié.

**Source de vérité :** chaque identité, morphologie, vaisseau, machine, animal ou maison est dérivé de son **registre runtime ou de son blueprint source existant**. L'outil ne crée pas d'entrée juste parce qu'un film, un skin PHG/NECA ou un alias de comics existe. « Missing » signifie **tâche de preuve/production**, pas absence universelle de tout asset dans tous les DLC.

## 2. États et hiérarchie des tickets

| Étape | Ce qui doit être prouvé pour la fermer | Ce que V22 ne fait pas |
| --- | --- | --- |
| identity | Identifiant unique, œuvre, scène/plateforme, variante et chronologie, droits sur le personnage, accessibilité et matériau de référence | Ne crée ni race biologique ni recrue |
| rig | Pivots par acteur, par morphotype et direction, planches anatomiques sans visage humain, vues contrôlées | N'utilise pas un rig générique comme preuve 1:1 |
| piece | Sprite propre à la tête/mandibule/dread/masque/arme/corps, puis calque aligné sur l'équipement véritable | Ne confond pas concept, preview et PNG runtime |
| animation | Pose, nombre de frames, boucles, anticipation, impacts, recul, changement de plan et VFX/SFX vérifiés en jeu | N'invente pas des frames ou des attaques |
| integration | Placement en jeu, gameplay autorisé, snapshots de sauvegarde, hitbox, collisions, source, QA cinématique | Ne prétend pas que la seule fiche de production rend l'objet jouable |

États initiaux : source-review, sprite-production, technical-review. Ils ne constituent pas une progression automatiquement validée et ne peuvent pas être promus par un clic. Le champ certified1to1 vaut volontairement **false pour toutes les tâches de ce registre** ; une future preuve validée devra être enregistrée dans un système de certification séparé, avec son fichier et son hash.

**Priorités :** P0 pour les personnages historiques, leurs pièces individuelles, les deux cadets et les alliés originaux recrutés ; P1 pour véhicules, chiens, montures, vaisseaux et Clan Ship ; P2 pour maisons. Ce sont des priorités de production, pas des niveaux de puissance, des prix ou des grades.

## 3. Matrice de production des huit domaines

### A. Acolytes

Saar-Kesh / cadet-sable et Vrakh-Sen / cadet-cendre sont **deux personnes distinctes**. V22 exige pour chacun :
- tête et crâne non humains, yeux indépendants, mandibules G/D, dreadlocks arrière/avant, masque indépendant ;
- torse/armure, deux avant-bras/gantelets, jambes, backpack, wristblades ;
- vues gauche, droite, face, dos et démasqué ; six morphotypes comme points de contrôle de calibrage, **pas** six transformations biologiques libres pour un cadet ;
- animations idle, marche/course, saut/atterrissage, accroupi, escalade, visée, mêlée, blessure, camouflage, mise/retrait du masque et extraction.

**Mécanique préservée :** recrutement après véritable chasse, consentement, trois décisions, logement, inscription dans la triade, disponibilité et loyauté. La garde-robe V21 est distincte : elle change quelques paramètres de couleur/arrangement **existants**, pas le personnage biologique ni ses possessions.

### B. Compagnons connus, originaux, historiques et héritiers

Le registre lit le blueprint KNOWN_HUNTER_MODULAR_ART_V1 (21 ensembles, dont les 14 ADDITIONAL_MODULAR_HERO_ART_V20 et les figures Exalted, Dark, Jungle, City, AVP). Chaque acteur a ses propres :
- pièces, géométrie des armes, pivots, 5 angles, 6 calibrages et clips ;
- sources indépendantes (film, jeu, figurine, comics, création originale) ;
- tests de correspondance avec silhouette filmique **et** design artistique final du jeu ;
- transitions masque/camouflage/arme et orientation du plasmacaster dorsal.

**Exemples à ne pas confondre :** les deux lames d'Exalted ne sont pas un unique sprite de sabre ; l'arsenal de Dark n'est pas un combo générique ; le second plasmacaster et fouet de Wolf ne sont pas un skin d'avant-bras ; l'oiseau de Falconer et les chiens de Tracker sont des entités dédiées, pas des décorations gratuites. Une prothèse n'est pas une nouvelle espèce.

Un Jungle Hunter qui part vers sa mission de 1987 **n'est pas Vek'Thar** ; un City Hunter historique n'est pas Rha'Vek ; les héritiers de Scar, Celtic, Chopper et les autres commémorants originaux ne reçoivent ni arme, ni biomask, ni XP, ni « parenté officielle » automatique. Les figures déjà mortes ne sont pas ressuscitées.

**Loyauté :** respecter le registre réel de six chasses/retours/choix, les reçus de terrain, les soins, les statuts pledged / independent et l'XP de coopération *déjà calculée* par companionLoyaltyContractsV1. Une mission cinématique inédite n'existe pas simplement parce que la chasse contractuelle V1 est jouable.

### C. Chiens / chenil

Tickets source : HOUND_CATALOGUE_V147, huntingHoundsV147, houndHarnessForgeV18. Chaque espèce de chenil doit avoir silhouette et locomotion propres, robe et marques conservées, **harnais détachable**, ancrage dorsal, versions G/D, face/dos, séquences flair/trace/attaque/saut/retour/blessure. Les admissions existantes et la mort persistante demeurent l'autorité ; forge V18 +8 PV de base uniquement quand une vraie pièce est fabriquée sur le véritable individu.

### D. Montures / sellerie

Tickets source : les 16 modèles montures du catalogue de mobilité, mountsV153, mountSaddleForgeV19. Chaque corps requiert selle, bride, assise et superposition du cavalier indépendantes, 4 vues, foulées et articulations adaptées à l'espèce ; transitions monter, courir, freiner, paniquer, tomber, descendre. BOND, blessure, fatigue, disponibilité et le bonus réel de fatigue V19 restent **séparés de la couleur du cuir**.

### E. Véhicules / garage

Tickets source : les 34 machines du catalogue, mobility/ledger, mobility/chassisV21 et vehicleLiveryV20. Refaire pour chaque modèle les parties body, drive, steering, armor, cargo, cooling, rider-seat ; 4 vues et anims accélération/frein/virage/chocs/dégâts. **Un châssis réel = une instance de propriété**, un preset modèle ne donne pas une seconde voiture. Présenter l'accessoire monté et le pigment acheté sur cette **instance**, y compris en conduite, pas sur les voitures prêtées.

### F. Vaisseaux personnels

Source : SHIP_CATALOGUE, shipAppearance, shipInteriorPlanV5 et les véritables reçus de coque. Pour chaque classe/modèle : coque, cockpit, propulseurs, train, soute, sas, volumes intérieurs, dégâts, camouflage ; 5 vues incluant **top-down**, 7 transitions (approche, poussée, freinage, amarrage, désamarrage, dégâts, évasion). Calibrer la taille du sprite sur la carte stellaire **séparément** des dimensions à l'intérieur des niveaux : ne pas traiter le vaisseau comme une miniature géante ou la galaxie comme une piste de course.

### G. Clan Ship

Le vaisseau de clan demeure collectif ; aucun reçu individuel fictif. Les salles hangar, armurerie, entrainement, conseil, archives, trophees, soins reçoivent des tickets d'intégration physique (porte, trajet, occupation, poste de travail, services), plus équipements, hangars, capacité, décor, props, continuité et transitions inter-ponts. Les six spécialistes déjà recrutables ne sont pas dupliqués en personnel achetable.

### H. Maisons et décorations

Sources : residenceV149, residenceForgeV1. Exterior/interior/toiture/lumière, suivi par **maison déjà connue**, salle, emplacement, meuble unique, collision, transfert et droits ; une seule résidence active, déménagement confirmé et aucun objet dupliqué. Le panneau ne fabrique pas une maison ou un droit de propriété parce qu'il existe une planche de concept.

## 4. Contrat d'un futur asset certifiable

Créer ultérieurement un manifeste véritable avec, par **asset** :
- ownerId, objectInstanceId si propriété individuelle, sourceWork, sourceScene, sourceMediaType, sourceVariant, referenceUrlOrLocalFile ;
- role (acteur/source/inspiration), view, morph, partId, action, frameIndex, durationMs et zLayer ;
- imagePath réel sous contrôle Git/LFS, hash, dimensions transparentes, pivotX, pivotY, attachPoint, orientation, échelle et masque occlusion ;
- runtimeConsumer, test de restitution, capture avant/après, validation artistique signée, validation technique, et preuves de comportement en jeu ;
- certificat **uniquement** après preuve de silhouette source et rig, absence de clipping, frame pacing cohérent, hitbox stable et fonction réellement jouable.

**Critères de refus :** sprite manquant, même image recyclée pour des héros distincts sans justification, visage humain, crocs/mandibules incohérents, masque flottant, backpack devant au lieu de derrière, arme soudée au torse, décalage entre faces, cadence qui glisse, scan non fonctionnel, fausse provenance, animation « créée » seulement sur papier.

## 5. Parcours de production / QA attendu

1. **Rapprocher** bible V6, annexes, maître Yautja, catalogue de modèles, fiches DLC et captures réelles de la source. Ne pas télécharger et copier aveuglément une image de fan art.
2. **Dessiner** une silhouette principale par identité, six gabarits de base si adaptés ; ajuster les overlays *sur les gabarits exacts du jeu*, non sur un humain de référence.
3. **Séparer** proprement chaque pièce, créer l'armature et calibrer les pivots G/D/dos/face ; ranger par identité/slot/vue/action.
4. **Animer** chaque action avec de véritables frames ; produire VFX/SFX d'unité et interaction avec camouflage, dégâts, armes, montures et véhicules.
5. **Intégrer** dans les scènes réelles (quartiers, carte, Clan Ship, garage, résidence et chasse 2D) avec les vrais reçus/acquisitions ; ne pas créer un second registre.
6. **Tester** export/import des sauvegardes anciennes, relancer des chasses déjà reçues sans gains artificiels, valider blessure/mort/départ filmique, revue au clavier/manette, desktop/mobile, puis preuve 1:1 revue sur captures comparatives.
7. **Requalifier** les tickets avec manifeste probant, importer le statut dans /dev sans supprimer les travaux ouverts. La V22 actuelle est lecture seule : pas de faux bouton « certifier » à partir d'une simple vue.

## 6. Raccords futurs en aval, non livrés par cette PR

**Gameplay :** progression XP effectivement appliquée aux stats de combat sous plafond et équilibre ; équipements propres à Wolf, Exalted, Dark, Scar ; transferts financiers autorisés ; hébergement et réparation de vaisseaux ; vrais intérieurs de toutes les classes ; ateliers craft visuels ; choix de faction des personnages Bad Blood, différents d'un Enforcer mandaté ; départs avant mission de rang et héritiers, sans forcer une date officielle non prouvée.

**Cinématiques/quests :** véritables six missions personnalisées de chaque personnage avec variations par loyauté, époques et alliances, cartes spécifiques (les 114 chasses contractuelles existantes ne les remplacent pas), storyboard, PNJ, scripts, décors, récompenses.

**Arts :** aucune image 1:1, atlas, pack d'animations ou sprite de biomask nouveau n'est livré. La réussite du compilateur / des tests statiques ne vaut ni validation artistique, ni QA navigateur, ni jeu publié.

## 7. Critères d'acceptation V22

- Catalogue de production reproductible sans mutation de SaveGame, stable à identité/vues égales ;
- huit catégories non vides, **aucun doublon de ticket**, couverture du maître existant, chiens/montures/véhicules/coques/maisons ;
- cinq vues et six points de calibration pour chaque chasseur connu et les pièces de son manifeste ;
- liste filtrable et export CSV fiable pour lots importants sans rendre des milliers de cartes simultanément ;
- aucune source étiquetée « certified 1:1 », aucune propriété gratuite ou héros ressuscité ;
- suite Node ciblée + typecheck + lint, puis inspection Dev manuelle ; attendre les **résultats effectifs** des workflows et corriger toute régression avant fusion ;
- résoudre l'évolution parallèle de #269 et #279 par comparaison des SHAs, sans force-push ni fusion aveugle.

**Définition de terminé :** seulement lorsque les tests verts sur le **SHA final**, la revue artistique sourcée, le chargement dans les scènes, les rigs et les sauvegardes ont chacun une preuve. La présente tranche est un **registre d'ingénierie et un écran Dev**, pas une déclaration que des milliers d'assets ont été fabriqués.
