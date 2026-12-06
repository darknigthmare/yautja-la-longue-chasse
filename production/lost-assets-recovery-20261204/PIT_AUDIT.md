# THE PIT — audit des promesses et productions encore ouvertes

## Périmètre et preuve

Audit en lecture au commit `c40bdb3f29091e286aed4bd9f493af529ef93307` de PR256. Les branches récentes ont été relues : PR257 est déjà à `c741751e83c3b1f02a070aea1dd7ec6308de453c` avec huit PNG LOT09 supplémentaires ; ils ne sont pas à régénérer. Les chemins des sources historiques du dépôt sont indiqués dans chaque section ; les comparaisons portent sur les commits explicitement cités.

Les annonces conversationnelles retrouvées ont été recoupées avec les sources versionnées. La ligne « 288 sprites » du 10 novembre ne peut pas être attribuée à un combattant sans son contexte complet. Les promesses PIT précises sont recoupées avec les audits conversationnels versionnés, les cellules V54, les manifests, les admissions et leurs consommateurs actuels. Aucun budget n’est traité comme la preuve qu’un fichier a été créé.

Le checkout est partiel : l’absence d’un PNG sur le disque local n’est pas une perte. Tous les contrôles de présence ci-dessous utilisent l’arbre Git complet. Aucune génération ni correction de pixel n’a été effectuée dans cet audit.

## Déjà livré : conserver, ne pas refaire

- Les 18 packs, leurs 36 secteurs, 18 parcours et 54 défis sont raccordés. Le contre Tracker optionnel est livré ; ses trois impacts réels puis victoire ne sont plus un manque de gameplay.
- Les pages d’animation référencées par les 18 packs sont toutes présentes dans Git. Une page historique Feral n’appartient plus au registre actif, mais elle est conservée : ce n’est pas un fichier perdu.
- Le registre actuel comporte 97 déclarations pour 19 identités et 177 URL de pages distinctes. Les 177 pages sont présentes dans Git. Ce contrôle n’affirme ni une couverture de tous les gestes ni une validation artistique.
- Les douze références `THE_PIT_REFERENCES_12_SPRITES_V1.zip` et les six du Lot 2 existent. Les manifests promettent explicitement des poses fixes, sans animation. Les douze sont dans la galerie de sources ; les six Lot 2 sont déjà associés à `user-lot2-13`…`user-lot2-18`. Une pose fixe ne prouve pas qu’un kit de mouvements existait puis a été perdu.
- Feral et Scar possèdent chacun les 26 études BODY V100, soit 52 actions et 104 orientations natives consultables. Toutes les pages déclarées par ces admissions sont présentes dans Git. Les deux supers sont ensuite raccordés par V106 ; mine/shuriken et deux conclusions Scar ont des raccords V107 ; les projections avant/arrière du duo ont des recettes V109/V112. Les listes de manques V32/V100/V106 doivent être corrigées par ces livraisons.
- Les 201 profils de finition V80 et 804 combinaisons sont des compositions de présentation. Le propre compteur V80 indique zéro nouvelle animation native dans ce lot. Ce zéro ne doit pas effacer les études V100 et les conclusions Scar V107 produites ensuite.
- PR251 conserve deux atlas Ahab et leurs preuves en statut HOLD, sans admission au rig. Ces images existent ; leur absence du registre n’autorise pas à les qualifier de perdues.

## Lots de réparation non bloqués, concrets et prioritaires

Les numéros de dessins sont des cibles minimales du plan, pas une garantie qu’une quantité identique de nouveaux PNG suffira à obtenir une transition cohérente. Toute pose supplémentaire doit garder la même identité, le même équipement et sa véritable latéralité. Les références indiquées sont natives et identiques à Git ; cet audit ne les a pas certifiées visuellement.

