# SYS-08 — Armes et équipements — cycle complet, stats et modules

**Avenant de la bible de campagne — 7 décembre 2026. Statut : CONCEPTION DÉTAILLÉE / non livré en jeu par cet avenant.**

**Approfondissement R6 — 8 décembre 2026 :** [Armes, modules, usure et récupération](SYS08-ARMES-MODULES-USURE-RECUPERATION-R6-20261208.md). Quatre parcours originaux et douze travaux développent exemplaire et modèle, prêt, corps et montage, point de consommation, panne, récupération et remise. Les [recettes SYS-08](SYS08-SCENARIOS-R6-20261208.json) et les [raccords communs](LOT-PARALLELE-SYS01-SYS04-SYS08-SYS19-R6-20261208.md) restent à exécuter. Cette extension documentaire conserve les livraisons natives et branches voisines à leurs révisions épinglées ; elle ne les déclare pas nouvellement implémentées.

> **Périmètre et priorité.** Toute arme possède une identité distincte, des pièces animées et une logique de gameplay traçable, du gauntlet au canon de plasma ; aucune arme ne se résume à une icône d'inventaire.

**Sources et points de raccord à vérifier lors de l'implémentation :** [bibleResourceV85.ts](../../../app/game/systems/bibleResourceV85.ts) · [BIBLE_DE_CAMPAGNE.md](../../../docs/campagne/BIBLE_DE_CAMPAGNE.md) · [BIBLE_THE_PIT.md](../../../docs/the-pit/BIBLE_THE_PIT.md) · [README.md](../../../docs/customization/phg-v179/README.md). Ce sont des points d'entrée, pas des preuves d'achèvement de toutes les exigences ci-dessous.

## Contrat de parcours et machine d'états

1. discovered : catalogage source/époque/variant, apparition et preuve de disponibilité
2. acquisition : achat, fabrique, chasse, prise, mission, clan, maître d'armes, héritage ou événement
3. inventory : transfert sûr entre personnage, coffre, hangar et cargaison avec masse/capacité
4. equip : vérifier corps, montage, emplacements, rang, compatibilité et pièces nécessaires
5. ready : déployer, verrouiller position, synchroniser gauntlet/biomask/servo, alimenter si nécessaire
6. use : attaque, charge, trajectoire, portée, dégâts localisés, hitboxes, rechargement, recul et récupération
7. failure : surchauffe, jam, casse, coupure énergétique, rupture de pièce, perte de projectiles ou cible invalide
8. maintain : entretien, nettoyage, affûtage, rechargement, calibration, réparation ou remplacement de composant
9. upgrade : modification réversible ou définitive avec coût, atelier, prérequis, effets et compatibilité
10. retire : vente, échange, don, démontage, récupération de pièces, dépôt comme trophée ou destruction

**Contrat :** la phase possède un identifiant, des préconditions, un propriétaire d'état, une action du joueur, des événements de sortie et un point de reprise. Les variantes sont représentées par des transitions, jamais par un débrief attribué sans action.

## Règles jouables, simulation et IA

- Gabarit item universel : id, sourceAsset, canonStatus, category, family, variant, era, rarity, acquisition, rank, mass, volume, durability, value, provenance.
- Statistiques d'arme obligatoires selon famille : dégâts et type, cadence, charge, portée, angle/arc, précision, stabilité, temps de déploiement, coût énergétique, surchauffe, poids, bruit/signature, pénétration, maintenance et risque d'enrayage.
- Le plasmacaster, son canon, le bras articulé, le verrouillage d'épaule et la liaison masque/gauntlet sont des composants possiblement distincts, chacun avec pivots, attributs et défaillances.
- Une arme segmentée (fouet, disque articulé, lance télescopique, chaîne/filet) expose un arbre de pièces avec transformations, colliders et contraintes ; pas une image unique étirée.
- Chaque wristblade définit nombre de lames, débattement, pointe, intervalle, longueur par extension, profils de parade et animations de rétraction.
- Une arme incompatible avec un gabarit ne se monte pas en changeant simplement sa taille : prévoir adaptateur/animation dédiée ou refus motivé.
- Conserver les dimensions/perspectives réelles des six archétypes originaux ; établir un overlay équipé puis découper les pièces pour garantir la position des mains, dos, épaules et gauntlet.
- Toutes les variantes tirées d'œuvres ont une provenance explicite : écran/jeu/comic/figurine ; aucune référence NECA n'impose seule un mouvement canon.
- Différencier skins/teintes (cosmétiques) et modifications fonctionnelles (stats) pour éviter de convertir un pigment en avantage injustifié.
- Chaque hitbox existe en espace du personnage et est recalculée par orientation/frame ; taunts/intro/outro/reload/air/crouch/grapple doivent respecter la même convention.
- Ne pas produire de sprite atlas minuscule prétendu UHD ; un PNG par frame/couche à résolution conforme et validation d'alpha/alignement.

