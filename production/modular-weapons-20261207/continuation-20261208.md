# Continuation de l’arsenal — bilan du 8 décembre 2026

## Résultat vérifié

Le lot modulaire atteint **61 kits de vues pour 60 modèles équipables, avec 224 pièces natives**. Cette continuation ajoute **sept vues historiques de six modèles, découpées en 25 pièces**, et **un nouveau gantelet Feral en trois pièces**. Les sept vues historiques réutilisent leurs identités, images et métadonnées existantes ; elles ne créent pas sept nouvelles armes. Le gantelet Feral est le seul nouveau modèle ajouté au catalogue central dans cette passe.

Le paquet autonome contient **68 maîtres et compagnons, plus 224 pièces, soit 292 PNG natifs contrôlés**. Un compagnon supplémentaire, le projectile du canon Lasershot, est maintenant inclus parce qu’il est référencé par le modèle, même s’il n’appartient pas aux masters compilés de ce lot. La Capture Jaw du Blade Fighter est livrée dans un dossier véhicule séparé : **un maître et quatre pièces**, sans équipement en main ni attaque raccordée au jeu.

| Périmètre | État actuel | Preuve |
| --- | --- | --- |
| Catalogue central | 220 entrées : 218 modèles d’armes et 2 équipements ; 241 PNG natifs | [Contrôle du catalogue](qa/continuation-20261208/native-catalogue-check.log), [profils de jeu](gameplay/profiles.json) |
| Lot modulaire | 60 modèles, 61 kits, 224 pièces | [Vérification de production](verification.json) |
| Paquet autonome | 68 maîtres/compagnons et 224 pièces ; 292 PNG vérifiés | [Recette portable](qa/continuation-20261208/portable/verification.json) |
| Capture Jaw, hors totaux équipables | 1 maître, 4 pièces ; 5 PNG natifs | [Manifeste véhicule](continuation-20261208/capture-jaw/manifest.json), [concordance des fichiers exportés](qa/continuation-20261208/portable/capture-jaw-source-hashes.json) |

La base de comparaison est le commit `bf2f02d3065eff26a3b18f3d08935a9fa339530e`, branche `feat/yautja-arsenal-continuation-20261207`. Ce bilan décrit les fichiers et reçus de travail. L’archive finale, le commit de publication et les contrôles CI distants restent à réaliser. Le relevé machine est [summary.json](qa/continuation-20261208/summary.json).

## Vues et pièces ajoutées

| Vue / kit | Modèle conservé ou ajouté | Pièces | Portée réelle |
| --- | --- | ---: | --- |
| `feral-combistick-collapsed` | `feral-combistick` | 3 | État compact historique ; la demi-lame séparée reste un compagnon, sans fabrication d’une lance complète déployée. |
| `golden-angel-sword-r2` | `golden-angel-sword` | 3 | Poignée, garde, lame fixe ; le fourreau existant reste lié au modèle. |
| `feral-spear-gun-neca-r2` | `feral-spear-gun-neca` | 5 | Bloc, branches fermées, groupe de trois canaux et manche ; aucun tir triple déduit du nombre de canaux. |
| `jungle-plasmacaster-barrel` | `jungle-plasmacaster` | 2 | Carénage et canon ; support et effet de tir restent des compagnons distincts. |
| `city-combistick-extended` | `city-combistick` | 5 | Vue étendue historique. |
| `city-combistick-collapsed` | `city-combistick` | 5 | Vue compacte historique du même modèle ; dix pièces réparties entre ses deux kits. |
| `city-smart-disc-front` | `city-smart-disc` | 2 | Plaque complète et relief central, avec conservation des ouvertures visibles. |
| `feral-gauntlet-neca` | Nouveau modèle `feral-gauntlet-neca` | 3 | Doublure, renfort et plaque extérieure dans la projection observée ; fonction de détonateur et côté anatomique non établis. |

