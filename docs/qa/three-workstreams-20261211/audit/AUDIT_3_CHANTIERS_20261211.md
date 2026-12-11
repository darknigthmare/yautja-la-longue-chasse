# Yautja — audit du jeu, de la bible et des classeurs

**État observé le 11 décembre 2026.** Le jeu possède déjà des systèmes persistants substantiels. Les prochains efforts utiles portent sur leur incarnation complète et sur des parcours continus : soins visibles sur tout le corps, anatomies cohérentes en mouvement, faune animée, expéditions, vie de clan, Amengi, secours spatial, furtivité, arsenal et The PIT.

Cet audit reprend les sources actuelles et corrige plusieurs constats du 9 décembre. Il distingue le code présent, les vérifications techniques consignées, les parcours réellement pilotés et la validation artistique. Il ne convertit aucun de ces niveaux en pourcentage global d’achèvement.

## 1. Base de lecture et portée

| Source de travail | Référence figée | Usage |
| --- | --- | --- |
| `main` observé avant consolidation | `b897c8e2bb91bd59cf7956787c90b190a81ce984` | Repère de publication au début du travail |
| PR #321 | `821a91f9801583955348a1dfeef1d238adf35dc6` | Base principale du code, de la bible et des trois classeurs |
| PR #315 | `6ca7b965a291f98d40f6da19bf171826146d69cb` | Parcours de vie V10, mémoire et succession |
| PR #314 | `3727c5731766a7e4d6f0da9663222e33427b782d` | Réserve V9 et faune |
| PR #322 | `2678629878aa8983c9c9f3e447a47a278a08c7bf` | Planètes vivantes et camp |
| PR #324 | `d514a787a59d9e2fe675c3c96bde33af6d29d9b2` | Terrains, largage, anatomies et établi |

Les observations des cinq PR restent séparées : leur présence sur une branche ne prouve pas leur fusion ni la qualification de leur combinaison. Le résultat des fusions et de la continuation clinique est à consigner dans l’encart final, après consolidation.

Le travail effectué ici comprend la lecture de modules et de contrats, le recomptage des classeurs, la comparaison des 246 lignes R7 entre CSV et XLSX et le calcul des empreintes de 35 fichiers sources. Les recettes et nombres de tests cités proviennent des preuves conservées dans le dépôt ; cet audit n’a pas relancé le jeu, les builds ou une recette navigateur. Les classeurs historiques sont conservés sans modification. Les empreintes SHA-256, tailles, blobs Git et URL exactes figurent dans le JSON compagnon.

Les règles de développement et les guides culturels servent de cadre : moteur natif existant, sauvegardes attribuées à leur propriétaire, variantes sourcées et création originale explicitement identifiée. Une revue de pixels, de proportions et d’animations avec validation humaine reste nécessaire pour revendiquer une fidélité visuelle 1:1. [S01] [S02] [S03] [S04]

## 2. Ce que montrent réellement les classeurs

| Population | Résultat recompté | Sens et limite |
| --- | --- | --- |
| Inventaire campagne du 03/12 | 68 fiches : 67 « Raccordé », 1 « Mission partielle » | Classement documentaire historique. La fiche partielle est R2-M017, Le Temple des Trois Ombres. Les 67 raccords ne signifient pas 67 missions entièrement jouées et artistiquement approuvées aujourd’hui. |
| Inventaire transverse du 03/12 | 145 lignes : 45 raccordées, 100 partielles | Les points n’ont ni la même taille ni le même coût. Leur ratio ne mesure pas l’avancement total du jeu. |
| Approfondissement R7 à la base #321 | 246 tâches : 139 P0, 79 P1, 28 P2 | Registre d’extension de systèmes. Le jeu peut déjà posséder un système dont l’approfondissement est encore à produire. |
| État R7 | 240 `not-implemented`, 6 `partially-implemented` | Les six partiels correspondent à l’ajournement du tribunal et à cinq points de radio. Le CSV et l’onglet « Bible R7 » correspondent exactement, cellule de donnée par cellule de donnée. |
| Formules des trois classeurs | 0 + 0 + 5 formules ; aucune cellule d’erreur Excel trouvée | Les cinq valeurs mises en cache du classeur du 09/12 ont été lues. Aucun recalcul dans Excel natif n’a été réalisé. |

