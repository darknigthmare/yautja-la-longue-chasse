# SPEE V10.1 — Des exigences aux preuves

**20 décembre 2026.** Les 150 critères de V9.1 à V10.0 sont ouverts. Les 65 scénarios les couvrent par 239 liens. Le classeur [SPEE_Matrice_V11.xlsx](SPEE_Matrice_V11.xlsx) permet de préparer une session de test et d’enregistrer le résultat par critère. [tracabilite.csv](tracabilite.csv) en est la version initiale exploitable sans Excel.

## Comment lire une ligne

Exemple avec **VIS91-02**. L’exigence porte sur l’ajustement du masque à la morphologie. La [Bible de campagne](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/docs/campagne/BIBLE_DE_CAMPAGNE.md#L1599) identifie les biomasques. Le rapprochement avec `Exigences R7!A211:I211` concerne les points d’attache. Le [jeu actuel](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/biomaskFitProfilesV1.ts#L42) distingue la combinaison native masque, corps et style de tête. Il utilise une [autre clé pour les pièces modulaires](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/biomaskFitProfilesV1.ts#L48). Le ticket E01 doit fournir les vues et dégagements de la tête équipée. Le scénario QA-026 vérifie les montages compatibles et les refus. Une clé de profil existante ne prouve pas qu’une mandibule passe sous une coque 3D.

1. Filtrer la feuille **Matrice** sur un lot, un ticket ou une référence. Ouvrir la fiche correspondante dans **Essais** ou dans [V10.8](SPEE_Validation_Ingame_V108.md). La colonne « Bible » renvoie aux lignes de la Bible de campagne au commit du jeu. La colonne « Ligne R7 » utilise le numéro de ligne de la feuille native.
2. Consulter **Registre** pour retrouver l’exigence source et son état à la date du relevé. **Tickets** précise les prérequis, le contrôle et le retour arrière. **Modèles** distingue la préparation graphique du développement.
3. Sur une copie de suivi, choisir l’état en G, renseigner la preuve en H et conserver la révision testée. Les états disponibles sont Ouvert, À revoir, Validé et Échec. La synthèse écarte les validations sans référence textuelle. Une référence doit ensuite être contrôlée humainement.
4. Si plusieurs scénarios sont associés, exécuter les passages pertinents et consigner les autres par variante ou appareil. Limiter le verdict au cas démontré. Un échec sur un cas exigé maintient le critère ouvert ou en échec.
5. Pour une nouvelle livraison, reporter les décisions dans les CSV et le classeur, puis recalculer les empreintes. Ces fichiers ne se synchronisent pas automatiquement.

Le contrôle du classeur a reproduit trois cas avant remise à zéro. Un état Validé sans lien déclenche une anomalie et laisse 150 critères à vérifier. L’ajout d’un chemin de test réduit le solde à 149. L’état livré revient à 150 ouverts, dont 64 affectés à P0. Les contrôles portent sur les formules et le fichier exporté. Aucune exécution dans l’application Microsoft Excel n’est revendiquée.

## Sources rapprochées

Révision du jeu `7cf808603b674328b0146d313f4cbb0ee981ba26`. Les liens suivants sont figés. [provenance_excel.json](provenance_excel.json) associe chaque classeur à son objet Git et chaque feuille à sa plage de lignes et à une empreinte des valeurs.

| Classeur | Feuilles | Lignes renseignées | Apport à la décision |
|---|---:|---:|---|
| [PROGRESSION.xlsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/production/progression-20261214/PROGRESSION.xlsx) | 47 | 2 683 | Registre principal R7, mobilité, continuité et contrôles historiques |
| [YAUTJA_V99_SUIVI.xlsx](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/docs/YAUTJA_V99_SUIVI.xlsx) | 15 | 1 208 | `ChantiersV99!A18:L18` laisse le voyage ouvert. Les huit postes d’inspection ne prouvent ni possession ni arrivée. `ValidationsV99!A11:F11` traite du classeur |
| [Terre et The Isles](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/docs/YAUTJA_TERRE_ISLES_SUIVI_20261122.xlsx) | 10 | 417 | `Iles!A2:I9` présente douze îles, un plan antérieur de 12 × 12 km et le jaguar à Verdant. La géométrie actuelle se lit dans le générateur |
| [Mécaniques V112](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/docs/YAUTJA_V112_MECANIQUES_CHASSE.xlsx) | 22 | 679 | `Locomotion!5:10` pour les supports et la réaccroche, `Trophees!5:10` pour la source et les obstacles, `Restant!5:10` pour les appareils et la manette |
| [Intérieur personnel](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/production/ship-interior-25d-20261105/yautja-interieur-25d-v1.6.0.xlsx) | 4 | 136 | `Salles!4:9` indique des salles de 1 200 × 800 unités, une empreinte de 48 × 28 et une projection de 35°. Ces unités de plan ne fixent aucune hauteur en mètres |
| [Reprise Clan Ship](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/production/clan-ship-20261104/shiphub-reprise-20261104.xlsx) | 5 | 235 | `ClanShip!6:8` confirme la séparation du porteur et de la coque personnelle, l’approche et l’annulation |
| [Opérations de bord](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/production/clan-ship-20261104/clan-ship-operations-20261105.xlsx) | 8 | 257 | `Recette!5:6` dénombre 30 critères historiques, dont 21 réussis, 3 partiels, 1 à exécuter et 5 à développer |
| [Masques et sources primaires](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/production/biomasks-primary-20261113/suivi/Yautja_Masques_Sources_Primaires_20261113.xlsx) | 6 | 540 | `Synthèse!5:10` recense sept PNG candidats et une vue partielle d’Emissary. Les revers et épaisseurs restent à documenter |
| [Suivi général V112](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/docs/YAUTJA_V112_SUIVI.xlsx) | 122 | 13 116 | « SyntheseV112 » lignes 5 à 9 distingue les 56 exigences ouvertes des 354 cibles artistiques non clôturées. « ChantiersV112 » ligne 8 traite une reprise sur emplacement occupé. Rejouer ce cas sur un double du profil |
| **Total sélectionné** | **239** | **19 271** | En-têtes et légendes inclus. Les lignes ne sont pas toutes des exigences |

Le relevé couvre ces neuf classeurs thématiques. Le suivi V112 conserve des feuilles antérieures, notamment ChantiersV99. Le total inclut les reprises de contenu entre fichiers. La lecture ZIP/XML utilise la valeur stockée, ou la formule quand sa valeur est absente. Elle ne recalcule pas les sources. Aucune occurrence du mot isolé SPEE dans ces valeurs. **Chaque lien à R7 est une proposition de rapprochement**, éventuellement transversale pour une caméra, une ressource ou un test. Aucun rapprochement ne remplace la vérification en jeu. Les deux classeurs historiques principaux sont conservés sans modification.

### Registre R7 et choix de périmètre

[registre_r7.csv](registre_r7.csv) reproduit les lignes 5 à 250 de la feuille `Exigences R7`, colonnes A, B, C, D et F. Les 246 identifiants sont distincts. La colonne D décrit 217 exigences « À démarrer » et 29 « Partiel » au relevé du 15 décembre, marqué `ecbf4089`. Ce relevé diffère du commit de l’audit. Les colonnes G à I du classeur d’origine gardent les dépendances, preuves et documents natifs.

Les 150 critères ont un rattachement principal à **71 lignes R7 distinctes**. Les 175 autres restent consultables et sans attribution forcée. Ainsi les contrôles de mouvement de caméra peuvent concerner plusieurs systèmes alors qu’ils n’ouvrent qu’un seul ticket principal. Les tickets d’infrastructure B01, C01, D01 et D02 disposent aussi de tests directs hors de la série des interactions. Les 45 contrôles complémentaires figurent dans [V10.8](SPEE_Validation_Ingame_V108.md).

| Question | Autres feuilles de PROGRESSION à relire | Application |
|---|---|---|
| La même coque fait-elle le trajet ? | Mobilité, ligne 5 et Sauvegardes, lignes 5 à 12 | Garder les identifiants du voyage et la décision déjà tirée |
| Le personnage peut-il toucher une récompense ? | Raccordements, ligne 5 et Compagnons, ligne 5 | Décider avant l’engagement qui possède la mission et sa politique |
| Le masque est-il recevable ? | Lore, lignes 5 à 14 et Fidélité artistique | Contrôler œuvre, édition et angles sans transférer un verdict relatif à un autre personnage |
| Une destination Terre existe-t-elle ? | Terre, ligne 5 et suivantes | Un contrat documenté ne donne ni géolocalisation d’archipel ni accès à une sauvegarde |

## Contrôles de reprise

La commande `python3 docs/spee/qa/verifier_excel.py .` se lance depuis une copie du jeu contenant les neuf classeurs exacts. Elle relit les valeurs, contrôle les objets Git des sources et compare les cinq champs de chacune des 246 lignes au registre. Pour contrôler le dossier seul, utiliser [le vérificateur hors ligne](qa/verifier_dossier.py). Les décisions restant à prendre sont réunies dans [G00](SPEE_G00.md).

## Index des 150 critères

Les liens de code ouvrent un point de lecture, parfois dans un système voisin. Les constats et les limites sont détaillés dans [V10.2](SPEE_Systemes_Natifs_V102.md) et [systemes.csv](systemes.csv).

### [V91 · Biomask](SPEE_Biomask_Visions_V91.md)

| Critère | Point de lecture natif | Ligne R7 | Ticket | Essais |
|---|---|---:|---|---|
| VIS91-01 · Identifiants natifs conservés | [commandBiomaskV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/biomaskLifecycleV1.ts#L210) | 209 | H01 | QA-012 QA-026 |
| VIS91-02 · Compatibilité morphologique vérifiée | [nativeBiomaskFitKeyV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/biomaskFitProfilesV1.ts#L42) | 211 | E01 | QA-026 |
| VIS91-03 · Profil par œuvre et biomask | [biomaskVisionModeV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/biomaskVisionV1.ts#L42) | 212 | F01 | QA-026 |
| VIS91-04 · Occlusion thermique testée | [createIslesBiomaskV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/IslesModeV1.tsx#L2132) | 66 | F01 | QA-027 |
| VIS91-05 · Réponse pluie/eau testée | [createIslesBiomaskV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/IslesModeV1.tsx#L2132) | 12 | F01 | QA-027 |
| VIS91-06 · Signatures espèces documentées | [exportIslesBiomasksV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesBiomaskV1.ts#L175) | 54 | F02 | QA-027 |
| VIS91-07 · Transitions FPS/TPS cohérentes | [firstPersonChoiceRefV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L21231) | 177 | F01 | QA-028 |
| VIS91-08 · Mise/retrait synchronisés | [commandBiomaskV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/biomaskLifecycleV1.ts#L210) | 174 | F01 | QA-028 |
| VIS91-09 · Instance unique après chute | [commandBiomaskV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/biomaskLifecycleV1.ts#L210) | 175 | F01 | QA-029 |
| VIS91-10 · Récupération après rechargement | [recordBiomaskCheckpointV2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/biomaskCampaignV2.ts#L313) | 218 | H02 | QA-029 |
| VIS91-11 · Dommages et panne persistants | [settleBiomaskSortieV2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/biomaskCampaignV2.ts#L325) | 215 | F01 | QA-029 |
| VIS91-12 · Vision sans masque distincte | [biomaskVisionModeV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/biomaskVisionV1.ts#L42) | 177 | F01 | QA-028 |
| VIS91-13 · Commandes et accessibilité | [fps-mobile](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/IslesModeV1.tsx#L919) | 176 | F01 | QA-030 |
| VIS91-14 · Budget GPU mesuré | [createIslesRenderResourcesV270](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesRenderResourcesV270.ts#L20) | 183 | J02 | QA-022 QA-023 |
| VIS91-15 · Non-régression moteur historique et preuves ingame | [PitCanvas](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/GameClient.tsx#L629) | 184 | J02 | QA-011 |

### [V92 · Camouflage](SPEE_Camouflage_V92.md)

| Critère | Point de lecture natif | Ligne R7 | Ticket | Essais |
|---|---|---:|---|---|
| CLO92-01 · Phases déterministes et transitions interrompables | [cloak](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/data/islesTuningV1.json#L22) | 73 | F01 | QA-031 |
| CLO92-02 · Énergie bornée et absence de recharge dupliquée | [player.energy](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L16466) | 65 | F01 | QA-031 |
| CLO92-03 · Persistance de l’intégrité et de la phase | [cloak](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/data/islesTuningV1.json#L22) | 74 | H02 | QA-031 |
| CLO92-04 · Réfraction limitée à la silhouette et profondeur correcte | [compositeHunterCloak](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/hunterCloakCanvas.ts#L31) | 177 | F01 | QA-032 |
| CLO92-05 · Accessoires et dreadlocks intégrés | [compositeHunterCloak](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/hunterCloakCanvas.ts#L31) | 182 | E01 | QA-032 |
| CLO92-06 · FPS et TPS cohérents | [firstPersonChoiceRefV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L21231) | 177 | F01 | QA-032 |
| CLO92-07 · Pluie et immersion selon profil documenté | [cloak](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/data/islesTuningV1.json#L22) | 12 | F01 | QA-033 |
| CLO92-08 · Impacts et interférences localisés | [compositeHunterCloak](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/hunterCloakCanvas.ts#L31) | 73 | F01 | QA-033 |
| CLO92-09 · Détection optique distincte de thermique | [canSee](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesFreeHuntV1.ts#L305) | 66 | F02 | QA-034 |
| CLO92-10 · Sons et traces indépendants | [canSee](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesFreeHuntV1.ts#L305) | 76 | F02 | QA-034 |
| CLO92-11 · LOD sans changement de logique | [createIslesRenderResourcesV270](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesRenderResourcesV270.ts#L20) | 58 | F01 | QA-035 |
| CLO92-12 · Mode faible et récupération GPU | [createIslesRenderResourcesV270](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesRenderResourcesV270.ts#L20) | 183 | J02 | QA-035 |
| CLO92-13 · Aucune régression PIT ni moteur historique | [PitCanvas](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/GameClient.tsx#L629) | 113 | J02 | QA-010 |
| CLO92-14 · Tests de sauvegarde et alternance des moteurs | [persist](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/IslesModeV1.tsx#L6223) | 74 | J01 | QA-005 QA-006 QA-031 |
| CLO92-15 · Validation visuelle multi-références et provenance | [compositeHunterCloak](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/hunterCloakCanvas.ts#L31) | 182 | E01 | QA-024 QA-033 |

### [V93 · Combat](SPEE_Combat_FPSTPS_V93.md)

| Critère | Point de lecture natif | Ligne R7 | Ticket | Essais |
|---|---|---:|---|---|
| COM93-01 · Moteur historique intact avec SPEE désactivé | [GameClient](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/page.tsx#L4) | 113 | A02 | QA-002 QA-003 QA-010 |
| COM93-02 · Même état lors du passage FPS/TPS | [firstPersonChoiceRefV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L21231) | 177 | F01 | QA-036 |
| COM93-03 · Aucun double impact lors du changement de caméra | [canHuntMeleeHitTarget](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L13906) | 213 | X01 | QA-036 |
| COM93-04 · Collision balayée à vitesse élevée | [islesProjectileSegmentClearV283](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesProjectileCollisionV283.ts#L14) | 214 | X01 | QA-037 |
| COM93-05 · Obstacle bloque les attaques | [canHuntMeleeHitTarget](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/huntMeleeCombat.ts#L1162) | 213 | X01 | QA-037 |
| COM93-06 · Interruption respecte la phase | [canHuntMeleeHitTarget](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L13906) | 174 | X01 | QA-038 |
| COM93-07 · Ressources réservées une seule fois | [canHuntMeleeHitTarget](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L13906) | 217 | X01 | QA-038 |
| COM93-08 · Saisie refusée si ancrage incompatible | [canHuntMeleeHitTarget](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/huntMeleeCombat.ts#L1162) | 178 | X01 | QA-039 |
| COM93-09 · Morphologies et rigs distincts | [hunterWorldMorphologyV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/hunterWorldMorphologyV1.ts#L19) | 211 | X09 | QA-039 |
| COM93-10 · Animation et contact concordants | [canHuntMeleeHitTarget](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/huntMeleeCombat.ts#L1162) | 213 | X01 | QA-017 QA-037 QA-039 |
| COM93-11 · Code honneur préservé | [evaluateMissionHonorRules](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/honorRules.ts#L68) | 29 | X02 | QA-044 QA-061 QA-062 |
| COM93-12 · Sauvegarde/reprise sans répétition des impacts | [islesProjectileSegmentClearV283](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/IslesModeV1.tsx#L3317) | 218 | X01 | QA-036 |
| COM93-13 · Contrôles accessibles et focus perdu neutralisé | [fps-mobile](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/IslesModeV1.tsx#L919) | 176 | F01 | QA-030 |
| COM93-14 · Mesures PC/mobile sur parcours Verdant | [createIslesRenderResourcesV270](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesRenderResourcesV270.ts#L20) | 183 | J02 | QA-023 |
| COM93-15 · Captures multi-angles et validation des références | [firstPersonChoiceRefV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L21231) | 182 | X01 | QA-024 QA-039 |

### [V94 · Armes](SPEE_Armes_Projectiles_V94.md)

| Critère | Point de lecture natif | Ligne R7 | Ticket | Essais |
|---|---|---:|---|---|
| ARM94-01 · Identités natives inchangées | [solveModularWeapon](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/modularWeapons.ts#L81) | 209 | H01 | QA-012 QA-040 |
| ARM94-02 · Variantes par œuvre distinctes | [solveModularWeapon](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/modularWeapons.ts#L81) | 212 | I01 | QA-040 |
| ARM94-03 · Inventaire physique et Excel | [solveModularWeapon](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/modularWeapons.ts#L81) | 219 | A01 | QA-040 |
| ARM94-04 · Droits et provenance | [solveModularWeapon](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/modularWeapons.ts#L81) | 219 | I01 | QA-040 |
| ARM94-05 · Pièces et pivots indépendants | [solveModularWeapon](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/modularWeapons.ts#L81) | 211 | E01 | QA-041 |
| ARM94-06 · Compatibilité morphologique | [hunterWorldMorphologyV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/hunterWorldMorphologyV1.ts#L19) | 211 | E01 | QA-041 |
| ARM94-07 · Déploiement et rangement | [solveModularWeapon](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/modularWeapons.ts#L81) | 174 | X01 | QA-041 |
| ARM94-08 · Visée biomask | [biomaskVisionModeV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/biomaskVisionV1.ts#L42) | 214 | X01 | QA-041 |
| ARM94-09 · Double canon indépendant | [solveModularWeapon](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/modularWeapons.ts#L81) | 211 | X09 | QA-042 |
| ARM94-10 · Projectile unique | [IslesProjectileV268](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesEquipmentV268.ts#L34) | 214 | X01 | QA-043 |
| ARM94-11 · Collision et résolution unique | [islesProjectileSegmentClearV283](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesProjectileCollisionV283.ts#L14) | 213 | X01 | QA-043 |
| ARM94-12 · Transition FPS/TPS sans duplication | [islesProjectileSegmentClearV283](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/IslesModeV1.tsx#L3317) | 177 | X01 | QA-043 |
| ARM94-13 · Skins sans duplication logique | [solveModularWeapon](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/modularWeapons.ts#L81) | 212 | X09 | QA-042 |
| ARM94-14 · Sauvegarde des dommages | [IslesProjectileV268](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesEquipmentV268.ts#L34) | 218 | X01 | QA-042 |
| ARM94-15 · Non-régression historique et PIT | [PitCanvas](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/GameClient.tsx#L629) | 113 | X01 | QA-010 |

### [V95 · Trophées](SPEE_Trophees_Ceremonies_V95.md)

| Critère | Point de lecture natif | Ligne R7 | Ticket | Essais |
|---|---|---:|---|---|
| TRO95-01 · Identifiants natifs préservés | [recordIslesKillV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesTrophyV1.ts#L41) | 185 | H01 | QA-007 QA-044 |
| TRO95-02 · Provenance par œuvre | [recordIslesKillV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesTrophyV1.ts#L41) | 186 | I01 | QA-044 |
| TRO95-03 · Éligibilité vérifiée | [honorValue](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesFreeHuntV1.ts#L729) | 190 | X02 | QA-044 |
| TRO95-04 · Acquisition unique | [recordIslesKillV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesTrophyV1.ts#L41) | 193 | X03 | QA-044 |
| TRO95-05 · Transfert atomique | [deliverIslesTrophiesV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/IslesModeV1.tsx#L3915) | 191 | X03 | QA-045 |
| TRO95-06 · Capacité cargo | [deliverIslesTrophiesV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/IslesModeV1.tsx#L3915) | 179 | X03 | QA-045 |
| TRO95-07 · Support compatible | [checkTrophyUsageV147](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/trophyUsagesV147.ts#L374) | 178 | X03 | QA-046 |
| TRO95-08 · Dimensions et pivots | [checkTrophyUsageV147](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/trophyUsagesV147.ts#L374) | 195 | X03 | QA-046 |
| TRO95-09 · Modèle absent signalé | [checkTrophyUsageV147](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/trophyUsagesV147.ts#L374) | 195 | X03 | QA-046 |
| TRO95-10 · Rechargement sans duplication | [recordIslesKillV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesTrophyV1.ts#L41) | 194 | X03 | QA-045 |
| TRO95-11 · Caméra sans duplication | [firstPersonChoiceRefV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L21231) | 177 | X03 | QA-045 |
| TRO95-12 · Cérémonie idempotente | [stepTrophyRitual](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/trophyRitual.ts#L140) | 193 | X08 | QA-047 |
| TRO95-13 · Options visuelles | [stepTrophyRitual](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/trophyRitual.ts#L140) | 177 | X03 | QA-046 |
| TRO95-14 · Sauvegarde historique intacte | [ISLES_PROFILE_KEY_V1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesSaveV1.ts#L20) | 175 | J01 | QA-006 QA-007 |
| TRO95-15 · Preuve ingame et audit des deux moteurs | [deliverIslesTrophiesV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/IslesModeV1.tsx#L3915) | 196 | X03 | QA-011 |

### [V96 · Compagnons](SPEE_Compagnons_Montures_V96.md)

| Critère | Point de lecture natif | Ligne R7 | Ticket | Essais |
|---|---|---:|---|---|
| COMP96-01 · IDs natifs préservés | [entries](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/data/companionCatalogueV56.json#L3) | 197 | H01 | QA-048 |
| COMP96-02 · Origines séparées | [entries](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/data/companionCatalogueV56.json#L3) | 198 | H01 | QA-048 |
| COMP96-03 · Aucun doublon d’instance | [companionDepartureOfferV29](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/companionDepartureV29.ts#L43) | 205 | X04 | QA-048 QA-049 QA-050 |
| COMP96-04 · Ordres déterministes | [companionDepartureOfferV29](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/companionDepartureV29.ts#L43) | 201 | X04 | QA-049 |
| COMP96-05 · Navigation sans traversée de collision | [actMountsV153](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/mobility/mountsV153.ts#L381) | 56 | X04 | QA-049 |
| COMP96-06 · Retour au chenil | [companionDepartureOfferV29](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/companionDepartureV29.ts#L43) | 199 | X04 | QA-050 |
| COMP96-07 · Transfert atomique vaisseau | [companionDepartureOfferV29](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/companionDepartureV29.ts#L43) | 168 | X04 | QA-050 |
| COMP96-08 · Sauvegarde/reprise | [restoreCompanionMortalityV4](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/companionDeathV4.ts#L71) | 205 | X04 | QA-050 |
| COMP96-09 · Loyauté persistante | [restoreCompanionMortalityV4](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/companionDeathV4.ts#L71) | 202 | X04 | QA-050 |
| COMP96-10 · Siège unique | [actMountsV153](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/mobility/mountsV153.ts#L381) | 166 | X09 | QA-051 |
| COMP96-11 · Montée/descente sans clipping | [actMountsV153](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/mobility/mountsV153.ts#L381) | 164 | X09 | QA-051 |
| COMP96-12 · Drone et liaison | [companionDepartureOfferV29](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/companionDepartureV29.ts#L43) | 201 | X09 | QA-052 |
| COMP96-13 · Acolyte et honneur | [evaluateMissionHonorRules](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/honorRules.ts#L68) | 202 | X04 | QA-053 |
| COMP96-14 · LOD sans disparition logique | [restoreCompanionMortalityV4](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/companionDeathV4.ts#L71) | 206 | X04 | QA-049 |
| COMP96-15 · Non-régression historique | [restoreCompanionMortalityV4](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/companionDeathV4.ts#L71) | 208 | X04 | QA-011 |

### [V97 · Prothèses](SPEE_Protheses_Blessures_V97.md)

| Critère | Point de lecture natif | Ligne R7 | Ticket | Essais |
|---|---|---:|---|---|
| PRO97-01 · Préserver les six slots et leurs IDs natifs | [leftArm](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/docs/customisation-yautja-v180-bible.md#L100) | 77 | H01 | QA-054 |
| PRO97-02 · Conserver option naturelle et absence de champ | [PLAYER_BODY_SLOTS_V1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/playerProstheticsV1.ts#L9) | 86 | H02 | QA-054 |
| PRO97-03 · Séparer cosmétique et fonctionnalité | [PLAYER_BODY_SLOTS_V1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/playerProstheticsV1.ts#L9) | 77 | X07 | QA-057 |
| PRO97-04 · Vérifier latéralité anatomique | [playerProsthesisFitsV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/playerProstheticsV1.ts#L140) | 81 | X07 | QA-054 QA-055 |
| PRO97-05 · Compatibilité par morphologie | [playerProsthesisFitsV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/playerProstheticsV1.ts#L140) | 178 | X07 | QA-055 |
| PRO97-06 · Raccord peau et armure sans trou | [leftArm](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/docs/customisation-yautja-v180-bible.md#L100) | 87 | X07 | QA-055 |
| PRO97-07 · Articulations et IK cohérentes | [playerProsthesisFitsV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/playerProstheticsV1.ts#L140) | 87 | X07 | QA-055 |
| PRO97-08 · Sockets armes et accessoires | [playerProsthesisFitsV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/playerProstheticsV1.ts#L140) | 211 | X07 | QA-055 |
| PRO97-09 · Soins de terrain et atelier distincts | [transactPlayerProstheticsV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/playerProstheticsV1.ts#L312) | 82 | X05 | QA-056 |
| PRO97-10 · Choix volontaire et annulation | [transactPlayerProstheticsV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/playerProstheticsV1.ts#L312) | 82 | X07 | QA-056 QA-057 |
| PRO97-11 · Transaction de ressources idempotente | [transactPlayerProstheticsV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/playerProstheticsV1.ts#L312) | 217 | X07 | QA-057 |
| PRO97-12 · Persistance blessures et cicatrices | [observePlayerAnatomicalTraumaV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/playerProstheticsCombatV1.ts#L51) | 86 | X05 | QA-056 |
| PRO97-13 · FPS/TPS sans duplication | [firstPersonChoiceRefV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L21231) | 177 | X07 | QA-055 |
| PRO97-14 · Aucun avantage PvP ni régression historique | [PitCanvas](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/GameClient.tsx#L629) | 84 | X07 | QA-010 QA-057 |
| PRO97-15 · Preuves multiangles, tests et provenance | [playerProsthesisFitsV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/playerProstheticsV1.ts#L140) | 88 | X07 | QA-024 QA-055 |

### [V98 · Dispositifs](SPEE_Pieges_Technologies_V98.md)

| Critère | Point de lecture natif | Ligne R7 | Ticket | Essais |
|---|---|---:|---|---|
| TRP98-01 · Identités stables et provenance | [createMimicryTrapV275](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/mimicryTrapsV275.ts#L133) | 209 | H01 | QA-040 |
| TRP98-02 · Variantes non fusionnées | [createMimicryTrapV275](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/mimicryTrapsV275.ts#L133) | 212 | I01 | QA-040 |
| TRP98-03 · Inventaire physique contrôlé | [createMimicryTrapV275](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/mimicryTrapsV275.ts#L133) | 219 | A01 | QA-040 |
| TRP98-04 · Placement sur support valide | [createMimicryTrapV275](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/mimicryTrapsV275.ts#L133) | 178 | X06 | QA-058 |
| TRP98-05 · Animation synchronisée | [stepMimicryTrapV275](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L12256) | 174 | X06 | QA-058 |
| TRP98-06 · Inventaire transactionnel | [stepIslesWeaponActivationsV284](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesWeaponActivationsV284.ts#L253) | 217 | X06 | QA-058 |
| TRP98-07 · Événement unique | [stepMimicryTrapV275](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L12256) | 69 | X06 | QA-059 |
| TRP98-08 · Persistance au rechargement | [createMimicryTrapV275](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/mimicryTrapsV275.ts#L133) | 218 | X06 | QA-052 QA-059 |
| TRP98-09 · Transition FPS/TPS sans duplication | [firstPersonChoiceRefV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L21231) | 177 | X06 | QA-058 |
| TRP98-10 · Streaming sans perte | [stepIslesWeaponActivationsV284](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesWeaponActivationsV284.ts#L253) | 175 | X06 | QA-059 |
| TRP98-11 · Perception IA cohérente | [result.audio](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/mimicryTrapsV275.ts#L349) | 67 | X06 | QA-060 |
| TRP98-12 · Honneur indépendant | [evaluateMissionHonorRules](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/honorRules.ts#L68) | 29 | X02 | QA-060 |
| TRP98-13 · Récupération et épuisement | [stepIslesWeaponActivationsV284](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesWeaponActivationsV284.ts#L253) | 216 | X06 | QA-060 |
| TRP98-14 · Fidélité visuelle et audio revue | [result.audio](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/mimicryTrapsV275.ts#L349) | 219 | X06 | QA-024 QA-060 |
| TRP98-15 · Non-régression historique | [stepMimicryTrapV275](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L12256) | 220 | X06 | QA-011 |

### [V99 · Honneur](SPEE_Honneur_Alignement_V99.md)

| Critère | Point de lecture natif | Ligne R7 | Ticket | Essais |
|---|---|---:|---|---|
| HON99-01 · Préserver règles natives | [evaluateMissionHonorRules](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/honorRules.ts#L68) | 29 | A01 | QA-061 QA-064 |
| HON99-02 · Séparer rang et fonction | [GAME_RANK_SEQUENCE_V166](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/honorProgressionV166.ts#L51) | 125 | X08 | QA-053 QA-065 |
| HON99-03 · Séparer exil et Bad Blood | [recordInfractionV147](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/honorTribunalV147.ts#L558) | 33 | X08 | QA-065 |
| HON99-04 · Évaluer menace contextuelle | [judgeIslesHonorStyleV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesHonorStyleV1.ts#L44) | 30 | X02 | QA-061 |
| HON99-05 · Exclure mineurs des interactions violentes | [evaluateMissionHonorRules](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/honorRules.ts#L68) | 29 | F02 | QA-062 |
| HON99-06 · Aucun gain pour provocation initiale | [judgeIslesHonorStyleV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesHonorStyleV1.ts#L44) | 30 | X02 | QA-061 |
| HON99-07 · Renoncement possible | [judgeIslesHonorStyleV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesHonorStyleV1.ts#L44) | 13 | F02 | QA-018 |
| HON99-08 · Identité stable de la proie | [recordIslesKillV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesTrophyV1.ts#L41) | 186 | F02 | QA-018 QA-044 QA-063 |
| HON99-09 · Événement idempotent | [recordInfractionV147](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/honorTribunalV147.ts#L558) | 34 | X02 | QA-019 QA-021 QA-047 QA-063 |
| HON99-10 · Alerte locale distincte | [canSee](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesFreeHuntV1.ts#L305) | 68 | G01 | QA-064 |
| HON99-11 · Réputation par clan | [recordInfractionV147](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/honorTribunalV147.ts#L558) | 35 | X08 | QA-064 |
| HON99-12 · Transmission de preuves | [keepsTribunalDossierV147](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/honorTribunalV147.ts#L543) | 31 | X08 | QA-053 QA-064 |
| HON99-13 · Accès conditionnel explicite | [recordInfractionV147](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/honorTribunalV147.ts#L558) | 32 | X08 | QA-047 QA-065 |
| HON99-14 · Sauvegarde isolée et reprise | [SAVE_STORAGE_KEY](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/save.ts#L261) | 74 | H02 | QA-006 QA-008 QA-019 QA-063 |
| HON99-15 · Non-régression des deux moteurs | [PitCanvas](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/GameClient.tsx#L629) | 184 | J02 | QA-010 QA-011 |

### [V100 · Intégration](SPEE_Consolidation_Interactions_V100.md)

| Critère | Point de lecture natif | Ligne R7 | Ticket | Essais |
|---|---|---:|---|---|
| INT100-01 · Démarrage historique sans chargement SPEE | [GameClient](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/page.tsx#L4) | 181 | A02 | QA-002 QA-003 QA-004 |
| INT100-02 · Sauvegarde historique inchangée | [SAVE_STORAGE_KEY](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/save.ts#L261) | 175 | H02 | QA-004 QA-006 QA-007 QA-008 QA-009 QA-019 QA-022 |
| INT100-03 · Identités et provenance conservées | [CLAN_SHIP_ID](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/clanShipDocking.ts#L4) | 5 | H01 | QA-001 QA-007 QA-012 QA-024 QA-026 QA-040 QA-048 |
| INT100-04 · Changement FPS/TPS sans duplication | [firstPersonChoiceRefV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/HuntCanvas.tsx#L21231) | 177 | F01 | QA-017 QA-018 QA-028 QA-032 QA-036 QA-043 QA-055 QA-058 |
| INT100-05 · Biomask retiré puis récupéré avec même ID | [commandBiomaskV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/biomaskLifecycleV1.ts#L210) | 218 | F01 | QA-028 QA-029 |
| INT100-06 · Camouflage et perception indépendants | [canSee](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesFreeHuntV1.ts#L305) | 73 | F02 | QA-018 QA-027 QA-034 QA-060 |
| INT100-07 · Animation et collision cohérentes | [canHuntMeleeHitTarget](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/huntMeleeCombat.ts#L1162) | 213 | X01 | QA-014 QA-015 QA-017 QA-036 QA-037 QA-039 QA-041 QA-051 QA-058 |
| INT100-08 · Projectile résolu une seule fois | [islesProjectileSegmentClearV283](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesProjectileCollisionV283.ts#L14) | 214 | X01 | QA-043 |
| INT100-09 · Trophée unique et emplacement exclusif | [deliverIslesTrophiesV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/IslesModeV1.tsx#L3915) | 191 | X03 | QA-044 QA-045 |
| INT100-10 · Compagnon embarqué sans duplication | [companionDepartureOfferV29](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/companionDepartureV29.ts#L43) | 168 | X04 | QA-050 |
| INT100-11 · Prothèse compatible et côté anatomique correct | [playerProsthesisFitsV1](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/playerProstheticsV1.ts#L140) | 81 | X07 | QA-054 QA-055 |
| INT100-12 · Dispositif persistant après streaming | [stepIslesWeaponActivationsV284](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesWeaponActivationsV284.ts#L253) | 175 | X06 | QA-059 |
| INT100-13 · Honneur calculé sur événement unique, mineurs exclus des interactions violentes SPEE | [recordInfractionV147](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/honorTribunalV147.ts#L558) | 34 | X02 | QA-062 QA-063 |
| INT100-14 · Rechargement à chaque transition et retour au même vaisseau | [actClanShipDocking](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/systems/clanShipDocking.ts#L207) | 159 | F02 | QA-008 QA-009 QA-013 QA-014 QA-015 QA-016 QA-018 QA-019 QA-020 QA-021 QA-045 |
| INT100-15 · Mesures PC/mobile et captures réelles, régression historique contrôlée | [createIslesRenderResourcesV270](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesRenderResourcesV270.ts#L20) | 184 | J02 | QA-002 QA-005 QA-010 QA-011 QA-022 QA-023 QA-024 QA-025 |