| ID de suivi | Travail restant | Preuve et état actuel | Référence et consommateur |
|---|---|---|---|
| `PIT-CELTIC-VICTORY-V94` | Compléter victoire gauche/droite | `docs/pit-celtic-lifecycle-v94.md` : 6 dessins droite, 5 gauche, cible 12 par sens. Les autres dessins archivés changent le plastron ou omettent les lames. Aucun fichier perdu. | Variante `celtic-avec-casque-0764ed4b53` ; `public/game/sprites/v44/user-hunters/0764ed4b539cc40c2c3dc91cfca405f0e01ac7a528a3d3412da18552dbbccb4e.png` ; `pitLifecycleCelticV94.json`, clips `pit.presentation.victory`, registre et `pitLifecyclePresentationV93.ts`. |
| `PIT-CELTIC-DEFEAT-V94` | Compléter défaite de manche non létale | 6 dessins droite, 3 gauche, cible 12 par sens ; le raccord debout/accroupi des tentatives rejetées est documenté. | Même costume et référence ; clips `pit.presentation.defeat`. |
| `PIT-CELTIC-TAUNT-V94` | Compléter provocation | 8 dessins droite, 9 gauche, cible 12 par sens. Idle, étourdissement et intro ont déjà atteint leurs comptes : ne pas les refaire à partir de l’ancien backlog. | Même costume et référence ; clips `pit.presentation.taunt`. |
| `PIT-WOLF-VICTORY-V94` | Produire une victoire isolable dans les deux orientations | `docs/pit-wolf-lifecycle-v94.md` : victoire générée mais non admise, silhouettes non isolables dans des fenêtres transparentes. Intro et défaite ont déjà 3 dessins par sens ; leur absence indiquée en V93 est historique. | `wolf-avec-casque-4261aca172` ; `public/game/sprites/v44/user-hunters/4261aca172f71b88b4c212b7988262f38df3816c3e721de4cd51e7e1e2f1d6ba.png` ; `pitLifecycleWolfV94.json`, `pitSpriteSheetRegistry.ts`, `pitLifecyclePresentationV93.ts`. |
| `PIT-TRACKER-GAUNTLET-BODY` | Dessiner préparation/contact/récupération du contre, dans les deux sens | Mécanique exacte du pack livrée ; aucun clip dédié `pit.stand.technique.tracker-gauntlet-counter.*` dans le registre courant. Les anciennes attaques, marches et poses Tracker sont conservées. C’est une production graphique, pas une nouvelle mécanique à inventer. | BODY historique `tracker`, pas une variante empruntée ; `public/game/sprites/v34/pit/tracker/tracker-idle-v34.png` ; `pitCompanion.ts`, `getPitCombatFighterDefinition`, `hunterSpriteMotion.ts`, `pitSpriteSheetRegistry.ts`. |
| `PIT-SCAR-CLEMENCE-DISARM` | Arme offensive autonome et pose réellement désarmée de la victime, puis raccord causal | `CIN_F003_CLEMENCE`, `07_PRESENTATIONS!J7` : BODY déjà produit. Le dispositif de balise livré est inerte ; `OFFENSIVE_WEAPON_DISARM_NOT_DELIVERED` reste explicite et la liste d’admission offensive reste vide. Ne pas redessiner toute la séquence existante. | `pitWorkbookConclusionAnchorsV107.json`, `pitWorkbookConclusionSourceV107.ts`, `pitWorkbookConclusionsV107.ts`. Le partenaire et son arme doivent être spécifiés avant génération. |
| `PIT-SCARFACE-CONTACT-ARSENAL` | Contrats des deux postures, transitions et dessins correspondants | Promesse de `docs/chatgpt-yautja-backlog-2026-09-04.md`, PIT-05 et ligne de comparaison Scarface. Le contre actuel et les vues idle/air masquées ne livrent pas les deux postures. Travail de conception/raccord et d’art, pas récupération d’un PNG attesté perdu. | `scarface-avec-casque-bca00052d4` dans `pitPresentationPlansV93.json`, `pitFirstEdition.ts`, `pitCombat.ts`. |

Le catalogue des priorités fournit les références d’œuvres et de fabricant ; elles attestent une identité ou un équipement, pas une chorégraphie canonique. Pour Wolf/Celtic, les dossiers V94 donnent les liens primaires et les invariants. Pour Tracker, le contre est une adaptation de jeu explicitement choisie, même si son apparence doit suivre exactement le modèle fourni.

## Productions bloquées par un refus explicite conservé

Ces cas ne sont pas des images perdues. Aucune tentative, reformulation ou autre route n’a été lancée pour les contourner.

