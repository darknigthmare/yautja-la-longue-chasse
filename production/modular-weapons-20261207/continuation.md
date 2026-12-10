# Reprise de l’arsenal Yautja — 7 décembre 2026

## Résultat de la reprise

Le chantier interrompu a été récupéré dans une branche isolée, `feat/yautja-arsenal-continuation-20261207`, à partir du dernier état de la PR #265 (`4b14dcd`). Le checkout interrompu et les autres travaux de personnages n’ont pas été réécrits.

Le lot contient désormais **47 kits modulaires, 49 vues complètes et 172 pièces PNG natives**. La reprise ajoute **15 kits et 60 pièces** aux 32 kits / 112 pièces récupérés : six nouvelles armes générées, six masters AVP auparavant non raccordés, et trois bras AVP extraits de leurs canons parents. Le shuriken a nécessité une seconde génération corrigée ; cette révision ne compte pas comme une arme supplémentaire.

Le catalogue du projet contient **210 entrées**, dont **208 modèles d’armes** et deux autres équipements, associés à **231 PNG**. Ces nombres décrivent le projet, qui comprend aussi les variantes utilisateur. Ils ne constituent pas un décompte exhaustif des armes canoniques de la franchise.

## Les quinze kits ajoutés dans cette reprise

| Modèle | Pièces | Master natif | Comportement et portée |
| --- | ---: | --- | --- |
| Scar — canon AVP | 3 | 1536 × 1024 | Tir, charge, verrouillage et chaleur par modèle ; réglage équilibré. |
| Celtic — canon AVP | 3 | 1536 × 1024 | Impact supérieur, récupération et chauffe accrues. |
| Chopper — canon AVP | 3 | 1536 × 1024 | Cadence plus rapide, impact inférieur. |
| Scar — lames AVP | 3 | 2172 × 724 | Déploiement avant contact, mêlée à longue allonge. |
| Celtic — lames AVP | 3 | 1774 × 887 | Contact lourd et déploiement plus lent. |
| Chopper — gantelet droit AVP | 4 | 1774 × 887 | Lames dorsales et lame latérale, balayage limité à deux cibles. |
| Scar — bras articulé AVP | 2 | 1536 × 1024 | Support indépendant, stabilisation sans projectile. |
| Celtic — bras articulé AVP | 2 | 1536 × 1024 | Support indépendant, stabilisation sans projectile. |
| Chopper — bras articulé AVP | 2 | 1536 × 1024 | Support indépendant, stabilisation sans projectile. |
| Viper — gantelet droit NECA | 3 | 1536 × 1024 | Deux lames coulissantes et boîtier, montage droit. |
| Viper — gantelet gauche NECA | 3 | 2172 × 724 | Master propre et montage gauche ; deux lames coulissantes. |
| Ahab — gantelet à trois lames NECA | 4 | 1536 × 1024 | Trois lames indépendantes ; un contact de swing par cible. |
| Falconer — drone Hot Toys | 3 | 1536 × 1024 | Reconnaissance, six cibles visibles par impulsion, retour automatique, zéro dégât. |
| Wolf — combistick AVPR | 9 | 2172 × 724 | Sections télescopiques, mêlée, lancer et récupération de la charge réelle. |
| Wolf — shuriken AVPR, V2 | 13 | 1254 × 1254 | Moyeu, six bras ajourés et six lames ; lancer balistique et récupération. |

Les coefficients numériques relèvent de l’équilibrage de **La Longue Chasse**. Le registre complet, calculé depuis les fonctions employées dans la chasse, est dans `gameplay/model-register.md` et `gameplay/profiles.json`. Dans le paquet portable, consulter `GAMEPLAY.md`, `GAMEPLAY-MECANIQUES.md` et `gameplay.json`.

## Ce que signifie l’échelle commune des pièces

Chaque pièce est prélevée dans son master natif sans redimensionnement, redessin ni changement de projection. Son rectangle source et son pivot utilisent les coordonnées du même canevas. Une unité source correspond à un pixel. Toutes les pièces d’un kit partagent le même facteur d’échelle lors du montage sur le personnage.

La recomposition conserve exactement le canal alpha et les couleurs de tous les pixels non transparents. Les couleurs RGB cachées sous un alpha nul ne constituent pas une surface visible à reconstruire. L’extraction conserve également les franges de très faible alpha ; elle ne les efface pas pour améliorer artificiellement un contrôle.