Les **28 nouvelles pièces sont fixes**. Leurs pivots servent au placement et à l’inspection ; ils ne prouvent pas une charnière ou une transformation cachée. Les découpes conservent la projection et l’échelle de leur master, y compris les franges d’alpha très faible. Les sept sources historiques restent identiques octet pour octet. La [revue des découpes](continuation-20261208/legacy-kit-review.md), le [contrôle indépendant des sept vues](qa/legacy-kit-review-20261208/native-geometry-review.json) et le [contrôle du gantelet Feral](qa/legacy-kit-review-20261208/feral-gauntlet-native-geometry.json) précisent les contours, les références et les limites.

Le compilateur distingue désormais `modelId`, identité sauvegardée de l’arme, et `visualId`, identité du kit de vue. Il reprend les objets du catalogue historique sans les réécrire, copie les compagnons nécessaires et refuse les collisions divergentes. Le contrôle de rétention confirme **219 anciennes entrées, 240 anciens assets et 53 anciens kits conservés exactement**, ainsi que **436 fichiers natifs historiques** vérifiés : 240 masters et 196 pièces. Voir le [reçu de rétention](qa/continuation-20261208/retention.json).

## Gameplay effectivement raccordé

### Gantelet Feral : repérage de proximité

Le nouveau gantelet utilise le mécanisme de repérage de la famille `wrist-gauntlet`. Au niveau zéro, il marque au maximum **deux cibles**, dans un cône de **120°** et à **248 pixels** de portée, pour **11,9 énergie** et **2,16 secondes** de récupération. Les cibles sont filtrées par activité, vie, portée, direction et visibilité avant le tri par distance. Une cible plus proche derrière un mur ou un couvert protecteur ne consomme pas une place.

L’action ne cause aucun dégât, projectile, saignement, immobilisation, traction ou poussée. Elle ne déploie ni bouclier ni détonation. Ces valeurs et cette action sont des choix de La Longue Chasse ; elles ne certifient pas la fonction canonique de l’accessoire.

Le repérage partage désormais le verrou d’avant-bras de l’action sonique. Escalade, soin, opération rituelle, extraction, mêlée, défense et autres occupations incompatibles bloquent réellement l’activation ; énergie, brouillage, cooldown et fin de chasse conservent leurs contrôles. Les tests exercent le refus puis la reprise pour les gantelets **Feral, Jungle et City**, sans consommation de ressource pendant le refus. La [preuve Feral](qa/continuation-20261208/feral-gauntlet-verification.json) et le [rapport gameplay](continuation-20261208-gameplay.md) détaillent le comportement.

### Projections et réception sur le décor

Les réactions de coup utilisent maintenant le solveur de plateformes pour leur mouvement vertical et horizontal combiné. Une proie heurte réellement un plafond, traverse une plateforme à sens unique pendant la montée puis peut y atterrir, et tombe vers un support réel si elle est projetée hors de sa plateforme. Les espèces volantes conservent leur altitude de reprise. Le traitement s’applique aussi aux réactions autorisées des boss, avec maintien des règles qui leur interdisent la projection de proie.

La correction conserve dégâts, coûts et durées des techniques. Les preuves couvrent notamment le coin mur/plafond, le changement de support, le vol et le checkpoint avec pause/reprise. Elles sont consignées dans les reçus [avant correction](qa/continuation-20261208/reaction-physics-before.json) et [après correction](qa/continuation-20261208/reaction-physics-after.json).

### Six profils historiques explicités

Les deux Combisticks, l’épée Golden Angel, le lance-lances Feral, le canon Jungle et le disque City reçoivent des notes propres à leurs actions réelles et aux limites des images. Tous leurs champs mécaniques et leurs attaques résolues restent identiques avant/après, hors texte de la note. Le lance-lances Feral conserve son réglage existant de trois tirs abstraits avant 1,25 seconde de réarmement ; chaque tir consomme une munition et produit un seul projectile. Le disque City garde son plafond de quatre contacts sur l’ensemble de l’aller et du retour. Les [profils exportés](gameplay/profiles.json) et le [registre gameplay](gameplay/model-register.md) documentent l’équilibrage.

## Inspection, états et animations