- **Jungle Hunter masqué, sélection du 27 novembre** : `selection-01-right`, `selection-02-right`, `deselection-01-right`, `deselection-02-right`. Quatre prévues, une tentée, zéro produite. Le premier appel est refusé avec HTTP400 `moderation_blocked` en sortie ; les trois autres n’ont pas été tentées. Source : `art-source/the-pit/selection-20261127/jungle-hunter/manifest.json`. Référence exacte SHA256 `53f4eb349aa8bf5a4584ae8fd6e62685f89ab46a624f182854dde48acdefc3f8`.
- **Greyback démasqué, lot3 du 27 novembre** : `preview-guard-01-right`, `selection-acknowledge-02-right`, `preview-guard-01-left`, `deselection-rest-02-left`. Même résultat : quatre prévues, une tentée, zéro produite ; HTTP400 `moderation_blocked` en sortie. Les cinq candidats du lot précédent existent et restent distincts. Source : `art-source/the-pit/continuation-20261127-lot3/greyback-unmasked/manifest.json`. Référence SHA256 `7955bb66ac7c438237fe99e58f1be69c506cbaa475c60e220b9291358148ea04`.
- **Berserker masqué, dizzy V94** : `008-berserker-masked-dizzy-v94`, aucune image reçue. Le fichier `art-source/v94/pit/berserker/008-generation-error.txt` confirme HTTP400 `moderation_blocked`, sortie. Ce point reste bloqué. Les neuf autres PNG V94 existent ; quatre clips partiels droite sont admis, et les côtés gauche restent non admis pour équipement/latéralité insuffisamment fiables.

## File globale, cellules et campagnes

`presentation-workqueue.json` reproduit le calcul du consommateur V93 sur le registre actuel : 201 identités, 416 variantes explicites, 437 apparences, six catégories et deux orientations, soit 5 244 lignes. Le calcul classe 5 141 lignes sans clip de cette catégorie, 78 partielles, quatre en pose tenue et 21 en `pixel-review-required`.

Ce n’est **pas** un décompte de PNG perdus ni une commande de 5 141 images. Les 21 dernières lignes incluent des admissions V94 qui n’ont pas la métrologie du snapshot V93 ; leurs dossiers plus récents font foi. Certaines cérémonies Feral/Scar existent dans le consommateur V100 séparé. Les minimums de huit ou douze dessins sont des cibles de cycles. Le catalogue marque encore 173 identités nécessitant une référence primaire : ne pas leur inventer une anatomie à partir du nom.

`p0-promises-matrix.json` conserve 769 cellules détaillées des 18 dossiers P0 : actions, présentations, étapes et variantes, avec ID et feuille/cellule exacts. Les 52 admissions BODY Feral/Scar y sont signalées. L’extraction immuable vient de `docs/v56-excel-priorities.json`, classeur SHA256 `32f2ee8e4fd801e7ca677a54862f2bd0123a2e78d12c015f64b50ab28184c380`.

Les anciens budgets conversationnels PIT-07/08 (53 Hunters, 1 179 actions, 154 projections, 424 finitions, 3 074 plaquettes, 12 296 clips, 38 054 poses) sont explicitement qualifiés de budgets non produits. Le classeur V54 élargit encore le plan (205 dossiers, 12 399 définitions, budget 201 943 dessins) et précise que ce budget n’est pas un nombre de fichiers manquants.

Pour les campagnes Feral/Scar, les seize cellules source ne sont pas clôturées par les deux parcours d’exercice : `npc-bear`, `npc-trapper`, `npc-naru`, `npc-xeno-drone`, `npc-grid` n’ont pas de kit de duel source admis. Des portraits ou sprites d’écologie existants ne sont pas une telle admission. Les huit étapes par héros, états d’équipement et poses STORY/contrechamps doivent être rapprochés de `pitWorkbookCampaignV107/V108` avant production. Les chroniques V79/V80 existent séparément. Le guide original des 18 packs ne promet, lui, aucune nouvelle chronique Arcade/Circuit/Descente pour Tracker, Greyback, Theta ou Machiko ; les boss restent adversaires.

## VFX et SFX : qualification limitée mais explicite

Les manifests des 18 packs ne contiennent aucun WAV/OGG/MP3 et aucun kit autonome SFX/VFX. Le dépôt possède des sons communs V54 (`plasma`, `slash`, `cloak-on/off`, `victory`, etc.), ainsi que des géométries/entités de technique. Leur présence ne prouve pas une bande sonore dédiée aux 18 packs ; inversement, l’absence d’un fichier audio dans ces ZIP ne prouve pas qu’il a été promis ou perdu. Aucun ID de SFX dédié effectivement produit puis perdu n’a été établi dans les sources consultées. Les effets liés aux dispositifs et supers du duo sont raccordés par les modules V106/V107 ; leur reste éventuel doit être défini par action et non par un filtre de particules générique.


## Preuves incluses dans cette livraison

- [Couverture et compteurs](pit-runtime-coverage.json).
- [Présence des 177 pages dans l’arbre Git](pit-runtime-page-object-check.json).
- [Manifestes des 18 packs](pit-eighteen-pack-source-audit.json).

Les calculs détaillés des budgets restent des travaux de planification. Ils ne constituent pas une liste de fichiers perdus ni une attestation de fidélité artistique.