Sources : inventaire [S05], continuation [S06], ancien audit [S07], registre R7 [S08].

Les cinq formules historiques donnent 68 fiches, 67 raccordées, 1 partielle, 10 priorités et 26 lignes de l’ancienne actualisation. **Ce dernier 26 est un comptage de la photographie historique des PR. Il ne compte pas les PR ouvertes aujourd’hui.** Le classeur de continuation conserve huit lots et une photographie des branches. Leur qualification renvoie au candidat d’application `4cd0a9263d544f9c2226be2bee4a39a61612572f` ; elle doit rester attachée à ce candidat. [S06] [S07] [S09] [S10]

### Corrections à apporter à la lecture de l’ancien audit

| Ancienne interprétation à éviter | État observé désormais |
| --- | --- |
| « Amengi : zéro mission jouable » | La bible complète reste `playable: false`, mais son catalogue déclare 20 adaptations natives et 128 objectifs. Sept cas navigateur ont été consignés, dont deux parcours complets P01/A01. Dix-huit parcours restent sans pilotage intégral et GameClient entier n’est pas couvert par cette recette. [S17] [S18] [S19] |
| « La première prothèse clinique de bras reste à faire » | Le bras absent puis remplacé est relié au rendu. Le parcours clinique visible et sa reprise possèdent des preuves bornées. Les jambes et les yeux sont le prolongement utile à la base auditée. [S13] [S14] [S15] |
| « Les 246 tâches R7 sont toutes absentes » | Six sont désormais partielles. Les trois parcours INT01/02/03 restent `design-only-not-implemented`, même si leurs systèmes de base possèdent déjà du code. [S08] [S31] [S32] [S33] |
| « Il reste à introduire toute la réserve ou tout l’abordage » | Les branches livrent déjà terrain, identité des proies, largage, captif mobile, dangers et reprise. Les vrais écarts concernent notamment animation complète de la faune, coque détruite et séquence extérieure. [S21] [S27] [S34] |
| « La succession, le camp ou les réserves de recharge n’existent pas » | V9/V10 de la vie et PR322 apportent déjà des briques correspondantes. Leur intégration continue reste à qualifier ; l’audit ne les remet pas à zéro. [S20] [S22] |

## 3. Dix chantiers à avancer

L’ordre proposé privilégie d’abord la continuité vécue par le joueur et les parties qui réutilisent des systèmes existants. Il constitue une recommandation de production, pas une modification des priorités P0/P1/P2 du registre R7. Chaque lot doit garder un périmètre court, jouable et vérifiable. Les fusions et la qualification de la version commune constituent le préalable transversal à ces dix chantiers.

### 1. Clinique, jambes et yeux persistants

**Déjà présent.** Soins gratuits essentiels et pose volontaire consentie existent. Bras absents puis mécaniques visibles. Jambes/yeux sont enregistrés mais sans leur rendu clinique dédié à 821a91f.

**Prochaine livraison.** Achever les projections des jambes dans tous les rendus joueur, puis produire un œil clinique dédié et un état lisible de prothèse endommagée. Conserver un atelier accessible au clan et une infirmerie de bord.

**Condition de sortie.** Blessure réelle, retour physique, soin à zéro marque, côté exact, rechargement puis nouveau départ. Même propriétaire, aucun double débit ni malus répété. Vérifier DOM, traversée, Canvas et visages.

**Fidélité et lore.** Réparation sans perte d’honneur. Pose élective : conséquence sociale locale annoncée, une fois par membre, exemptée pour Bad Blood dans la règle actuelle. Ne pas transformer cette coutume de clan en loi universelle. [S11] [S12] [S13] [S14] [S15] [S16]

### 2. Anatomies et masques fidèles en mouvement

**Déjà présent.** PR324 expose neuf entrées avec six identifiants historiques, un Upgraded de 15 parties, neuf études de dos et des raccords peau/masque corrigés. Les dos restent fixes et le bas du visage Spiked est reconstruit.

**Prochaine livraison.** Achever un gabarit complet à la fois : face, profils, dos animé, corpulence, mandibules et masque. Commencer par les variantes dont les parties sont réellement disponibles.