Les bornes de placement du catalogue suivent sa convention historique **alpha ≥ 128**. La découpe continue à conserver **tout alpha > 0**. Cette distinction corrige l’incohérence de bornes découverte sur le bras Jungle, sans modifier les images. Les rapports d’échelle des bras indépendants Wolf, Scar, Celtic et Chopper ont été recalculés pour conserver exactement l’échelle de leur canon parent.

Pour importer les pièces, placer chaque PNG à son `sourceRect.x/y`, puis appliquer son pivot et sa relation `parentId`. Le pivot local vaut `pivot − sourceRect.xy`. Les articulations proposées sont décrites par `joint`. À la pose native déployée, elles restituent l’assemblage source. Les vignettes d’aperçu sont réduites et ne servent pas à comparer les dimensions physiques de deux armes.

## Revue visuelle et corrections

La comparaison avec les photos a conduit à corriger les frontières de découpe des deux Viper. Un petit triangle de la lame inférieure gauche suivait auparavant la lame supérieure ; il est maintenant attribué à sa propre lame, avec conservation des pixels du master.

La première génération du shuriken Wolf remplaçait les ajours des six bras par des panneaux métalliques pleins. La **V2 restitue douze ouvertures**, en plus des deux de la poignée. Les six rivets ayant bougé pendant cette révision, les pivots et les treize découpes ont été refaits sur la V2. La V1 et sa spec restent archivées dans `qa/continuation/rejected/`, avec les empreintes des deux versions.

Les six lames V2 ont été inspectées séparément : chaque pièce mobile conserve son propre rivet, sans fragment identifiable d’un bras voisin. Le contrôle porte sur les contours disponibles, les pivots et la pose native. La plage actuelle de −12° à 0° est une démonstration limitée de rotation ; **elle ne constitue pas un repli complet validé**. Les sections cachées du combistick et sa course totalement rétractée restent également à documenter.

Le drone Falconer livré suit la pièce **Hot Toys MMS137**. Il ne valide pas la géométrie différente de **NECA Series 7**. Ses deux ailes sont des pièces fixes séparées pour le montage ; aucun mécanisme de pliage absent des références n’est affirmé.

Les masters gardent le statut `generated-unvalidated` et une fidélité canonique non certifiée. La précision des découpes au pixel du master ne prouve ni les dimensions physiques de l’accessoire original, ni une orthographie exacte à partir de photos obliques. La revue détaillée se trouve dans `qa/continuation/art-review.md`, ou `REVUE_VISUELLE.md` dans le paquet.

## Gameplay réellement raccordé

Les identités de modèle interviennent dans les résolveurs de combat, les coûts, la chaleur et les sauvegardes. Une apparence ne débloque ni famille, ni amélioration, ni munition. Les bras articulés restent des armes de support indépendantes. Les lames rétractées doivent terminer leur déploiement avant les frames de contact. Un changement de modèle ne remet pas gratuitement la chaleur ou le stock à zéro.

Les deux Viper déclarent leur côté anatomique. Le gauche suit l’avant-bras avant du rig, le droit conserve le montage historique arrière. Le retournement du chasseur conserve cette identité. Les deux peintres Canvas et l’aperçu DOM utilisent le même montage ; un boîtier complet remplace seulement le gantelet générique du même côté. Les valeurs et actions affichées par l’inspecteur proviennent des mêmes fonctions que le combat. Les supports affichent zéro dégât ; le gantelet sonique Jotun conserve ses dégâts effectifs.

Le katana Samurai PHG possède désormais un saignement réel : **3 dégâts par impulsion d’une seconde, pendant 4 secondes, jusqu’à trois entailles**. Un contact valide renouvelle la durée sans retarder la prochaine impulsion. Un coup manqué, une projection ou une cible invulnérable n’ajoutent rien. La blessure appartient à la cible, persiste après changement d’arme et ne crédite une mort qu’une fois. Sur l’Hydre, elle reste attachée à la tête effectivement touchée. Pause, états terminaux, copies de checkpoint et anciens formats sont traités.

Les mécanismes du lot récupéré restent détaillés individuellement dans le registre : garde frontale Feral, cône sonique Jotun, fouets et traction, chargeurs, chauffe, stabilisateurs, drones, guidage du Smart Disc et récupération physique. Le shuriken Wolf conserve son lancer balistique et n’emprunte pas le guidage du Smart Disc. Les lames d’Ahab ne multiplient pas les événements de dégâts par trois.

