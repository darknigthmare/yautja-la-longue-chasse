# Audit jeu, bible et Excel — reprise du 9 décembre 2026

Cette première passe est conservée avec ses références historiques. L’[actualisation des 26 PR sources](ADDENDUM_26_PR_20261209.md) décrit les nouveaux lots Badlands/Amengi, habitat Réserve, V277 et optiques V272–V273, sans réécrire les 68 lignes de campagne ni les dix priorités ci-dessous.

## État retenu et correction majeure

**Les 442 éditions de biomask ne manquent pas au dépôt.** L’ancien workflow V24 excluait leur répertoire du checkout sparse et son rapport assimilait absence locale et absence Git. L’arbre exact `b0c64bb598737da206af4458fe145f2de8c39362` contient chacun de leurs 442 chemins équipables. Après hydratation des seuls chemins du registre, le contrôle du 9 décembre vérifie **475 masques, 487 fichiers distincts, tous décodables avec alpha et pixels visibles**, soit **54 836 108 octets**. Aucun fichier manquant ou invalide n’est observé. [Manifeste complet et empreintes](BIOMASK_FILES_VERIFIED_20261209.json).

Cette preuve vérifie les octets et leur décodage. Elle ne certifie aucune silhouette, articulation ou fidélité 1:1. Les 46 faux manquants corrigés précédemment dans l’inventaire historique relèvent d’un autre rapprochement : ces deux nombres ne s’additionnent pas. Les études Abyss, Cyclone et Vapor restent à revoir face à leurs références. Les rapports du 8 décembre sont conservés comme preuves historiques, mais leur conclusion « 442 images absentes » est remplacée par le présent constat.

Le producteur V24 sépare désormais `missing` (absent du disque et de l’arbre Git nommé), `tracked-not-materialized` (présent dans Git sans octets locaux) et `missing-unverified` (preuve Git indisponible). Un fichier suivi mais corrompu reste invalide. Le workflow hydrate les chemins exacts issus du registre et exige ensuite leur décodage. **14 tests ciblés et le lint passent.** Les tests comprennent un vrai dépôt Git temporaire, une omission de fichier, son rétablissement, un chemin jamais produit, un PNG tronqué, une image entièrement transparente et un lien symbolique.

## Portée de cette reprise