**Condition de sortie.** Mêmes proportions sans armure, arrêt/marche/course/saut/coup et changement de direction. Comparaison avec la référence exacte et revue humaine consignée pour chaque partie revendiquée 1:1.

**Fidélité et lore.** Conserver variante, édition et origine. Hornhead/Spiked ne deviennent pas des espèces officielles. Une surface cachée reconstruite reste identifiée comme création du jeu. [S34] [S03] [S04]

### 3. Faune vivante de la Réserve

**Déjà présent.** PR314 apporte huit modèles GLB et seize vues PNG pour onze profils. Ils sont statiques. PR324 agrandit 28 secteurs existants et raccorde le largage au manifeste sauvegardé.

**Prochaine livraison.** Animer une proie complète du repos à la capture : déplacement, fuite, attaque, blessure, entrave, stase et mort. Rejouer cette chaîne sur les grands terrains avec le vrai largage.

**Condition de sortie.** Le même individu sort du vaisseau, se déplace sur des appuis réels, conserve blessure et stase après rechargement, puis rentre dans la même caisse. Contrôler tailles, contacts, pause et mobile.

**Fidélité et lore.** Respecter espèce, anatomie et comportement. Les quatre réserves et leurs secteurs sont des créations du jeu ; une nouvelle palette ou une extension de carte n’ajoute pas un lieu canonique. [S21] [S34]

### 4. Expéditions souterraines et camp durable

**Déjà présent.** PR322 documente 92 corps, 18 systèmes, 24 routes, 240 départs de camp et 120 individus de deux espèces voyageuses. Installation, stock de kits et recharge des doses scellées existent. Les réseaux souterrains multiétages restent ouverts.

**Prochaine livraison.** Livrer une grotte à trois niveaux avec une proie traçable, un compagnon, une charge et une route de secours. Raccorder le retour au stock et aux réserves réels du camp.

**Condition de sortie.** Changement d’étage et reprise conservent orientation, blessure, charge et identités. Sortie toujours praticable ; aucun objet recréé ; passage des montures vérifié ou stationnement physique expliqué.

**Fidélité et lore.** Le terrain, les ressources et les traces déterminent la chasse. Les biomes et villes originaux gardent leur provenance distincte des lieux vus dans les œuvres. [S22] [S31]

### 5. Parcours de vie et conséquences de clan

**Déjà présent.** PR315 V10 relie Saal à une vraie recherche spatiale, avec mesures et faux écho ; V9 fournit déjà mémoire et succession. La chasse finale BB-E2 reste explicitement ouverte. Le tribunal sait ajourner/réouvrir ; son audience physique reste à faire.

**Prochaine livraison.** Achever BB-E2 jusqu’au retour et à sa conséquence persistante, puis matérialiser une audience avec témoins. Reprendre séparément la fiche R2-M017 historiquement partielle après comparaison avec le parcours réel.

**Condition de sortie.** Départ, objectifs, témoins, issue, abandon/reprise et conséquence s’enchaînent sur la même sauvegarde. Aucun rang acquis sur la seule statistique ; l’héritier ne recrée pas les objets du défunt.

**Fidélité et lore.** Séparer rang rituel, réputation locale, crime établi, exil et statut Bad Blood. Un témoin rapporte ce qu’il a perçu. La chirurgie réparatrice ne crée pas une faute. [S20] [S35] [S05]

### 6. Amengi : finir les parcours natifs restants

**Déjà présent.** Vingt adaptations natives et 128 objectifs sont déclarés dans le catalogue. Sept cas navigateur sont consignés, dont deux parcours complets P01/A01 ; dix-huit parcours restent sans pilotage intégral. La bible complète reste marquée non jouable.

**Prochaine livraison.** Qualifier P02/A02 depuis une vraie fin de P01/A01, puis produire les éléments propres à P04 (skiff) et A10 (fabrication Alpha), avec dialogues et animations spécifiques.

**Condition de sortie.** Parcours complet, défaite/abandon/reprise, équipement et sortie persistants, puis ouverture légitime de la mission suivante. Qualifier la mémoire sans préremplir ses sept prérequis dans le parcours annoncé.

