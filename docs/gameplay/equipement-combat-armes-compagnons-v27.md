# V27 — Armes de mêlée effectivement équipées pour les Acolytes et compagnons

**Projet :** Yautja — La Longue Chasse. **Date :** 8 décembre 2026.  
**Branche :** V27 empilée sur PR #284, qui dépend de la triade tactique V25.1 et de la maîtrise terrain du propriétaire #269.  
**Statut :** V27.3 : passage physique pour les compagnons en Suivre et diagnostic de mêlée partagé avec le HUD, après la protection du joueur et la sélection d'une cible accessible de V27.2. Le détail des preuves et de leurs limites figure à la fin de ce document. Branche de travail ouverte, sans nouvelle production artistique ni fusion.

## 1. Le manque corrigé

Les personnages de la triade possèdent déjà **un Loadout réellement défini** (deux emplacements d'armes, deux emplacements d'outils, armure). Les films, les compagnons originaux et les personnages historiques n'utilisent pas tous les mêmes équipements. Pourtant leur frappe d'escorte avait une portée fixe de **108 unités de jeu** et le rendu de mission choisissait systématiquement le premier slot d'arme avec une extension générique des wristblades.

La V27 commence à exploiter **les armes de mêlée réellement déclarées** à cette identité, avec une distinction de portée **physique** et de rendu, sans prétendre avoir fabriqué les nouveaux sprites des héros. Une arme officielle comme le smart-disc ou le plasmacaster n'est **jamais** convertie en mêlée ou en projectile imaginaire pour gonfler les statistiques.

## 2. Mécanique exacte

| Arme déjà présente dans les deux slots du vrai chasseur | Portée géométrique | Animations/rendu du jeu |
| --- | ---: | --- |
| Wristblades | 108 unités de jeu | Le slot réellement occupé est choisi, extension pendant la frappe du personnage |
| Combistick | 146 unités de jeu | Le slot déclaré est sélectionné ; frappe d'allonge, sans boule de plasma ni bonus de dégâts artificiel |
| Ni l'une ni l'autre | 108 unités (ancienne défense rapprochée) | Le porteur conserve son équipement, sans faux wristblades ni prétention d'arme signature certifiée 1:1 |

Ces distances sont des **valeurs originales d'équilibrage**, pas des dimensions canoniques des armes. Le même déplacement 2D, la physique, la trajectoire, les plateformes, le mur, le couvert opaque et la ligne de vue déterminent toujours si la vraie frappe peut toucher. Aucun bonus ou niveau n'est attribué par une simple posture.

### Selon les ordres V25

- **Suivre / Couvrir :** le compagnon préfère le combistick **s'il le possède déjà**, pour se positionner à l'avant et garder un ennemi menaçant à distance.
- **Tenir / Regrouper / Extraction :** il préfère les wristblades **s'il les possède déjà**, pour un combat plus proche.
- Si l'arme préférée n'est pas présente, il n'utilise **que l'autre arme de mêlée réellement équipée**. Si les deux manquent, il conserve la frappe rapprochée de compatibilité en attendant un traitement visuel spécifique.

Cette politique suit la personnalité et le matériel existant ; elle n'introduit pas de nouvelle caste, d'autorité de clan, de droit à un biomask, de véhicule ou de rang social.

**IMPORTANT :** le bonus de maîtrise V26.1 reste max(V22, loyauté V26) + serment pledged, plafonné à +6. La V27 ne change ni les PV, ni les dégâts de base, ni la cadence, ni les collisions de projectile, ni le choix du chef de clan.

## 3. Gestion des héros historiques et héritiers

Les compagnons tirés des références Predator/AVP/NECA/PHG conservent leurs **deux emplacements d'armes existants**. La V27 ne génère ni nouvelle arme signature de Exalted, Dark, Wolf, Scar, Celtic, Chopper, City Hunter ou Dek, et ne prête pas à un héritier original les équipements appartenant au mort.

Un Yautja de continuité historique part quand sa mission filmique arrive. Son ancien slot de combistick ne devient pas automatiquement la propriété du joueur. Un nouvel héritier du clan dispose de **son propre kit** et de ses propres reçus de loyauté.