## Résolutions, incidents et échecs

- **Issue :** Arme endommagée en mission : baisse documentée de performance, autre posture ou nécessité de changer d'arme.
- **Issue :** Module arraché : chute de pièce récupérable sur le terrain selon portée et physique, retrait de la fonction associée.
- **Issue :** Surcharge d'un caster : tir puissant et risque contrôlé, feedback VFX/SFX, avarie persistante.
- **Issue :** Arme capturée : transfert de propriétaire avec preuve de prise et contraintes d'accès, sans création d'exemplaire.
- **Issue :** Arme unique perdue : quête de récupération ou remplacement narrativement justifié, pas achat infini automatique.
- **Issue :** Modification échouée : matériaux/temps et risque affichés, pas corruption de l'équipement sauvegardé.

## Données et liens inter-systèmes

Prévoir des identifiants stables, des mutations transactionnelles et une migration des sauvegardes existantes ; ne pas inventer d'acquisition ou de droit sans source de preuve. Groupes de données **proposés** (noms non implémentés) :

- itemInstanceId, archetypeId, sourceWork, sourceVersion, era, rankReq, rarity, acquisitionEventId, ownerId.
- partsTree, parentPartId, pivots, socketIds, equippedLayerIds, spriteAssetProof, colliderSet, activeAnimation.
- ammoCurrent, energyReserve, heat, condition, jamState, upgradeIds, provenance, reservedByMission.

Chaque événement final émet un seul reçu avec un ID idempotent : rapport de mission, ressources gagnées/perdues, état des PNJ, progression chronologique, effets sur clans/factions, journal de chasse et déclenchement éventuel d'une mission suivante. Se reporter aux [règles transversales](REGLES_TRANSVERSALES.md).

## Contenus, animation, HUD, VFX et SFX

- Pour chaque arme : vue complète tenue et isolée, composants détachés, vues nécessaires, masques d'émission et séquences déploiement/repli/impact.
- Animations de main et d'appui, recul, orientation épaule, pose dos backpack, reflet de camouflage et désynchronisation d'une arme cassée.
- Codex technique et HUD lore-friendly : charge/heat, lame déployée, munitions, cote de qualité et provenance.

Les sprites doivent exister par orientation et pièce requises, avec pivots, profondeur, vraie taille et preuves de source. **Une planche de concept, un prompt ou un registre n'est pas une animation intégrée ni une validation 1:1.**

## Scénario de référence à réaliser

Le joueur trouve un lanceur ancien incomplet dans une épave. Il peut récupérer le canon et la rotule, obtenir un bras articulé à la forge, le calibrer à son gabarit, puis l'équiper ; un choc en mission peut déboîter le montage, désactivant le tir sans détruire le canon.

## Recettes de vérification / définition de fini

- [ ] **SYS-08-QA-01 :** Un gauntlet retiré ôte les armes/commandes effectivement montées sans retirer le bras anatomique.
- [ ] **SYS-08-QA-02 :** Un fouet articulé aligne 100 % de ses segments sur la même perspective et ne transperce pas la main en inversion.
- [ ] **SYS-08-QA-03 :** Le backpack et le plasmacaster restent alignés à la vue dos et au profil sur les six gabarits.
- [ ] **SYS-08-QA-04 :** Un objet consommé, vendu ou réparé n'est jamais dupliqué par un changement d'instance ou de sauvegarde.
- [ ] **SYS-08-QA-05 :** Les variations de teinte n'influent pas les statistiques à moins d'un module réel indiqué.
- [ ] **SYS-08-QA-06 :** jouer la boucle complète préparation → action → sortie → conséquence en navigateur, sur reprise et sur sauvegarde chargée.
- [ ] **SYS-08-QA-07 :** vérifier distinctement l'identité, les collisions, les animations, la provenance visuelle, le son optionnel et les performances d'une scène réelle.

## Découpage de réalisation

- **P0 — Contrat :** comparer au code, aux dossiers de production et aux décisions de bible ; confirmer états, propriétaires et interdictions de doublon.
- **P1 — Vertical slice :** réaliser un parcours joué de bout en bout avec succès, échec et extraction/retour, sauvegardes et journal d'événements.
- **P2 — Variantes :** ajouter IA, scénarios, conséquences persistantes, interactions avec les autres chantiers et difficulté.
- **P3 — Qualité :** assets, sprites modulaires, cinématiques, sound design, contrôles et QA artistique sur sources ; certifier chaque lot individuellement.

**Non acquis :** ni l'intégration runtime, ni l'ensemble des assets, ni la réussite des tests ne sont déclarés par cette fiche.