**Fidélité et lore.** Séparer présent et mémoire ancestrale. Les corps Amengi vivants sont une reconstruction du projet ; statues et carapace de figurine ne prouvent pas des castes biologiques officielles. [S17] [S18] [S19]

### 7. Abordage, coque détruite et secours extérieur

**Déjà présent.** V17 possède déjà avaries persistantes, isolation des vannes, captif mobile qui cherche un couvert et sauvegarde des blessures/fractions. Le lot cite 354 tests et quatre groupes navigateur bornés. Coques détruites et séquence extérieure complète restent ouvertes.

**Prochaine livraison.** Compléter un cas de coque inutilisable : sortie, survivant blessé, caisse unique, remorquage ou secours et retour dans un navire possédé. Ensuite étendre plateformes/écoutilles mobiles.

**Condition de sortie.** Coupe du réacteur et fermeture de fuite restent distinctes. Corps, cargaison, propriété, oxygène et coûts ont un seul état avant/après reprise. Le captif ne traverse ni cloison ni vide pour rejoindre le joueur.

**Fidélité et lore.** Captif et effets atmosphériques sont des créations identifiées. Sauver un allié ne donne pas automatiquement droit à sa coque ni à toutes ses possessions. [S27] [S28] [S32]

### 8. Furtivité, relais et renforts limités

**Déjà présent.** La radio V1 transmet une observation vieillissante avec délai et accusé de réception distincts. Cinq tâches SYS17 restent partielles. Les deux postes authored, relais destructible et réserve de renforts finie sont encore à produire.

**Prochaine livraison.** Construire deux postes reliés à un relais destructible avec un petit groupe de renforts réellement présent. Donner un retour clair de l’émission, de l’ACK et de la rupture.

**Condition de sortie.** Un garde ne sait que ce qu’il a vu/reçu. Détruire le relais bloque les messages futurs mais n’efface pas ceux reçus. Renforts, corps et mémoire locale survivent à la reprise sans duplication.

**Fidélité et lore.** Aucune connaissance automatique du rang, de la faction ou de l’identité derrière un masque. Le camouflage et le mimétisme interagissent avec la perception réelle. [S25] [S26] [S08]

### 9. Arsenal exact et vie des objets

**Déjà présent.** V265 annonce 407 références, dont 68 couvertes par l’arsenal et 228 sans lien d’équipement (224 illustrations et quatre études). Les identités de variantes sont protégées ; ce classement n’est pas un taux de complétude.

**Prochaine livraison.** Fermer un petit lot d’armes entièrement observables avec leur côté, pivot et version exacte, puis relier perte, récupération, dépôt, réparation et restitution à une instance possédée.

**Condition de sortie.** Silhouette et montage comparés à la référence, animation sans armure puis avec l’équipement, même identifiant avant/après service, aucun doublon de récompense ni de paiement à la reprise.

**Fidélité et lore.** Une décoration Cleopatra ne crée pas un nouveau disque. Les côtés Viper n’imposent pas un double armement. Exalted reste en étude tant que sa paire exacte n’est pas établie. [S23] [S24]

### 10. The PIT : une carrière incarnée

**Déjà présent.** Le code définit six titres et trois épreuves par titre, donc dix-huit événements persistants. Le règlement des gains contrôle propriétaire et ordre. INT03 (PIT, rivalité, mandat, relève) demeure conçu sans implémentation intégrale.

**Prochaine livraison.** Finir les trois rencontres d’un premier titre avec entrées/sorties, gestes, réactions, défaite supportable et retour physique au clan. Raccorder ensuite une rivalité et sa mémoire.

**Condition de sortie.** Avatar et équipement identiques entre hub et arène ; frappes/hitboxes cohérentes ; victoire attribuée une fois ; abandon/défaite/reprise ne cassent pas la carrière ; récompense visible au retour.

**Fidélité et lore.** Un titre sportif ne vaut pas automatiquement rite de sang ou promotion de clan. Préserver l’identité de chaque combattant et l’origine des styles empruntés. [S29] [S30] [S33]

## 4. Règle clinique à conserver pendant la continuation