L’inspecteur calcule son cadre à partir des pièces transformées et des pivots. Les fouets et chaînes conservent un cadre stable pendant leur boucle ; les pièces écartées restent visibles. Le changement de kit réinitialise les commandes, la sélection et la lecture. Le mouvement réduit arrête la boucle automatique tout en conservant la manipulation manuelle. Le [rapport de cadrage](continuation-20261208-inspector.md) conserve les défauts reproduits sur la base de 53 kits et leurs corrections.

Le [manifeste actuel](../../app/game/data/modularWeaponKits.json) contient **33 kits avec transformations animées déclarées et 28 kits entièrement fixes**. Il comporte 140 joints fixes, 41 charnières, 32 glissières et 11 joints de chaîne. Les nouveaux kits fixes affichent leur limite et n’exposent pas de commande de déploiement fictive. Ce comptage décrit les transformations du manifeste, sans prouver une cinématique canonique ni un essai exhaustif de toutes les poses.

Les deux vues City restent consultables séparément. **Choisir la vue compacte dans l’inspecteur ne change pas la vue par défaut du personnage** : l’équipement sauvegarde `city-combistick`, et le rig conserve sa vue active/par défaut étendue. Les deux images ne constituent pas une interpolation télescopique certifiée. La [revue visuelle des 61 kits](qa/continuation-20261208/browser/visual-review.json) l’indique explicitement.

## Vérifications et portée des résultats

### 215 tests validés en deux exécutions

La première exécution consolidée comporte **215 tests : 213 réussites et deux échecs**. Les deux échecs se trouvaient dans les anciennes attentes de rendu qui demandaient une image unique, alors que le Feral et les deux états City sont désormais composés de leurs pièces natives. Après adaptation de ces assertions, **les onze tests du fichier de rendu ont tous réussi**.

Le résultat final rassemble donc **204 tests des fichiers inchangés et les onze tests du fichier de rendu corrigé, soit 215 tests distincts validés**, sans échec restant. Il ne s’agit pas d’une unique exécution entièrement verte. Les recettes ciblées antérieures recouvrent ce périmètre et ne sont pas ajoutées à ce total. Le [reçu consolidé](qa/continuation-20261208/tests.json) donne les fichiers, empreintes et journaux des deux exécutions.

| Contrôle | Résultat observé | Preuve |
| --- | --- | --- |
| Graphe TypeScript de la chasse | TypeScript 5.9.3 ; 1 266 fichiers ; zéro diagnostic | [Typecheck chasse](qa/continuation-20261208/typecheck-hunt.json) |
| Graphe TypeScript des trois racines UI | Mode strict ; 788 fichiers ; zéro diagnostic ; sources inchangées pendant le contrôle | [Typecheck interface](qa/continuation-20261208/typecheck-ui.json) |
| Catalogue natif | 241 PNG contrôlés | [Catalogue](qa/continuation-20261208/native-catalogue-check.log) |
| Aperçus du catalogue | 241 aperçus ; aucun PNG natif modifié | [Aperçus](qa/continuation-20261208/previews-check.log) |
| Composants de production dans la fixture | 61 kits ; pièces, pivots, téléchargements, profils et sélection durable ; aucune erreur ou requête manquante | [Navigateur](qa/continuation-20261208/browser/verification.json) |
| Revue des captures de la fixture | 11 captures relues, dont huit vues ajoutées, chaînes et mobile à 390 px | [Revue visuelle](qa/continuation-20261208/browser/visual-review.json) |
| Inspecteur autonome du paquet | 61 kits, 60 modèles ; 292 empreintes natives concordantes ; aucun débordement mobile ni erreur constatée | [Portable](qa/continuation-20261208/portable/verification.json) |
| Capture Jaw autonome | 5 PNG contrôlés ; bureau et mobile 390 px ; quatre captures relues ; aucun gameplay véhicule exécuté | [Navigateur véhicule](qa/continuation-20261208/portable/capture-jaw-browser.json) |

Les deux graphes TypeScript se recouvrent ; leurs nombres de fichiers ne sont pas additionnés. Ils ne constituent pas une compilation de production de tout le dépôt. La recette navigateur utilise les composants réels dans une fixture déverrouillée et isolée, pas une campagne intégrale. Une première attente de restauration d’assets dans le checkout partiel est conservée dans le reçu navigateur initial ; la reprise a ajusté le délai de cette seule restauration QA, sans modifier le runtime. Les limites exactes figurent dans les reçus.