**Le jeu représente encore les corps par ses six morphotypes bitmap natifs.** Le chargement du slot réel n'est pas un sprite 1:1 de l'arme filmique, et le comportement de la lance ne garantit pas une nouvelle animation de hampe articulée tant que ces images ne sont pas produites et validées.

## 4. Fichiers et gameplay raccordés

- app/game/systems/companionCloseCombatV27.ts : lecture des deux WeaponId du vrai Loadout, choix déterministe par posture, slot 0/1, portée physique et provenance « recorded-loadout » ou « unverified-close-defence ». Aucun registre d'acquisition.
- app/game/systems/huntInsertion.ts : le test réel de frappe prend désormais la portée de l'arme du compagnon. Les validations d'ennemi vivant, engagé, visible, non-boss, portée verticale et couvert opaque restent **toutes nécessaires**.
- app/game/HuntCanvas.tsx : le mini-chasseur affiché en mission sélectionne **le bon slot**, ne sort les wristblades pendant le coup que si c'est vraiment l'arme choisie, et montre la source/portée dans le HUD de triade.
- app/game/CompanionResidencePanel.tsx : affiche les vraies stats individuelles (PV, dégâts de base, intervalle de coups) et l'arme associée aux deux familles de tactiques. Ce panneau n'effectue **aucune mutation de la sauvegarde** et ne vend aucune arme.
- tests/companion-close-combat-v27.test.mjs : vérifie tous les ID du roster, les deux originaux Ka’rhek/Saar-Kesh, les deux slots d'armes, les postures, la portée géométrique, les couvertures, les ennemis fuyants, les boss et les raccordements JSX.
- Workflow V27 : exécution des nouveaux tests, du moteur natif (hunt-insertion) et du pont de loyauté V26, TypeScript et lint.

## 5. Recette joueur

1. **Ka’rhek :** en Suivre ou Couvrir, il utilise son combistick (slot 0, portée 146). En Tenir ou Regrouper, il utilise ses wristblades (slot 1, portée 108). Les deux modèles doivent être effectivement enregistrés dans son équipement ; le passage de posture ne les crée pas.
2. **Saar-Kesh :** dans son kit d'acolyte, les wristblades sont au slot 0 et le combistick au slot 1 : le rendu doit effectivement **changer de slot**, et non donner une arme du chef à ce cadet.
3. **Précision :** positionner un ennemi hostile à 130 unités : la lance peut toucher, les wristblades ne peuvent pas ; à 147 unités la lance ne touche pas. Les couverts opaques empêchent encore les deux.
4. **Code de chasse :** un ennemi qui se replie, n'a jamais engagé la triade, ou est un boss ne devient pas une cible gratuite. L'allonge ne doit pas faire passer l'attaque à travers un obstacle.
5. **Retour au vaisseau :** ordres extraction, sauvetage et statuts de blessure restent entièrement gérés par le moteur d'embarquement, pas par l'arme.
6. **Reprise :** le même ID compagnon et le même ordre de checkpoint rétablissent le même choix d'arme ; aucune nouvelle case de sauvegarde ou migration nécessaire.
7. **Compatibilité V21/V24 atelier :** les plaques, teintes, brassards forgés et matériaux possédés sont **orthogonaux** à cette compétence. Un brassard décoratif ne transforme pas le combo de base en canon/plasma.

## 6. Production artistique encore à réaliser

Chaque arme portée par une identité doit être revue à l'échelle de son morphotype et de la source visuelle 1:1 :