La lecture initiale est figée sur `b0c64bb598737da206af4458fe145f2de8c39362` (#291). Les six têtes nouvelles par rapport à cette base sont #267, #270, #290, #292, #294 et #295. Les 25 têtes sont réunies **localement** dans `8ede58f567779ba1f728babbff3266a0b33d5d14` ; les preuves V24 et médicales incluent les modifications de travail qui suivent ce commit. Cette note ne déduit ni une fusion sur `main`, ni une qualification de production, de cette seule intégration locale. Les empreintes et têtes complètes figurent dans [les données de l’audit](AUDIT_REPRISE_DATA_20261209.json).

La revue ciblée de #294/#295 est séparée dans [la note de revue](REVIEW_PR294_PR295_20261209.md). Aucun blocage majeur n’a été identifié dans les portions lues, mais cette lecture ne remplace pas leurs scénarios navigateur après intégration. Les contrôles CI globaux et le déploiement restent en cours à cette étape.

## Ce que disent réellement les classeurs et la bible

Les deux classeurs historiques ont été ouverts comme de vrais fichiers XLSX et leurs SHA256 sont inchangés. `production/INVENTAIRE_BIBLE_20261203.xlsx` contient **68 missions : 67 « Raccordé » et une « Mission partielle »**, R2-M017, **Le Temple des Trois Ombres**. Les lignes transverses donnent **45 raccordées et 100 partielles**, sur 145. « Raccordé » décrit une liaison ou une tranche livrée ; ce statut ne prouve pas une mission intégralement animée, une recette sur téléphone physique ni une fidélité visuelle certifiée.

`production/YAUTJA_LOTS_P0_P3_LOT20_20261121.xlsx` conserve 21 exigences (2 P0, 5 P1, 10 P2, 4 P3) et sept livraisons. Sa qualification est technique et limitée au périmètre indiqué ; son nom de fichier ne change pas sa date métier du 3 décembre.

La bible R7 a été recomptée dans les CSV et JSON réels : **19 systèmes proposés sans implémentation**, **246 travaux `not-implemented`**, **290 scénarios uniques `not-executed` répartis dans 28 fichiers**. INT-01, INT-02 et INT-03 sont trois opérations de conception, pas trois missions historiques déjà jouables. Le classeur de reprise conserve les 68 lignes de campagne, ses quatre formules et ses 52 liens historiques ; les nouvelles sources sont ajoutées à la suite.

## Dix tranches à avancer

| Ordre | Chantier | Prochaine tranche concrète | Critère de sortie |
| --- | --- | --- | --- |
| 1 | **Inventaire et fidélité des assets** | Faire valider un premier lot de trois masques : édition précise, comparaison de silhouette, vues utiles et montage réel. Répercuter la même décision dans Dev, CSV et Excel. | Même identité et même état de production partout. Fichier décodé, intégration, mouvement et validation humaine 1:1 restent quatre preuves distinctes. |
| 2 | **Animation du chasseur modulaire** | Filmer marche, course, bond, réception et attaque à vitesse normale puis ralentie, avec un corps de référence et un siège réel. Corriger les contacts observés. | Cinq actions lisibles, pieds stables, mains sur les prises, mandibules propres à la variante, aucun changement de gabarit après rechargement. |
| 3 | **Blessures et atelier de reconstruction** | Fermer la recette complète avec un blessé sans fonds, puis une pose élective consentie au poste du clan. Vérifier la sortie des Réserves et le secours d’un compagnon. | Réparation essentielle gratuite et sans sanction ; intervention refusée à distance ; aucune écriture doublée. L’électif affecte la relation locale, sans Bad Blood automatique. Anatomie et prothèse restent lisibles. |
| 4 | **Grotte et continuité entre régions** | Construire INT-01 avec une seule proie, un objet transporté et un blessé, en réutilisant le retour régional désormais sûr face au refus de stockage. | Même proie et même objet après chaque seuil/reprise ; terrain conservé et sortie praticable. Aucun résultat fermé avant acquittement ni récompense doublée. La réception conserve les progrès acquis entre deux tentatives. |
| 5 | **Abordage et réception des survivants** | Jouer un abordage furtif puis une extraction sous sabotage jusqu’à la réception au clan, avec un captif identifié et un conteneur réellement embarqué. | Seuls individus et objets embarqués arrivent. Sauvegardes avant/après désamarrage ; pas de coque, prime ou trophée doublé ; réparation coupe le danger correspondant. |
| 6 | **Compagnons et départs chronologiques** | Jouer deux compagnons du soin à l’embarquement puis au combat et au saut d’époque. Réévaluer le préavis existant juste avant confirmation. | Un compagnon occupé ne part pas. Équipement unique, bonus borné et préavis actualisé ; aucun remplacement silencieux d’un individu par son héritier. |
| 7 | **IA et mémoire des alarmes** | Produire une rencontre à deux postes : détection locale, transmission, recherche, retour au calme et rechargement au milieu de l’alerte. | Un garde non informé ignore la position cachée. Couper un relais ne gomme pas le message déjà reçu. Recharger ne recrée pas l’escouade consommée. |
| 8 | **Armes, économie et ateliers** | Prendre une arme réellement possédée : montage, usage, perte, récupération physique, réparation et restitution. Interrompre la commande une fois. | Montage incompatible refusé avant départ. Matières/travail conservés. Une seule dépense et une seule remise. Réparer l’arme ne soigne pas son porteur. |
| 9 | **Temple, rites et justice** | Fermer une séquence complète du Temple, puis une audience avec absence de preuve, contrainte, acte établi et réparation. | Aucun rite accordé par seul seuil de points, aucune condamnation sans preuve, aucun dossier dupliqué. Statut Excel changé seulement après parcours réel. |
| 10 | **Carrière The PIT et retour au clan** | Jouer un rang existant avec les vrais clips et pièges : défaite non létale, victoire, reprise puis retour au clan ; étendre ensuite la qualification. | Gain reçu une fois, avatar conservé, défaite non létale et reprise sans duplication. Chaque rival garde sa continuité et ses hitboxes qualifiées. |

## État détaillé et limites

### AUD-01 — Inventaire et fidélité des assets

**Faux manquants corrigés ; revue artistique en cours.** Le registre comporte 475 masques dont 442 éditions de source. Les 487 chemins sont présents dans Git et, après hydratation ciblée, décodables avec alpha et pixels visibles. Les 442 « absents » du précédent rapport V24 venaient du checkout sparse.

V24 corrigé : 14 tests passent, 487 fichiers décodés et empreintés, zéro manquant ou invalide. Les 46 faux manquants de l’ancien inventaire sont une réconciliation distincte. Aucune silhouette n’est certifiée 1:1.

**Reste précis :** Reprendre Abyss, Cyclone et Vapor face aux références. Examiner les silhouettes, vues, pièces et raccords des éditions déjà présentes avant de produire un doublon.

**Fidélité et culture :** Conserver l’édition et la continuité. Séparer individu, morphologie, équipement, teinte et warpaint.

Sources conservées dans le classeur : R01, R02, R27, R33.

### AUD-02 — Animation du chasseur modulaire

**Code présent ; qualification intégrée en cours.** Les clips, visage, camouflage, bond et visions existent. V253 sépare identité modulaire/PHG, corrige trois sièges et préserve le sac Feral sans attribuer d’arme.

Les preuves V253 portent sur sa tête f42716b. Leur reprise n’établit pas les contacts main/poignée, appuis et mandibules sur chaque corps de l’intégration.

**Reste précis :** Qualifier un gabarit puis ses transferts aux autres morphologies, armes et sièges. Le skiff Badlands possède un pilote entier découpé, pas un rig natif de transport.

**Fidélité et culture :** Choisir la variante avant la gestuelle et les mandibules. Le mannequin de test reste une création du jeu.

Sources conservées dans le classeur : S05, S07, R03, R30, R32, R28.

### AUD-03 — Blessures et atelier de reconstruction

**Panneau qualifié ; trajet complet et art en cours.** Sept zones, séquelles persistantes, soins essentiels gratuits et pose située existent. #295 ajoute le secours physique d’un soutien dans les Réserves. Le panneau choisit désormais d’abord une blessure traitable.

31 tests Node et 13 contrôles Chromium passent sur le panneau réel, les résolveurs de proximité et le writer natif. Positions/blessures déclarées : ce n’est pas encore le trajet complet GameClient. Les prothèses restent reference-only.

**Reste précis :** Jouer blessure, stabilisation, marche jusqu’au poste, diagnostic, soin ou pose, rechargement et retour à la chasse. Produire ensuite un premier membre prothétique modulaire visible.

**Fidélité et culture :** Réparation sans sanction. La défiance de l’électif est une coutume locale du jeu. Aucun Bad Blood automatique ni perte de rang.

Sources conservées dans le classeur : R03, R04, R05, R06, R26, R29, R34.

### AUD-04 — Grotte et continuité entre régions

**Retour régional corrigé et qualifié ; INT-01 conçu.** Le rapport régional attend désormais l’acquittement réel. Le réessai conserve son identité et son horodatage, réconcilie une écriture incertaine et préserve la progression sociale confirmée entre deux tentatives. INT-01 reste conçu.

49 tests passent, dont 11 sur les callbacks réels GameClient et leur écrivain ; 10 contrôles Chromium portent sur le composant régional. Le résultat de chasse et l’acquittement du harnais sont déclarés : aucun parcours de chasse complet n’est revendiqué.

**Reste précis :** Produire la grotte à trois niveaux, ses seuils, sa proie identifiée, ses dépôts et sa voie de repli. Le rapport non confirmé reste en mémoire ; sa récupération après fermeture de l’onglet n’est pas introduite.

**Fidélité et culture :** Les lieux et créatures originaux sont identifiés. Les espèces empruntées gardent leurs références et leurs capacités.

Sources conservées dans le classeur : S10, S11, R22, R23, R24, R36. Voir la [recette régionale et ses limites](../gameplay/homeworld-region-return-v1.md).

### AUD-05 — Abordage et réception des survivants

**V17 présent ; parcours complet en cours.** V17 ajoute les avaries visibles par compartiment et le déplacement réel du captif vers un couvert accessible. Les dangers cessent au véritable organe de réparation.

La source c0194a9 fournit ses propres tests et captures. La lecture confirme le périmètre. La chaîne complète captif/fret/coque jusqu’au clan reste à rejouer sur l’intégration.

**Reste précis :** Éprouver ensemble survivant, passagers, fret, coque, sabotage, valves et réception partielle d’INT-02 après reprise.

**Fidélité et culture :** Conserver les identités des navires. Les intérieurs extrapolés restent des adaptations du projet.

Sources conservées dans le classeur : R08, R09, R22, R23, R24, R31.

### AUD-06 — Compagnons et départs chronologiques

**Modules présents ; parcours partagé en cours.** Préparation V29, soins, exercices, équipement unique et plafond commun existent. Le dialogue de préavis temporel est déjà raccordé ; il ne faut pas le recréer.

Les modules traitent préparation, embarquement et départ temporel séparément. La chaîne de deux compagnons avec disponibilité réévaluée reste à qualifier après fusion.

**Reste précis :** Suivre deux individus du soin au combat, changement de coque, exercice réservé et départ qui avance l’époque ; distinguer un héritier de la personne partie.

**Fidélité et culture :** Un héritier est une personne distincte. Une fiche historique ne donne pas automatiquement recrutement ou équipement.

Sources conservées dans le classeur : S14, S15, R10, R19, R22, R23.

### AUD-07 — IA et mémoire des alarmes

**Perception locale présente ; mémoire de site conçue.** Suspicion, occlusion, dernière position connue et réception locale des alertes existent. R7 décrit une mémoire de site et des messages persistants sans les implémenter.

19 systèmes proposés, 246 travaux non implémentés et 290 scénarios non exécutés ont été recomptés dans les fichiers réels ; ces totaux ne sont pas un taux d’achèvement.

**Reste précis :** Créer un site à deux postes, un relais destructible, une seule réserve de renforts et des messages datés réellement transmis.

**Fidélité et culture :** La perception dépend des sens et de l’information reçue. Le camouflage et le thermique ne traversent pas universellement les obstacles.

Sources conservées dans le classeur : S16, S17, S18, R22, R23.

### AUD-08 — Armes, économie et ateliers

**Services présents ; chaîne complète à produire.** Forge, achats, réparations, soutiens et équipements ont des propriétaires. Les identités et services existants ne prouvent pas toute la chaîne de livraison.

La lecture et les contrôles historiques restent locaux. Aucun nouveau parcours complet d’une arme perdue, récupérée, réparée puis remise n’est déclaré ici.

**Reste précis :** Suivre un seul exemplaire physique, ses matières, la disponibilité du spécialiste, l’interruption et la restitution.

**Fidélité et culture :** Honneur, rang, faveurs et matériaux restent distincts. Réparer une arme ne soigne pas son porteur ni ses consommables.

Sources conservées dans le classeur : S19, S20, R19, R22, R23.

### AUD-09 — Temple, rites et justice

**Temple partiel ; justice de base présente.** Le tribunal acquitte déjà sans élément à charge. Le classeur source contient toujours R2-M017 « Le Temple des Trois Ombres » en Mission partielle : acteurs, animations et qualification restent ouverts.

Relecture du vrai XLSX : 68 missions, 67 raccordées et une partielle. 100 des 145 lignes transverses sont encore partielles. Aucun parcours Temple neuf n’est exécuté dans cet audit.

**Reste précis :** Produire les acteurs/animations du Temple et jouer les prises qualifiantes du rite puis l’audience. Séparer carrière, rite accompli et reconnaissance narrative.

**Fidélité et culture :** Distinguer code du clan et faits de source. Exil, désaccord et Bad Blood ne sont pas synonymes.

Sources conservées dans le classeur : S01, S03, S21, S23, R11.

### AUD-10 — Carrière The PIT et retour au clan

**Carrière existante ; contenus à qualifier.** The PIT possède déjà six rangs et 18 épreuves, propriétaires contrôlés, ordre de progression et gains rejoués protégés. La nouvelle arène/cave d’aperçu ne vaut pas carrière intégrale.

Les fichiers de carrière et l’Excel ont été relus. Aucun nouveau combat ou examen artistique des 18 épreuves n’est exécuté par cet audit.

**Reste précis :** Qualifier d’abord une boucle entrée, vestiaire, épreuve, récompense et retour ; puis les 17 autres. Rivalité et relève d’INT-03 restent conçues.

**Fidélité et culture :** Le roster original et les DLC gardent leur continuité. Le titre sportif n’accorde pas automatiquement un rang rituel.

Sources conservées dans le classeur : S24, R12, R22, R23, R25.

## Suite des PR les moins avancées

La maturité se juge sur le parcours livré, pas sur le nombre de fichiers d’une PR. Les extensions R7 de #288 sont surtout documentaires : commencer par une boucle INT-01 avec conservation du résultat régional en cas de refus de stockage donne une amélioration jouable mesurable, sans annoncer la grotte entière comme terminée. Le défaut de fermeture anticipée et l’écrasement d’un progrès social intercalé sont corrigés : 49 tests de production/régression et 10 contrôles navigateur du composant passent. Ces preuves ne jouent pas une chasse complète et ne sauvegardent pas le rapport non confirmé après fermeture de l’onglet.

La partie prothèses possède déjà les règles et le poste : son prochain manque est le trajet réel, puis un membre modulaire visible. Le correctif de triage du panneau est concret et qualifié sur son périmètre (31 tests Node, 13 contrôles Chromium), mais les positions et blessures du harnais sont déclarées. Les transports V253 et la carrière PIT demandent à présent leurs contacts et parcours intégrés, pas un deuxième registre. Badlands #294 apporte un skiff et une chaîne de prédation dans son lecteur dédié ; ses huit créations sont `generated-review-pending`, sa consultation native ne vaut pas rig natif jouable.

## Doctrine de fidélité appliquée

Pour chaque création, nommer l’œuvre, l’édition et l’individu avant de fixer silhouette, capacités, mandibules ou voix. Le code de la campagne et une coutume locale restent nommés comme tels ; ni exil, ni blessure, ni prothèse ne transforment automatiquement un Yautja en Bad Blood. Un soin qui rétablit une fonction est séparé d’une augmentation volontaire. La réputation locale, le rang, l’honneur et les fonds restent des grandeurs distinctes.

Une ressource suivie, une image décodée, un élément visible, une interaction testée et un art validé 1:1 sont des preuves différentes. Aucun nouveau `validated` artistique ni pourcentage global d’achèvement n’est attribué par cet audit.