## Mine laser Wolf : moteur préparé, visuel absent

L’outil d’images a refusé automatiquement la génération de la mine Wolf. Aucun master ni kit de mine n’est compté. Le reçu est conservé dans `continuation-generated.json`.

Le gameplay préparé comprend un stock borné à cinq mines, le lancer physique, l’ancrage à la première surface, un armement de 0,6 seconde, trois ports par mine, les liaisons dégagées entre deux à cinq mines, le coût d’énergie continu, le brouillage, les collisions balayées, le délai partagé par cible, la récupération de proximité et les checkpoints. Ces valeurs sont des choix de jeu, sans schéma de fabrication réel.

La définition reste séparée dans `PREPARED_WEAPONS`, absente des armes jouables, des déblocages et du catalogue visuel. Sans les trois points d’émission du kit natif, le lancement refuse avant toute dépense, le rendu reste vide et aucun réseau invisible ne cause de dégâts. Les essais du moteur utilisent des ports géométriques explicitement techniques. Le lancement positif avec le vrai sprite et sa revue visuelle restent à effectuer.

## Vérification et portée des preuves

Les reçus consolidés sont dans `qa/continuation/verification.json`, également fourni comme `VERIFICATION.json` dans le paquet. **154 tests passent**, sans échec, et les graphes TypeScript de la chasse (841 fichiers) et de l’interface (787 fichiers) ne produisent aucun diagnostic. Les journaux de tests, la comparaison du catalogue de départ et les contrôles natifs y sont référencés. Le parcours navigateur est enregistré séparément dans `qa/browser/verification.json` avec les captures inspectées.

Le parcours utilise les composants de production, le vrai réducteur d’équipement et le vrai sérialiseur, dans une sauvegarde de contrôle déverrouillée. Il vérifie les 47 modèles, les pièces, les pivots, leurs liens de téléchargement, les valeurs de gameplay, le déploiement, les changements d’orientation et une reprise après rechargement. Le contrôle mobile se fait à 390 × 844. Ce n’est pas une campagne complète ni une mesure de performances.

Les 163 entrées et les 182 assets de la base `4b14dcd` conservent leurs données et leur ordre relatif. Le build Next complet, une partie de campagne complète et une approbation artistique humaine ne sont pas revendiqués. Les modifications restent sur une branche de revue, sans fusion ni mise en production.

## Couverture restante

Le registre de recherche conserve **104 occurrences et 103 identités uniques** : 35 candidats disposent d’un kit correspondant, 57 demandent encore une référence suffisante, neuf doivent être comparés à un modèle apparenté et deux conservent un blocage de génération. Douze autres kits sont décrits séparément pour les compléments ou les correspondances de portée limitée, ce qui explique le total de 47.

Les points encore ouverts comprennent le support complet de City Hunter, la variante NECA du drone Falconer, les gantelets AVP dont l’ancien candidat ne précisait pas le côté, plusieurs armes de jeux/comics et les deux refus conservés, Oni PHG et mine Wolf. La fiche Hot Toys Wolf annonce deux canons d’épaule ; le kit actuel livre un canon unitaire. Le second côté et le montage simultané de la paire restent non couverts.

Le registre ne prétend pas avoir recensé toute la franchise. Ses sources et ses suites nécessaires sont consultables dans `research/continuation-coverage.md` et `.json`, ou `COUVERTURE.md` et `coverage.json` dans le paquet portable. Il se régénère avec `python scripts/reconcile-modular-weapon-coverage.py` sans modifier le catalogue.

## Reproduire et examiner

Les scripts de production sont `scripts/build-modular-weapons.mjs`, `scripts/build-produced-arsenal-manifest.py`, `production/modular-weapons-20261207/gameplay/export-profiles.mjs` et `scripts/export-modular-weapons.mjs`. Le contrôle natif utilise `--check`. Le script de recette navigateur est `scripts/qa-modular-weapons.mjs` ; son chemin Chromium peut être fourni par `YAUTJA_WEAPON_CHROMIUM`.

Dans l’archive, ouvrir `index.html` après extraction et conserver les dossiers `masters/` et `parts/` voisins. L’inspecteur permet d’assembler ou d’écarter les pièces, d’afficher les pivots, de tester les mouvements proposés et de télécharger un élément natif. `native-geometry.json` conserve les coordonnées communes ; `gameplay.json` conserve les valeurs calculées du lot. `LIRE_MOI.md` donne les règles d’importation.