- **Combistick :** hampe (base + pointe + segments télescopiques), plusieurs états replié/déplié, poignée et main distinctes, pivot d'épaule/coude, accrochage dos/hanche, directions G/D, poses garde/extension/impact/repli et collision visuelle cohérente avec l'allonge 146.
- **Wristblades :** plusieurs lames et segments séparés, trappe, gauntlet, translation par rail, pivot poignet, pose dos, blocage à hauteur du corps, impacts et esquive. Une teinte de brassard de clan n'est pas une nouvelle paire officielle de lames.
- **Exalted/Dark/Wolf/Scar/Celtic/Chopper :** les véritables modèles doivent provenir des références attribuées à leur oeuvre (film/jeu/figurine), sans transformer les armes du joueur en patrimoine du héros. Les capacités et silhouettes particulières ne sont **pas jouables dans cette tranche**.
- **Fidélité 1:1** : sourcer la frame/édition/jeu, dimensions, alpha, colorimétrie, profondeur, occlusion dreadlocks, six corps, pivots et rendu en jeu. Le fait de choisir le vrai slot d'arme ne certifie pas les images.

## 7. Critères d'acceptation avant fusion

- CI du **dernier SHA** : nouveaux tests V27 + intégration V26 + vrai moteur/roster + TypeScript/ESLint.
- Test navigateur en vue de côté sur chaque morphotype, masque/visage, direction, dénivellation, garde/attaque, extraction et reprise.
- Ne pas réintégrer la PR #281 ancienne sans V26.1. Réconcilier aussi la garde-robe V24 de PR #279 et les biomasks V24.1 de PR #282.
- Aucune perte de données, double arme, promotion de rang ou signature canonique attribuée sans source et sans objet physiquement obtenu.
- **Non livré :** images/sprites UHD nouveaux, nouveaux projectiles, armes uniques animées, Vercel, fusion dans main, réussite CI tant que les jobs ne sont pas conclus.


## V27.1 — Couloir de frappe et sécurité de l'escouade

L'allonge réelle du combistick doit respecter la **présence des autres Yautja**, pas simplement les couverts du décor. La suite V27.1 ajoute une vérification géométrique de la trajectoire entre le centre du porteur et celui de sa cible. Une lance ou une lame ne peut pas traverser le second compagnon pour atteindre un adversaire alors que celui-ci se trouve réellement dans le couloir de frappe.

- **Compagnon debout :** frappe suspendue si son corps est entre la main et la cible, jusqu'à ce qu'une position sûre soit libre.
- **Compagnon au sol ou laissé derrière :** son corps reste physiquement présent et empêche encore la traversée. Une posture « Tenir » ne rend pas un équipier intangible.
- **Embarqué ou évacué :** ce corps ne peut pas rester un obstacle fantôme dans le combat, conformément au moteur d'extraction.
- **Compagnon derrière le tireur ou au-delà de la cible :** la frappe est autorisée si toutes les autres règles sont satisfaites.
- **Compagnon en hauteur hors de la trajectoire :** ne bloque pas abusivement une attaque au sol.
- **Coordonnées invalides :** la frappe est refusée, et non miraculeusement prolongée.

Le contrôle utilise un test de segment contre le rectangle du corps, avec **5 unités de marge de sécurité**. C'est une tolérance d'équilibrage et d'animation, pas une dimension officielle d'une lance Yautja. La V27.1 **n'ajoute pas** de dégâts amicaux ou de points de vie : elle évite une frappe incohérente. L'IA peut encore se déplacer réellement, regrouper la formation et tenter sa frappe au prochain cooldown normal.

**Implémentation :** companionMeleeCorridorClearV271 dans app/game/systems/companionCloseCombatV27.ts, appliqué par stepHuntCompanions après la portée et avant la ligne de vue. Les tests incluent un deuxième Yautja placé physiquement entre la lance et sa cible, puis écarté ; aucune hitbox, propriété, statut de mission ou sauvegarde n'est ajoutée.

**À réaliser visuellement :** animation d'évitement de lance entre alliés, échange d'axes de couverture, transition épaule-poignet, effets sonores gestuels et rigging 1:1 de hampe/pointes avant de certifier la chorégraphie. Aucun de ces sprites nouveaux n'est revendiqué dans V27.1.

## V27.2 — Protection du joueur et choix d'une cible accessible

### Deux défauts reproduits avec le moteur du jeu