Le code distingue sept emplacements corporels et trois familles de prothèses : bras, jambes et yeux. La pose essentielle restaure gratuitement la fonction ; une perte de membre demeure mémorisée comme telle derrière son remplacement. Un tissu seulement défaillant peut être soigné. Les transactions vérifient propriétaire, révision et répétition de commande. Le torse ne peut pas recevoir artificiellement une prothèse de membre. [S11]

Le lieu est déjà une condition réelle : loge du clan ou infirmerie de bord pour la reconstruction, loge pour la pose élective. L’option élective demande un consentement et coûte actuellement 40 marques pour un bras ou une jambe, 30 pour un œil. La première pose élective sur un emplacement applique −4 à une **estime traditionaliste locale**, sauf profil Bad Blood. Elle ne modifie pas automatiquement l’honneur global, le rang ou le statut Bad Blood. Ces nombres sont des paramètres du jeu. Les trois modes de gravité et les pénalités de mouvement bornées soutiennent une persistance supportable ; le mode assisté conserve une vitesse de 1. [S11] [S12]

Les pièces mécaniques ref12 existantes sont une adaptation originale du clan, marquée `generated-unvalidated`. Leur présence ne certifie pas Bionic ou Jotun 1:1. Une prothèse réparatrice ne doit donc pas se transformer en sanction morale par défaut. Pour l’électif, le jeu peut conserver la réaction locale déjà codée et l’annoncer avant le choix. Toute affirmation d’interdit universel du « code Yautja » nécessiterait une source canonique explicite que cet audit de code n’établit pas. [S03] [S04] [S11] [S16]

La preuve historique du bras décrit un coup réel, Second Wind, amputation, retour physique, atelier, pose gratuite puis reprise. La fixture préconfigure cependant mode sévère, faible santé, medicomp et zéro marque. Le parcours de 15 contrôles et la passe suivante de 21 contrôles pour l’absence du bras qualifient ce périmètre. Ils ne constituent pas une campagne complète recommencée depuis une nouvelle partie. [S14] [S15]

## 5. Rendre l’avancement comparable

| Niveau | Preuve à conserver | Ce qu’on peut annoncer |
| --- | --- | --- |
| Conçu | Fiche de bible, tâches et scénarios identifiés | Règles et contenu spécifiés |
| Implémenté | Modules appelés par le vrai jeu, données et propriétaires identifiés | Comportement présent dans le candidat |
| Testé techniquement | Commande, résultat, commit, portée et cas négatifs | Contrats ciblés vérifiés |
| Parcours joué | Actions et transitions réelles, reprise et captures du même candidat | Scénario précis qualifié dans l’environnement indiqué |
| Validé artistiquement | Référence exacte, comparaison et décision humaine consignée | Pièces ou variantes explicitement acceptées |

Les fichiers et rapports existants restent attachés à leur source. Après une fusion, un résultat antérieur peut éclairer le risque ; la preuve finale doit désigner le candidat intégré et les chemins réellement rejoués. Une table verte, un sélecteur, un PNG ou une compilation réussie ne suffit pas à valider tous les niveaux. [S01] [S02] [S04] [S10]

## 6. Actualisation après consolidation

**État de cet encart : à compléter par le responsable des fusions.** Cette séparation conserve la traçabilité de l’audit tout en permettant de rendre compte du travail réalisé pendant cette même session.

| Élément | Résultat postérieur à consigner |
| --- | --- |
| Commit intégré et branche | SHA exact et référence publiée |
| PR fusionnées | Numéros, têtes intégrées et exceptions éventuelles |
| Continuation clinique jambes | SHA, chemins réellement raccordés, tests et parcours vérifiés |
| Œil clinique | Asset dédié, rendu facial et qualification, ou état explicitement ouvert |
| Vérification finale | Build/typecheck/recettes exécutés sur le candidat final avec leurs limites |

Pour actualiser les dix priorités, retirer uniquement le reliquat réellement démontré par cette nouvelle preuve. Par exemple, une projection technique des jambes déplace le premier chantier vers l’œil, les états endommagés et la recette des rendus ; elle ne confère pas d’approbation artistique aux pièces.

## Sources figées

Les liens suivants désignent les bytes audités à un commit exact. Le JSON compagnon conserve en plus leur SHA-256 et leur identifiant de blob Git. Les nombres de tests consignés dans ces documents restent des résultats historiques de leurs candidats, sauf mention explicite de nouvelle exécution dans l’encart précédent.

