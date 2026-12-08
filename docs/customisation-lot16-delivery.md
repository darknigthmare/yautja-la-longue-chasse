# LOT16 — Cleopatra, arc PHG et canon plasma porté

Date de travail : **5 décembre 2026**. Base : `45845eb08af6ce519908d1ceaf51d68af15e278c`, branche `feat/customisation-arsenal-lot08`, dans la [PR brouillon 257](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/257).

## Résultat

Ce lot ajoute **deux modèles d’armes utilisables dans l’arsenal**, l’arc Yautja PHG et le Hand Held Plasma Caster PHG, ainsi qu’une **étude équipée de Cleopatra**, liée uniquement à sa référence PHG et à sa corpulence équilibrée. Les modèles d’armes utilisent les familles de combat et le sérialiseur existants.

Deux défauts observés pendant l’intégration sont corrigés. Un changement de référence PHG retire immédiatement une corpulence incompatible, ce qui aligne l’aperçu avec la sauvegarde. L’arc produit conserve et charge maintenant sa flèche en visée ; le talon de cette flèche est raccordé à la corde visible par une calibration partagée entre l’aperçu React et le rendu Canvas de chasse.

Le LOT15 précédent a été publié au commit de base avec ses cinq contrôles GitHub Actions réussis. Son reçu est conservé dans ce lot ; ces résultats distants antérieurs sont distincts des vérifications du LOT16.

## Ressources produites et références

| Ressource | Association réelle | Fichier natif | Taille |
| --- | --- | --- | ---: |
| Arc Yautja PHG | `weapon / yautja-bow` | `yautja-bow-phg.png` | 1 489 658 octets |
| Hand Held Plasma Caster PHG | `weapon / energy-rifle` | `handheld-plasma-caster-phg.png` | 2 369 298 octets |
| Cleopatra équipée PHG | `cleopatra`, `huntress-balanced`, vue trois quarts | `huntress-balanced-cleopatra-equipped-three-quarter-lot16.png` | 2 330 960 octets |

Les trois PNG sont des sorties natives **RGBA de 1024 × 1536**, soit **6 189 916 octets**. Ils sont conservés sans redimensionnement, détourage logiciel, recomposition ou recoloration. Les empreintes SHA-256, SHA Git et reçus de blobs sont inclus dans les preuves.

### Arc et canon porté