1. Ka’rhek à `x=500`, le joueur à `x=570` et un ennemi à `x=630`, au même niveau : le contrôle V27.1 ne prenait en compte que l'autre compagnon. La lance pouvait donc atteindre l'ennemi à travers le joueur.
2. Un ennemi proche masqué par un compagnon pouvait monopoliser la sélection. Le moteur refusait le coup, mais ne considérait pas un autre ennemi engagé et dégagé à portée. Le même second ennemi était frappé dès que le premier était retiré de la scène.

Le rectangle réel du joueur rejoint désormais les corps protégés par le contrôle du couloir. Un chevauchement avec l'origine du coup reste bloquant. Il n'existe pas d'exemption permettant de frapper à travers un joueur superposé au compagnon.

La décision de poursuite et la décision de frappe sont désormais distinctes dans `stepHuntCompanions` :

- le déplacement conserve la cible admissible la plus proche et les règles physiques existantes ;
- après le déplacement, le moteur cherche une cible admissible dont la portée, le couloir et la ligne de vue autorisent effectivement le coup ;
- les restrictions liées aux ordres, à l'engagement, à la perte de contact et aux boss restent appliquées à toutes les cibles candidates ;
- un refus de frappe ne consomme aucun cooldown, ne produit aucun flash d'impact et n'émet aucun bruit de mêlée dans `HuntCanvas` ;
- le dégagement réel du joueur ou du compagnon permet la prochaine frappe normale.

Si le joueur reste dans le passage vers l'unique ennemi, le compagnon attend une trajectoire libre. Cette tranche ne lui ajoute pas de chemin de contournement. L'acquisition en ordre **Tenir** reste limitée à 100 unités comme auparavant, même si la portée géométrique des lames est de 108.

### Lisibilité et projection vers le rig

Le HUD affiche l'arme et sa portée avec les libellés **Combistick**, **Lames de poignet** et **Défense rapprochée**. La fiche de quartier présente les statistiques de base et les deux groupes de postures, y compris **Extraire**. Les avertissements de fabrication des sprites restent dans cette documentation.

Le roster actuel comporte **35 profils**. `tests/companion-close-combat-view-v27.test.mjs` exécute la projection réelle `companionPlayerState` sur **350 combinaisons** : 35 profils × 5 ordres × 2 orientations. Il vérifie le slot équipé, l'extension des lames, les coordonnées et PV propres au compagnon, ainsi que l'absence de mutation de l'état du joueur. Deux cartes de quartier sont également rendues en SSR et comparées à leurs données individuelles. Cela vérifie les données transmises au rig et le HTML ; cela ne qualifie pas les pixels des armes.

### Réparations nécessaires à la validation

La première exécution locale sur le commit `47319a07c6e1d5231c44396a64494c29b29799d4` échouait avant les tests : `companionMasteryRecordForV22` mélangeait une déclaration de fonction et une flèche. Le contrôle TypeScript révélait aussi deux expressions JSX incomplètes dans le garage et la piste de récupération. Ces trois erreurs de syntaxe sont corrigées.

Le typage utilise maintenant la définition reconnue du résident pour vérifier son recrutement et le prédicat numérique réel pour les révisions d'achat de châssis. Les contrôles de possession, de coût et de révision conservent leurs exigences. Les erreurs JSX d'apostrophes signalées par ESLint et la dépendance manquante de l'instantané de serment dans l'effet de chasse sont également corrigées.

Les scénarios de test hérités ont été réconciliés avec les contrats de production : journal vide pour zéro voyage, roster éventuellement absent avant affectation, apparence comparée à sa valeur initiale, consentement final choisi dans le chapitre réellement défini, récompense de maîtrise comparée à la récompense normale de mission. Une reprise refusée conserve l'état courant en pause et rejette l'archive, conformément au moteur existant.

Les helpers de test des châssis et de la récupération n'écrasent plus les faux propriétaire et numéro de révision transmis par les tests de fraude. Les scénarios positifs de soutien placent le joueur hors du couloir ; des cas négatifs dédiés vérifient son effet bloquant.

### CI et recette navigateur