## Capture Jaw : art utilisable, intégration véhicule encore à faire

Le module possède son [inspecteur autonome](continuation-20261208/capture-jaw/index.html), son maître de 724 × 2 172 pixels et quatre surfaces séparées : racine, tige arrière et deux mâchoires. L’inspecteur montre l’assemblage, l’écartement et les pivots de placement. Il n’invente pas d’ouverture mécanique entre ces surfaces.

La recomposition conserve exactement l’alpha et les canaux RGB de chaque pixel visible : erreur maximale zéro. Le contrôle complet relève néanmoins **950 pixels à RGB différent sous alpha nul** ; il ne revendique donc pas l’identité de tous les octets RGBA décodés de la recomposition. Le PNG maître reste inchangé. Le [reçu RGBA](continuation-20261208/capture-jaw/qa/rgba-verification.json) distingue ces résultats.

Le [gameplay proposé](continuation-20261208/capture-jaw/GAMEPLAY.md) couvre accès au véhicule, commandes, annonce de charge, sélection et collision, capture unique, maintien, libération, rejet, ressources, boss, contre-jeu, sauvegarde et accessibilité. Ses **24 critères d’acceptation sont spécifiés et aucun n’a été exécuté en jeu**. Le manifeste conserve `runtimeEnabled: false` ; la proposition indique `playtested: false`. Châssis visible, socket, collision, états de capture et montage animé restent à intégrer ; le [relevé d’intégration](continuation-20261208/capture-jaw/integration-audit.json) décrit ces dépendances.

## Limites artistiques et travail restant

Le contrat **1 pixel source pour 1 pixel de pièce** est vérifié. Chaque kit garde la perspective de son propre master, sans redimensionnement indépendant des découpes. Les 61 recompositions enregistrent zéro erreur alpha et zéro erreur RGB visible. Cela ne certifie ni dimensions physiques, ni échelle commune entre armes, ni vue orthographique exacte, ni fidélité canonique 1:1, ni faces cachées. Les placements sur le personnage restent des réglages de travail. Les images générées conservent leur statut de validation artistique en attente.

La [réconciliation de recherche](research/continuation-coverage.md) couvre **104 occurrences de deux registres ciblés, soit 103 candidats distincts**, avec les états suivants :

| État du candidat | Nombre |
| --- | ---: |
| Kit modulaire disponible | 40 |
| Références insuffisantes | 49 |
| Modèle existant à comparer | 9 |
| Couverture partielle | 1 |
| Génération bloquée | 4 |

Ces catégories décrivent les candidats de ces registres. Elles ne recensent pas toutes les armes des films, jeux, séries, comics ou éditions sous licence. Les modèles supplémentaires, les correspondances entre éditions et les états particuliers sont détaillés séparément dans le [JSON de couverture](research/continuation-coverage.json). Les références de cette passe et les prochaines limites à résoudre figurent dans le [rapport de recherche du 8 décembre](research/continuation-20261208.md).

**Deux générations de ce tour ont été refusées, sans nouvelle tentative :** le fusil Machiko et l’état compact du Combistick Wolf. Aucun PNG ni kit de remplacement n’est ajouté pour ces refus. Le kit Wolf déployé existant est conservé. Les refus antérieurs du fusil d’aile B, du lance-projectile Blade Fighter, de la mine Wolf et du fouet Oni restent exclus. Les refus portent parfois sur un sous-modèle ou un état ; ils ne s’additionnent pas directement à la colonne « candidats bloqués ». Les preuves sont dans les manifestes de génération [première série](continuation-20261208/generations.json) et [complément](continuation-20261208/generations-more.json), ainsi que dans le registre de couverture.

La validation technique décrite ici est terminée pour les périmètres reçus. Restent ouverts : certification artistique et surfaces non documentées, intégration jouable de la Capture Jaw, poursuite des candidats suffisamment référencés, puis archive finale, commit de publication et CI distante. Aucun résultat de campagne intégrale ni validation de publication n’est revendiqué.