La référence primaire est la publication [Ophion Studios — Predator HG Hunter Weapons](https://ophionstudios.artstation.com/projects/ob43oB), qui présente les armes réalisées pour IllFonic. L’arc suit la vue complète `ophion-studios-lb-1.jpg`. Le canon suit la première vue latérale complète à gauche de `ophion-studios-pp-t-ta.jpg` ; les autres vues documentent son identité et sa bouche partiellement masquée. Les noms figurent également dans les [notes officielles du patch PHG 2.0](https://forum.predator.illfonic.com/t/patch-2-0-part-i/13475).

L’arc conserve les branches métalliques articulées, la poignée sombre et la corde. La revue relève un métal plus lumineux, des reliefs accentués, une légère variation de perspective et une usure recomposée. Le canon conserve sa silhouette, sa poignée, ses évents et les principaux panneaux ; ses microgravures, son usure et certaines proportions locales sont réinterprétées.

Les pivots de montage restent des calibrations de travail. Le canon est présenté avec une inversion de profil et une rotation au rendu pour orienter le canon et la poignée dans le rig. Cette transformation ne produit pas une nouvelle face opposée. Son point de sortie natif est estimé depuis la planche multivue, l’ouverture étant partiellement masquée dans la vue principale.

### Cleopatra équipée

La source est [Head Hoppers Studios — Cleopatra Predator, Game-res](https://headhoppersstudios.artstation.com/projects/QrAl53), travail réalisé pour *Predator: Hunting Grounds*. Seule la figure de gauche de la planche finale `hex-hoppers-studios-predatorcleopatra-tex-1.jpg` guide cette étude : pose trois quarts, biomasque et armure dorés, panneaux turquoise et disque levé.

La silhouette, les accessoires et les deux pieds restent entiers. La revue relève un or plus lumineux et contrasté, des gravures et tissus régularisés, un panneau suspendu recomposé et un disque légèrement plus frontal. Les marges solides sont courtes : **six pixels en haut et douze à droite** au seuil alpha utilisé pour la mesure. La silhouette ne touche pas le bord.

L’étude est proposée uniquement pour `phgBodyReferenceIdV177="cleopatra"`, morphologie `huntress`, corpulence `balanced` ou valeur absente normalisée comme équilibrée. Elle n’est pas attribuée à Valkyrie, à une chasseresse générique ou à une corpulence puissante. Le disque tenu fait partie de cette image fixe ; il n’est pas compté comme une arme d’arsenal séparément produite.

### Demande Samurai sans image

Une quatrième demande portait sur Samurai PHG, guidé par la deuxième figure de la [planche technique complète d’Ophion Studios](https://ophionstudios.artstation.com/projects/Gexr1Q). L’outil a refusé la sortie avec `moderation_blocked`. Le prompt, la source et le résultat sont conservés dans le journal de génération.

**Aucun PNG Samurai n’a été reçu**, aucune étude n’est ajoutée et l’interface affiche explicitement l’absence d’étude. Aucune relance ou substitution n’a été effectuée. Bilan de production : **quatre demandes, trois images reçues et retenues, une demande bloquée, zéro reprise**.

## Intégration dans l’arsenal et la chasse

Les deux nouveaux choix suivent le parcours complet : carte d’arsenal, conditions de déblocage existantes, sélection, rendu dans les deux orientations, sauvegarde et rechargement. Le canon utilise la famille énergétique existante ; il ne remplace pas l’identité du modèle Ahab. Sans sélection produite, l’ancien arc reste le comportement implicite.

Les tests exécutent les fonctions réelles de chasse pour la charge, les ressources, les délais de tir et les impacts. Ils vérifient notamment le percement de deux cibles par l’arc pleinement chargé, suivi d’une seule récupération de flèche, ainsi que l’énergie consommée, les dégâts et les blocages du canon. Les statistiques et règles de déblocage existantes restent inchangées.

### Flèche visible et raccordée à la corde

L’ancienne condition de rendu supprimait la flèche lorsque le corps de l’arc était remplacé par un modèle produit. Le chargement sautait également l’image de flèche lors de cette sélection. L’image historique est désormais chargée pour chacun des deux emplacements d’arme concernés et conservée au rendu de visée.

Une deuxième vérification a montré que la simple réapparition de la flèche laissait son talon environ **80,5 pixels de rig** derrière la corde. Le helper partagé projette maintenant le point de corde natif **(368, 775)** au travers du placement réel de l’arc, puis y raccorde le talon **(124, 229)** du sprite historique. La mesure indépendante de l’alpha confirme que ces points appartiennent à la corde visible et au talon opaque.

L’aperçu et le Canvas composent la même correction avec les matrices de main et de visée. Le cadrage contient aussi la flèche. Le Canvas conserve les conditions de délai et de projectile déjà en vol ; le chemin de l’ancien arc reste couvert par les régressions.

Il s’agit d’un **raccord visuel sur une corde statique**, sans nouvelle animation de traction, pose de doigts ou rig d’archerie. Les points sont des repères de travail sur les images, sans certification mécanique ou canonique. Aucun pixel, point de départ de projectile ou réglage de combat n’est modifié par ce raccord.

### Changement de référence PHG

Une sélection telle que Super colossal → Valkyrie conservait auparavant une corpulence invalide dans le brouillon. L’étude pouvait manquer avant la sauvegarde, puis apparaître après normalisation. La sélection retire désormais seulement la corpulence non prise en charge par la morphologie choisie. Une corpulence compatible est conservée.

Les régressions couvrent les combinaisons de morphologies et corpulences autorisées vers les références PHG, ainsi que les transitions vers les profils nommés, les tenues enregistrées et la morphologie libre. Les pièces, assemblages, couleurs, choix d’arsenal, inventaire et progression restent conservés.

## État cumulé

| Mesure | Total après LOT16 |
| --- | ---: |
| Équipements d’arsenal | **45** |
| Modèles d’armes / lance-filets | **43 / 2** |
| PNG d’arsenal | **64** |
| Visuels liés / ressources auxiliaires | **55 / 9** |
| Octets natifs d’arsenal | **70 577 951** |
| PNG / études de corps conservés | **29 / 15** |
| PNG / études de corps actifs | **8 / 8** |
| PNG / études archivés | **21 / 7** |
| Couples morphologie-corpulence avec étude active | **5 / 17** |
| Profils nommés / références PHG dédiées servis | **4 / 2** |
| Études actives à quatre angles | **0** |

Les anciennes études en tenue humaine restent archivées. Cleopatra ajoute une identité PHG disponible, sans augmenter le nombre de couples morphologie-corpulence couverts. Une étude équipée fixe ne constitue ni une animation ni un ensemble de quatre vues.

## Qualification finale

**204 tests distincts réussis dans 29 fichiers**, sans échec, test ignoré ou annulation, en **55 008,429 ms**. Les entrées surveillées sont restées stables. Les 53 tests spécialisés d’arsenal et les 14 nouveaux tests de personnalisation sont recouverts par cette passe et ne sont pas ajoutés au total. Les régressions avant correction sont conservées : transition PHG incohérente, flèche absente, puis talon décalé avant calibration.

**25 parcours navigateur réussis** dans Chromium **153.0.8010.0**, sur les composants de production et le vrai sérialiseur. La passe finale dure **116 031,986 ms**, avec **31 empreintes d’entrée stables**, aucune erreur JavaScript et aucune ressource manquante. Les **26 captures finales** incluent les vues des deux armes, Cleopatra et les compositions de transparence.

Le cadrage est mesuré **60 fois** : cinq modèles — épée Bad Blood, lance Bad Blood, Net Gun PHG, arc PHG et canon porté PHG —, deux largeurs de fenêtre, trois largeurs de cadre et les deux orientations. Une comparaison supplémentaire couvre l’ancien mode acteur et le cadrage explicite. **Quatre mesures de contact flèche–corde** couvrent deux orientations et deux inclinaisons ; l’écart maximal mesuré dans le navigateur est **0,02757 pixel CSS**, sous le seuil de 0,25 pixel. Trois contrôles de pixels vérifient également les canaux de couleur du canon d’épaule.

Les trois nouveaux PNG sont composés chacun sur damier, fond clair et fond sombre : **neuf compositions de contrôle**, plus une planche commune de trois images. Ce sont des présentations des mêmes trois fichiers natifs, sans nouvelle image produite ni transformation de leurs octets.

**TypeScript ciblé : zéro diagnostic**, sur six racines sémantiques : sélection PHG, études de corps, arsenal produit, aperçu, Canvas de chasse et fixture navigateur. Le programme charge **617 fichiers projet / 1 590 sources et déclarations**, en **8 197 ms**, avec ses vrais imports et des empreintes stables. Les diagnostics de syntaxe et configuration couvrent le programme chargé ; les corps sémantiques de tous les sous-systèmes importés ne sont pas requalifiés. La résolution complémentaire contrôle **2 051 imports littéraux** : **2 032 résolus et 19 correspondances avec les déclarations officielles installées**, sans import manquant. La nouvelle arête d’import PHG vers la garde de corpulence n’introduit aucun cycle observé.

**ESLint ciblé : zéro erreur et zéro avertissement**, sur quatre sources modifiées et quatre tests de corps/arc, en **9 764,121 ms**. La note informative Babel sur la taille historique de `HuntCanvas` est conservée dans stderr. Les dépendances et la configuration du projet restent inchangées.

Le constructeur de catalogue `--check` vérifie les **64 PNG d’arsenal**. L’audit de préservation retrouve **90 anciens PNG sur 90 identiques**, soit 28 corps et 62 arsenal. Les 28 anciennes lignes de corps, sept politiques, 62 lignes visuelles et 43 équipements restent profondément identiques, avec leur ordre, leurs identifiants, pivots, calibrations et données. Les 62 anciennes lignes d’inventaire et d’assets natifs, ainsi que les 50 groupes, sont préservées. L’image historique de flèche, omise du checkout partiel, a été restaurée exactement depuis la base : **3 102 octets**, sans constituer une nouvelle production.

La première passe commune avait deux attentes de fixtures devenues obsolètes : sept modèles à canon au lieu de huit, et Cleopatra encore utilisée comme exemple d’étude absente. La correction conserve les assertions fonctionnelles et emploie Samurai pour le cas réellement absent. Le premier navigateur utilisait un libellé de recherche incorrect ; le suivant achevait les 25 parcours mais échouait lors du renouvellement d’un contexte de page de capture. Le runner réutilise maintenant la même page pour ses planches. Ces passes restent archivées et sont distinctes de la qualification finale réussie.

Les sources, tests et documents respectent le contrôle d’espaces. Quatre journaux d’échec bruts conservent leurs espaces de fin de ligne tels qu’émis par Node : les journaux PHG et arc avant correction, le premier journal de tests communs et celui des tests spécialisés d’arsenal. Ces exclusions sont explicites ; aucun journal d’échec n’est réécrit pour le rendre artificiellement propre.

## Fidélité et portée

Les trois ressources restent **`generated-unvalidated`** et **`not-certified-1-to-1`**. Les comparaisons de sources, mesures d’alpha et compositions navigateur documentent ce qui a été reçu ; elles ne valent pas validation artistique humaine. Les écarts observés sont consignés individuellement et la cible 1:1 reste à atteindre.

Les preuves navigateur portent sur les composants React de production, le vrai sérialiseur, les images et leurs transformations dans un banc local. Elles ne constituent pas une navigation complète de campagne, une qualification responsive globale ou une mesure des performances. TypeScript est qualifié sur les racines indiquées avec leurs vrais imports, sans prétendre à un build complet de production.

La publication continue sur la PR brouillon existante. Les contrôles distants du commit publié sont rapportés séparément des résultats locaux ; aucune fusion ou livraison de production n’est revendiquée.

## Preuves

- [Rapport consolidé LOT16](../production/customisation-lot16/verification.json)
- [Publication précédente LOT15](../production/customisation-lot16/lot15-publication.json)
- [Tests communs](../production/customisation-lot16/verification-tests.json)
- [Qualification des correctifs runtime](../production/customisation-lot16/runtime-verification.json)
- [TypeScript ciblé](../production/customisation-lot16/runtime-typescript.json)
- [Parcours et mesures navigateur](../production/customisation-lot16/browser/verification.json)
- [Trois ressources natives composées](../production/customisation-lot16/browser/native-alpha-compositing.png)
- [Arc et flèche en visée](../production/customisation-lot16/browser/bow-nocked-right.png)
- [Repères de contact et alpha natif](../production/customisation-lot16/bow-contact-landmarks.json)
- [Intégration des armes](../production/produced-arsenal/lot16-integration-audit.json)
- [Revue des armes et écarts](../production/produced-arsenal/lot16-generated-review.json)
- [Génération Cleopatra et refus Samurai](../production/customisation-lot16/body-generation.json)
- [Revue artistique des corps](../production/customisation-lot16/body-art-review.json)
- [Préservation des anciennes ressources](../production/customisation-lot16/body-preservation-audit.json)
- [Couverture des études de corps](../production/customisation-lot16/body-runtime-coverage.json)
- [Première qualification et corrections de fixtures](../production/customisation-lot16/intermediate/index.json)
- [Livraison LOT15 conservée](customisation-lot15-delivery.md)