Les workflows V26 et V27 isolent maintenant leur groupe de concurrence par workflow et PR/référence, et annulent les exécutions devenues obsolètes dans ce groupe. Les filtres de chemins couvrent les tests exécutés et les dépendances directes modifiées. Le contrôle TypeScript complet reste obligatoire et dispose d'une limite de heap de 4 Gio, valeur avec laquelle le contrôle global a effectivement terminé dans l'environnement de travail. La limite locale par défaut échouait par manque de mémoire ; un essai à 6 Gio a été arrêté avec le code 137.

Une recette ciblée est disponible :

```bash
CHROMIUM_EXECUTABLE_PATH=/chemin/vers/chromium \
  node scripts/qa-companion-melee-browser-v27.mjs
```

Elle monte le composant `HuntCanvas` et prévoit des clics réels sur les ordres, le contrôle du cooldown, la protection des corps, la cible alternative et l'activation au clavier en largeur 390 px. Les rencontres sont préparées par une fixture et les ressources visuelles utilisent leurs replis habituels ; il ne s'agit pas d'une campagne complète.

**Cette recette n'a exécuté aucun scénario dans l'environnement de travail du 8 décembre.** Le lanceur `/usr/bin/chromium` existe, mais son binaire cible est absent. Le téléchargement standard Playwright a été refusé avec HTTP 403. La compilation de la fixture ne remplace pas l'exécution navigateur ; aucune capture ni validation artistique n'en découle.

### Résultats effectivement obtenus le 8 décembre 2026

Environnement local : Node **24.22.3**, TypeScript **5.9.3**, dépendances du `package-lock.json` installées par `npm ci --ignore-scripts --no-audit --no-fund`. Les workflows utilisent toujours Node 22 ; leur résultat doit être vérifié séparément sur le commit publié.

| Contrôle | Résultat et portée |
| --- | --- |
| Neuf suites ciblées ci-dessous | **150 tests réussis, 0 échec, 0 ignoré**, 42,83 s. Ensemble de simulations natives, validations de reçus/sauvegardes, contrôles SSR et assertions de raccordement source. |
| Projection du rig et cartes de quartier | **3 tests**, dont 350 combinaisons de profil/ordre/orientation. Vérification des données et du HTML, pas des pixels. |
| `node node_modules/next/dist/bin/next typegen` | Réussi. |
| `node --max-old-space-size=4096 node_modules/typescript/bin/tsc --noEmit` | **Réussi sur le `tsconfig.json` complet**, après les corrections de syntaxe et de typage. Aucun mode strict désactivé ni dépendance remplacée. |
| ESLint `--max-warnings=0` | Réussi sur les neuf modules de production modifiés, les huit fichiers de tests modifiés/créés et les deux fichiers de recette navigateur. |
| YAML et `git diff --check` | Réussis. |
| Compilation esbuild de la recette navigateur | Réussie ; le lancement du navigateur est ensuite bloqué avant le premier scénario. |
| GitHub Actions et publication | À constater sur le SHA distant ; les résultats locaux ne sont pas un statut CI ni un déploiement. |

Commande de la dernière exécution groupée :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/companion-close-combat-v27.test.mjs \
  tests/companion-close-combat-view-v27.test.mjs \
  tests/companion-loyalty-mastery-bridge-v26.test.mjs \
  tests/companion-residence.test.mjs \
  tests/hunt-insertion.test.mjs \
  tests/mobility-wreck-salvage-v22.test.mjs \
  tests/mobility-multi-chassis-v21.test.mjs \
  tests/temporal-departure-warning-v1.test.mjs \
  tests/historical-legacy-connections-v19.test.mjs