- **S01** — [`AGENTS.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/AGENTS.md) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S02** — [`docs/GAMEDEV_AGENT_GUIDE.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/GAMEDEV_AGENT_GUIDE.md) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S03** — [`docs/campagne/culture-yautja/README.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/culture-yautja/README.md) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S04** — [`docs/campagne/culture-yautja/RELECTURE_DES_CREATIONS.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/culture-yautja/RELECTURE_DES_CREATIONS.md) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S05** — [`production/INVENTAIRE_BIBLE_20261203.xlsx`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/production/INVENTAIRE_BIBLE_20261203.xlsx) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S06** — [`production/BIBLE_CONTINUATION_20261210.xlsx`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/production/BIBLE_CONTINUATION_20261210.xlsx) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S07** — [`docs/audit-global-20261209/AUDIT_PRIORITES_YAUTJA_REPRISE2_20261209.xlsx`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/audit-global-20261209/AUDIT_PRIORITES_YAUTJA_REPRISE2_20261209.xlsx) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S08** — [`docs/campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S09** — [`production/BIBLE_CONTINUATION_20261210.json`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/production/BIBLE_CONTINUATION_20261210.json) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S10** — [`docs/qa/bible-continuation-20261210/README.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/qa/bible-continuation-20261210/README.md) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S11** — [`app/game/systems/playerProstheticsV1.ts`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/playerProstheticsV1.ts) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S12** — [`app/game/systems/playerProstheticsAccessV1.ts`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/playerProstheticsAccessV1.ts) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S13** — [`app/game/playerProstheticsVisualV1.ts`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/playerProstheticsVisualV1.ts) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S14** — [`docs/campagne/atelier-reconstruction-visible-v1-20261210.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/atelier-reconstruction-visible-v1-20261210.md) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S15** — [`docs/campagne/atelier-absence-bras-v1-20261210.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/atelier-absence-bras-v1-20261210.md) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S16** — [`production/player-prosthetics-visual-v1/README.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/production/player-prosthetics-visual-v1/README.md) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S17** — [`docs/campagne/amengi/campaigns.json`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/amengi/campaigns.json) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S18** — [`docs/campagne/amengi/INTEGRATION_NATIVE_V2.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/amengi/INTEGRATION_NATIVE_V2.md) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S19** — [`app/game/systems/amengiNativeHuntV1.ts`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/amengiNativeHuntV1.ts) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S20** — [`docs/gameplay/life-paths-v10-20261210.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/6ca7b965a291f98d40f6da19bf171826146d69cb/docs/gameplay/life-paths-v10-20261210.md) — `6ca7b965a291f98d40f6da19bf171826146d69cb`.
- **S21** — [`docs/gameplay/RESERVE_CONTINUATION_V9_2026-12-11.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/3727c5731766a7e4d6f0da9663222e33427b782d/docs/gameplay/RESERVE_CONTINUATION_V9_2026-12-11.md) — `3727c5731766a7e4d6f0da9663222e33427b782d`.
- **S22** — [`docs/campagne/planetes-vivantes-20261210/SUIVI_IMPLEMENTATION.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2678629878aa8983c9c9f3e447a47a278a08c7bf/docs/campagne/planetes-vivantes-20261210/SUIVI_IMPLEMENTATION.md) — `2678629878aa8983c9c9f3e447a47a278a08c7bf`.
- **S23** — [`docs/official-arsenal-reference-links-v265.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/official-arsenal-reference-links-v265.md) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S24** — [`app/game/hunterOfficialArsenalReferencesV265.ts`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/hunterOfficialArsenalReferencesV265.ts) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S25** — [`docs/hunt-contact-radio-sys17-v1-20261210.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/hunt-contact-radio-sys17-v1-20261210.md) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S26** — [`app/game/systems/huntContactRadioV1.ts`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/huntContactRadioV1.ts) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S27** — [`docs/ship-boarding-v17-validation-20261209.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/ship-boarding-v17-validation-20261209.md) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S28** — [`app/game/systems/shipBoardingNativeSystemsV13.ts`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/shipBoardingNativeSystemsV13.ts) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S29** — [`app/game/systems/pitCampaignCareerSave.ts`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/pitCampaignCareerSave.ts) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S30** — [`app/game/systems/pitCampaignCareer.ts`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/pitCampaignCareer.ts) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S31** — [`docs/campagne/approfondissement-systemique-20261207/INT01-PARCOURS-R7-20261208.json`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/approfondissement-systemique-20261207/INT01-PARCOURS-R7-20261208.json) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S32** — [`docs/campagne/approfondissement-systemique-20261207/INT02-PARCOURS-R7-20261208.json`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/approfondissement-systemique-20261207/INT02-PARCOURS-R7-20261208.json) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S33** — [`docs/campagne/approfondissement-systemique-20261207/INT03-PARCOURS-R7-20261208.json`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/approfondissement-systemique-20261207/INT03-PARCOURS-R7-20261208.json) — `821a91f9801583955348a1dfeef1d238adf35dc6`.
- **S34** — [`docs/reserve-anatomie-etabli-v264-20261211.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d514a787a59d9e2fe675c3c96bde33af6d29d9b2/docs/reserve-anatomie-etabli-v264-20261211.md) — `d514a787a59d9e2fe675c3c96bde33af6d29d9b2`.
- **S35** — [`docs/tribunal-ajournement-sys06-20261210.md`](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/tribunal-ajournement-sys06-20261210.md) — `821a91f9801583955348a1dfeef1d238adf35dc6`.

[S01]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/AGENTS.md
[S02]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/GAMEDEV_AGENT_GUIDE.md
[S03]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/culture-yautja/README.md
[S04]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/culture-yautja/RELECTURE_DES_CREATIONS.md
[S05]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/production/INVENTAIRE_BIBLE_20261203.xlsx
[S06]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/production/BIBLE_CONTINUATION_20261210.xlsx
[S07]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/audit-global-20261209/AUDIT_PRIORITES_YAUTJA_REPRISE2_20261209.xlsx
[S08]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv
[S09]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/production/BIBLE_CONTINUATION_20261210.json
[S10]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/qa/bible-continuation-20261210/README.md
[S11]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/playerProstheticsV1.ts
[S12]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/playerProstheticsAccessV1.ts
[S13]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/playerProstheticsVisualV1.ts
[S14]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/atelier-reconstruction-visible-v1-20261210.md
[S15]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/atelier-absence-bras-v1-20261210.md
[S16]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/production/player-prosthetics-visual-v1/README.md
[S17]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/amengi/campaigns.json
[S18]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/amengi/INTEGRATION_NATIVE_V2.md
[S19]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/amengiNativeHuntV1.ts
[S20]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/6ca7b965a291f98d40f6da19bf171826146d69cb/docs/gameplay/life-paths-v10-20261210.md
[S21]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/3727c5731766a7e4d6f0da9663222e33427b782d/docs/gameplay/RESERVE_CONTINUATION_V9_2026-12-11.md
[S22]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2678629878aa8983c9c9f3e447a47a278a08c7bf/docs/campagne/planetes-vivantes-20261210/SUIVI_IMPLEMENTATION.md
[S23]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/official-arsenal-reference-links-v265.md
[S24]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/hunterOfficialArsenalReferencesV265.ts
[S25]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/hunt-contact-radio-sys17-v1-20261210.md
[S26]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/huntContactRadioV1.ts
[S27]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/ship-boarding-v17-validation-20261209.md
[S28]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/shipBoardingNativeSystemsV13.ts
[S29]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/pitCampaignCareerSave.ts
[S30]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/app/game/systems/pitCampaignCareer.ts
[S31]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/approfondissement-systemique-20261207/INT01-PARCOURS-R7-20261208.json
[S32]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/approfondissement-systemique-20261207/INT02-PARCOURS-R7-20261208.json
[S33]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/campagne/approfondissement-systemique-20261207/INT03-PARCOURS-R7-20261208.json
[S34]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d514a787a59d9e2fe675c3c96bde33af6d29d9b2/docs/reserve-anatomie-etabli-v264-20261211.md
[S35]: https://github.com/darknigthmare/yautja-la-longue-chasse/blob/821a91f9801583955348a1dfeef1d238adf35dc6/docs/tribunal-ajournement-sys06-20261210.md