```

Les mêmes neuf suites sont inscrites dans le workflow V27. La fidélité artistique, les animations modulaires nouvelles, une campagne complète dans le navigateur et la réconciliation des branches avant fusion restent des travaux distincts.

## V27.3 — Passage physique et motif d'attente

### Le défaut de déplacement

La protection de la frappe en V27.2 laissait subsister un problème de poursuite. Au sol, avec le compagnon à `x=500`, le joueur à `x=570` et la seule cible à `x=630`, le compagnon avançait dans le corps du joueur puis ne pouvait plus frapper. Une simulation de trois secondes reproduisait cette superposition. Un simple objectif horizontal placé de l'autre côté ne pouvait pas résoudre correctement cette géométrie 2D.

`companionMeleeRepositionV27.ts` cherche maintenant un passage local pour **Suivre**. Il examine au maximum deux départs et une arrivée : partir de la position actuelle, ou reculer brièvement avant de sauter au-dessus de l'obstruction. Le recul n'est proposé qu'après vérification du trajet complet, jusqu'à une position d'où l'arme réellement équipée peut atteindre la cible.

Les limites sont volontairement précises :

- compagnon actif et au sol global ; cible déjà admissible selon les règles normales d'engagement ;
- aucune cible immédiatement frappable avec un couloir libre ; une alternative sûre reste prioritaire ;
- recul borné à 96 unités, vitesse de saut et vitesse horizontale dans les limites déjà admises par les sauvegardes ;
- balayage des plateformes, des corps présents et des limites du monde ; vérification de la portée, du couloir et de la visibilité à l'arrivée ;
- refus du détour si un danger dommageable occupe son volume, même si ce danger est momentanément inactif ;
- aucune recherche de détour depuis une plateforme, aucun itinéraire général à travers le niveau.

Si aucun passage n'est sûr, le compagnon attend au bord du corps bloquant. Il ne reçoit pas de portée supplémentaire et ne dépense pas son coup. **Tenir, Couvrir, Regrouper et Extraction conservent leurs objectifs de formation** : ils ne déclenchent pas cette nouvelle poursuite.

### Même physique lors de la préparation et du mouvement

Le saut utilise le solveur natif `resolvePlatformMotion`. Sa gravité et ses balayages sont découpés en étapes d'au plus `1/60 s`, y compris quand une mise à jour reçoit `0,1 s`. Cela évite de valider une trajectoire fine puis d'exécuter un arc différent lors d'une image longue.

Le balayage contre les acteurs reste actif pendant le mouvement engagé, pour réagir à un joueur ou à un ennemi entrant dans la trajectoire après sa préparation. Cette collision concerne le passage de combat et le saut engagé ; elle ne transforme pas tous les déplacements ordinaires de formation en corps solides susceptibles de bloquer Regrouper ou Extraction.

Un contact sur le dessus d'un acteur ne compte pas comme un retour au terrain. Si l'ordre permet le mouvement, le compagnon cherche une sortie de ce support, à 160 unités au maximum, avec une colonne de descente libre et sans danger dommageable. Il conserve le balayage physique jusqu'au vrai sol ou à une plateforme du monde. Si aucune sortie sûre n'existe, il attend ; Tenir conserve l'arrêt demandé.

Les champs existants `jumpTargetX` et les vitesses portent le mouvement engagé. La V27.3 n'ajoute aucun champ de sauvegarde, aucune migration, aucun bonus d'expérience ou d'équipement. Après le déplacement, l'admissibilité de la cible est recalculée avant chaque frappe.

### Un diagnostic commun au moteur et au panneau

`evaluateCompanionMeleeV27` fournit maintenant la sélection admissible, l'éventuelle cible frappable et un motif. Le moteur l'utilise pour la poursuite et l'impact ; `snapshot()` l'utilise avec les mêmes ennemis, états d'IA et couverts encore présents. Le panneau ne maintient pas sa propre copie des règles de combat.

| Situation réelle | Retour affiché |
| --- | --- |
| Aucune cible admissible | Surveille les environs. |
| Délai entre deux frappes encore actif | Reprend sa garde, avec le temps restant. |
| Cible admissible trop éloignée | Cible hors de portée. |
| Joueur sur le couloir de frappe | Dégage sa trajectoire pour le laisser frapper. |
| Compagnon sur le couloir de frappe | Attend que son équipier dégage la trajectoire. |
| Frappe autorisée sur une cible | Prêt à frapper. |
| Compagnon indisponible | Le statut déjà affiché reste suffisant. |

La présence d'une cible alternative accessible prime sur le blocage de la cible la plus proche. Un ennemi en fuite, oublié ou caché n'est pas réintroduit pour alimenter le texte du HUD. Les lectures du snapshot ne font pas avancer les délais et n'écrivent pas le diagnostic dans l'archive.

### Preuves de cette tranche

Le nouveau scénario natif de `tests/hunt-insertion.test.mjs` échouait avant l'intégration sur la traversée du joueur. Avec le passage physique, il constate le recul, le saut et la première frappe réelle, en vérifiant à chaque étape l'absence de pénétration des corps et la borne de déplacement. Jusqu'au coup accepté : aucun dégât, aucun flash, aucun cooldown dépensé et aucun bruit d'impact. Le coup autorisé inflige les 9 dégâts de soutien ordinaires dans cette rencontre et émet le bruit du compagnon.

La suite de vue comporte désormais sept tests. Les quatre nouveaux exécutent le snapshot natif puis rendent le vrai retour React en SSR : joueur et équipier bloquants, alternative accessible, récupération, portée, perte de contact, destruction d'un couvert et absence de mutation de l'archive. Les 350 combinaisons de projection des équipements restent vérifiées.

La nouvelle suite `tests/companion-melee-reposition-v27.test.mjs` comporte neuf tests : passages gauche/droite avec pas fixes et variables jusqu'à `0,1 s`, partenaire présent, plafond bas, mur de recul, dangers, bord du monde, autres ordres, reprise en plein saut, interruption par un corps, arrêt Tenir et poursuite d'un recul hors de portée immédiate. Un scénario déplace réellement le joueur à 190 unités/s sous le saut, puis le laisse immobile : le compagnon doit quitter le support et retrouver le terrain sans traverser les corps. Les boucles d'attente de ces scénarios sont bornées.

La recette navigateur comporte des assertions supplémentaires pour ces diagnostics. Son état reste **non exécuté** dans cet environnement : aucune validation de clics, de focus, de rendu responsive ou de pixels n'est déduite des tests Node et SSR.

### Validation finale V27.3 du 8 décembre 2026

Les dix suites du workflow ont terminé ensemble : **164 tests réussis, 0 échec, 0 ignoré**, en **56,12 s** sous Node 24.22.3. Ce total reprend les 150 tests V27.2, quatre tests supplémentaires du panneau, le scénario natif de frappe après déplacement et neuf tests de repositionnement. La revue indépendante a aussi vérifié le retour au terrain après contact avec le joueur et reprise de l'insertion sur ce support, ainsi que le maintien de la formation Couvrir.

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/companion-close-combat-v27.test.mjs \
  tests/companion-close-combat-view-v27.test.mjs \
  tests/companion-melee-reposition-v27.test.mjs \
  tests/companion-loyalty-mastery-bridge-v26.test.mjs \
  tests/companion-residence.test.mjs \
  tests/hunt-insertion.test.mjs \
  tests/mobility-wreck-salvage-v22.test.mjs \
  tests/mobility-multi-chassis-v21.test.mjs \
  tests/temporal-departure-warning-v1.test.mjs \
  tests/historical-legacy-connections-v19.test.mjs
```

Le workflow inclut le nouveau module et la suite de déplacement ; ses filtres couvrent aussi le solveur natif et la recette navigateur. Le lint vérifie la recette et sa fixture, sans les faire passer pour une exécution navigateur. Le YAML a été analysé et les dix chemins de suites vérifiés.

La génération des types Next et le contrôle TypeScript complet ont également réussi sur cette version :

```bash
node node_modules/next/dist/bin/next typegen
node --max-old-space-size=4096 node_modules/typescript/bin/tsc --noEmit
```

Le `tsconfig.json` et ses exigences strictes sont conservés. Les résultats GitHub Actions sous Node 22 et l'état de la prévisualisation doivent être lus séparément sur le SHA publié ; ces contrôles locaux ne certifient pas un déploiement.

ESLint avec `--max-warnings=0` a réussi sur les dix modules de production du workflow, les quatre suites modifiées/créées de ce lot et les deux fichiers de recette navigateur. `node --check` de la recette et `git diff --check` ont également réussi. Aucune mesure de FPS ni validation artistique n'est revendiquée.
