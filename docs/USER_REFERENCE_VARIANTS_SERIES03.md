# Variantes utilisateur — série 03

## Résultat de la reprise du 7 décembre 2026

Ce rapport suit le lot initial de la branche `feat/user-variants-continuation-20261207` et sa continuation du 7 décembre 2026. Les décomptes ci-dessous décrivent l’agrégat courant ; les preuves du premier lot restent identifiées séparément.

La série 03 comprend désormais **30 personnages complets assemblés**, **450 segments corporels**, **430 équipements de personnages** et **49 modèles d’armes : 43 associés aux personnages et six aux collections**. Ses **cinq collections indépendantes regroupent 33 pièces** supplémentaires. Les personnages sont assemblés à partir de leurs pièces ; les études équipées fixes des collections ne créent pas de corps jouable.

Le catalogue de variantes contient désormais **76 personnages, 2 267 pièces et sept collections accessoires**. L’arsenal contient **163 modèles et 182 PNG**, les vues auxiliaires historiques expliquant la différence entre ces deux nombres. Les six morphologies natives du jeu sont distinctes de ce décompte. Les **46 personnages, 1 354 pièces, deux collections, 114 modèles d’armes et 133 PNG d’armes antérieurs à la série 03** constituent le socle historique conservé.

La continuation ajoute le **sujet 9**, avec quinze segments corporels, quatorze équipements et aucune arme, ainsi que deux collections : **Exiled Predator, quatorze équipements et trois armes**, et **Chitine verte, treize équipements et trois armes**. Chacune de ces collections possède une étude entièrement équipée distincte. Le [rapport de continuation](../production/user-variants-series03/continuation-20261207/README.md) et son [relevé de vérification](../production/user-variants-series03/continuation-20261207/verification.json) consignent les sources, décisions et résultats propres à cette mise à jour.

**La fidélité artistique 1:1 n’est pas certifiée.** Les sorties portent le statut `generated-unvalidated`. Les personnages complets issus de bustes ou de poses partielles comprennent des reconstructions. Les sujets **6, 7, 12 et 29** restent sans corps modulaire admis ; les équipements des sujets 6 et 12 sont disponibles séparément. Les vêtements permanents, ornements groupés et pièces encore manquantes sont précisés ci-dessous et dans chaque `fidelityNote`.

La [planche historique des 29 assemblages](../production/user-variants-series03/review/series03-assemblies-overview.png) et les cinq comparatifs appartiennent au **premier lot de 29 personnages**. Ils ne couvrent ni le trentième personnage ni les deux nouvelles collections. Les comparatifs historiques montrent **référence originale → assemblage modulaire → corps sans équipements amovibles** :

- [Planche 1 : sources 1/2 à 10](../production/user-variants-series03/review/comparison-01.png).
- [Planche 2 : sources 11 à 17](../production/user-variants-series03/review/comparison-02.png).
- [Planche 3 : sources 18 à 25](../production/user-variants-series03/review/comparison-03.png).
- [Planche 4 : sources 26 à 34](../production/user-variants-series03/review/comparison-04.png).
- [Planche 5 : sources 35 à 40](../production/user-variants-series03/review/comparison-05.png).

## Utilisation dans le jeu

1. Ouvrir la personnalisation du chasseur, puis le panneau des variantes de références.
2. Choisir un ensemble de la série 03. Ses quinze segments corporels et ses équipements par défaut composent le personnage.
3. Sélectionner une pièce compatible pour la remplacer, ou retirer un équipement. Retirer un masque, des dreadlocks ou une armure conserve le corps en dessous.
4. Consulter la référence originale pour comparer la silhouette, puis emprunter si souhaité un masque ou une autre pièce des collections indépendantes.
5. Choisir les armes associées depuis l’arsenal. Le choix du personnage n’équipe et ne débloque pas automatiquement ces armes ; la possession et la progression existantes continuent de s’appliquer.

Les sélections utilisent `appearance.userVariant.partOverrides` et les sauvegardes existantes. Les mêmes pièces alimentent l’aperçu articulé, le monde natal et le Canvas de mission. Les collections indépendantes ne créent pas de corps supplémentaire et se choisissent sur une variante utilisateur active.

Chaque corps comporte tête, torse, bassin, hauts et bas des deux bras, mains, hauts et bas des deux jambes et pieds. Les équipements sont liés aux articulations correspondantes. Les nouvelles catégories concernent les **couronnes/coiffes**, **appendices faciaux**, **queues**, **boucliers portés** et **trophées tenus**. Une pièce compatible peut être empruntée à un autre ensemble ; cette compatibilité technique ne garantit pas que ses volumes épousent parfaitement toutes les anatomies.

Le système reste celui des familles d’armes existantes : les deux pistolets ou canons d’un sujet ont des modèles distincts, mais cette livraison ne crée pas de double tir simultané. Le bouclier et les trophées sont des objets visuels, sans nouvelle parade, attaque ou statistique. La queue du sujet 36 accompagne le bassin ; elle n’a pas de chaîne d’animation vertébrale dédiée.

Les canons portés des sujets 11/13/14/18 et de la collection Exiled possèdent un lien explicite vers leur modèle actif. Lorsque ce modèle est réellement affiché comme arme équipée, sa copie portée disparaît ; retirer l’arme rétablit la pièce cosmétique sélectionnée. Les autres sacs et supports restent visibles. La collection Chitine verte fournit son canon uniquement comme modèle d’arme, sans seconde pièce dorsale cosmétique. Les deux canons de Narin conservent chacun leur épaule et le deuxième canon porté reste présent lorsque le premier est actif. Le DOM, le Canvas et le point de départ du tir partagent cet ancrage.

## Personnages disponibles

Chaque ligne comprend **15 segments corporels**, en plus des équipements et armes indiqués. Les numéros sont ceux de l’inventaire des 40 téléchargements retrouvés, pas des numéros de comics.

| Référence | Ensemble | Équipements | Armes | Identifiant |
| --- | --- | ---: | ---: | --- |
| 1, 2 | Chef à masque cornu / cape rouge | 16 | 2 | `series03-black-panther-horned-leader` |
| 3 | Chasseur au masque à deux tubes | 14 | 0 | `series03-twin-breather` |
| 4 | Chasseur à épée sortant des flammes | 16 | 2 | `series03-flame-armored-swordsman` |
| 5 | Chasseur à couronne et deux pistolets | 15 | 2 | `series03-sun-crown-dual-pistols` |
| 8 | Masque ivoire, fentes rouges | 14 | 1 | `series03-ivory-mask-red-slits` |
| 9 | Masque blanc à stries rouges | 14 | 0 | `series03-white-mask-red-streaks` |
| 10 | Masque mécanique à cornes latérales | 15 | 0 | `series03-horned-cybermask` |
| 11 | Demi-masque mandibulaire et bras cybernétique | 16 | 2 | `series03-cyber-jawmask` |
| 13 | Chasseur gris et rouge à chaîne | 15 | 2 | `series03-grey-red-chain` |
| 14 | Sculpture à double canon d’épaule | 14 | 3 | `series03-narin-twin-cannon` |
| 15 | Buste cornu à respirateur et yeux jaunes | 9 | 0 | `series03-horned-respirator-bust` |
| 16 | Chasseur orange, variantes masquée/démasquée | 15 | 0 | `series03-orange-red-white-dualview` |
| 17 | Chasseur jade à crâne et lames | 15 | 1 | `series03-jade-skull-hunter` |
| 18 | Armure noire à yeux rouges | 12 | 2 | `series03-dark-plated-red-eyes` |
| 19 | Ancien sur trône à rune rouge | 17 | 1 | `series03-throne-elder-red-rune` |
| 20 | Chasseur à couronne et armure d’os | 18 | 4 | `series03-bone-crown-lineart` |
| 21 | Figurine hybride yeux rouges et cape noire | 16 | 0 | `series03-custom-red-eye-cape` |
| 23 | Chasseur vert, armure argent gravé | 19 | 1 | `series03-dino-tomic-green` |
| 25 | Sculpture chasseur rouge démasqué | 10 | 2 | `series03-red-open-face-statue` |
| 26 | Buste au masque de crâne et pointes noires | 10 | 1 | `series03-spiked-skull-bust` |
| 30 | Chasseur à demi-masque et épée dorsale | 21 | 3 | `series03-doomlabs-halfmask` |
| 31 | Armure lourde à deux canons | 17 | 3 | `series03-knapp-heavy-armor` |
| 32 | Buste or/rouge, crâne à pointes | 12 | 0 | `series03-ornate-gold-openhelm` |
| 33 | Chasseur au bouclier et à la lance en os | 15 | 1 | `series03-bone-shield-spear` |
| 34 | Chasseur à couronne de plumes | 11 | 2 | `series03-feather-crown-warrior` |
| 35 | Chasseur doré à trophées et cape rouge | 15 | 1 | `series03-gold-trophy-red-cape` |
| 36 | Hybride au crâne allongé et côtes | 13 | 2 | `series03-xeno-ribbed-hybrid` |
| 37 | Chasseur à couronne et yeux turquoise | 13 | 2 | `series03-crescent-crown-turquoise` |
| 38, 39 | Sculpture ivoire/or mouchetée — dos | 12 | 3 | `series03-spotted-ivory-gold-statue` |
| 40 | Chasseur au large casque osseux | 11 | 0 | `series03-wide-bone-hat` |

La référence 22 est un doublon exact de la 21. Les paires 1/2 et 38/39 sont deux vues d’un même sujet. Le sujet 38/39 utilise conjointement la face et le dos/profil, même si le libellé historique de sa référence principale indique « dos ».

## Collections indépendantes

| Référence | Collection | Pièces disponibles | Armes | Étude équipée |
| --- | --- | --- | ---: | --- |
| 6 | Exiled Predator — équipements gravés | 14 équipements | 3 | Figure entièrement équipée, fixe |
| 12 | Chitine verte — équipements | 13 équipements | 3 | Figure entièrement équipée, fixe |
| 24 | Biomasque noir et bronze nervuré | Un masque | 0 | Aucune |
| 27 | Masque ivoire à gravures or | Masque, dreadlocks et amulette pectorale | 0 | Aucune |
| 28 | Masque blanc ajouré à défenses | Masque et dreadlocks | 0 | Aucune |

Les collections `series03-bronze-engraved-equipment` et `series03-green-chitin-warrior-equipment` restent liées aux sujets et références déjà inventoriés. Leurs pièces s’équipent sur un corps utilisateur existant ; leurs études fixes ne constituent pas des bases corporelles modulaires. Les trois armes Exiled sont le Hook, les lames de poignet et le canon plasma ; celles de Chitine verte sont le canon plasma, la lame de poignet et l’épée. Les familles et statistiques du jeu restent celles de l’arsenal existant.

Les photographies 24/27/28 décrivent des accessoires ou des portraits : aucun personnage entier n’est attribué à ces collections. Pour la référence 27, les pointes latérales appartiennent aux dreadlocks afin de ne pas les doubler sur le masque. Les trois crêtes et quatre crocs du masque restent groupés avec lui. Le nombre de pointes latérales et les gravures diffèrent de la source ; la vue frontale de la référence 28 est également une reconstruction depuis un trois-quarts.

## Références, comics et attribution

La récupération couvre **79 fichiers WEBP et un raccourci URL** : 39 anciens fichiers, dont une seconde vue du crâne caréné pâle, et 40 fichiers du nouveau lot. Après retrait d’un doublon exact, ce nouveau lot comprend **39 images uniques décrivant 37 sujets : 34 personnages et trois collections accessoires**. Les deux collections ajoutées lors de la continuation proviennent des personnages 6 et 12 déjà inventoriés ; elles ne créent pas deux sujets de référence supplémentaires. La [continuité des références](../production/user-variants-series03/review/reference-continuity.json) explicite le lien avec les séries précédentes ; les inventaires et les empreintes conservent les sources utilisées.

- **Références 1/2, chef à cape rouge :** les cases fournies correspondent à *Predator vs. Black Panther* (2024). Le [catalogue officiel Penguin Random House](https://www.penguinrandomhouse.com/books/769516/predator-vs-black-panther-by-benjamin-percy/) confirme la série, Benjamin Percy, Chris Allen/Sean Hill, Wakanda et le vibranium. Le nom propre du chasseur et le numéro exact de la case ne sont pas établis.
- **Référence 4, chasseur dans les flammes :** forte correspondance visuelle avec le Super Predator de *Predator: The Last Hunt* (2024). Le [catalogue officiel Marvel/PRH](https://prhcomics.com/wp-content/uploads/2024/06/PREVIEWS2021034_July_2024_FINAL.pdf#page=104) établit la série et ses auteurs, Ed Brisson et Francesco Manna. La [reproduction secondaire de la case](https://www.avpcentral.com/last-hunt-super-predator) permet le rapprochement visuel ; le numéro exact et un éventuel nom propre restent non vérifiés.
- **Référence 5, couronne et deux pistolets :** origine éditoriale et nom non identifiés avec certitude ; aucun nom de personnage canonique ne lui est attribué.
- **Référence 6, armure bronze gravée :** identification **Exiled Predator** enregistrée dans l’[inventaire des références](../production/user-variants-series03/reference-inventory.json), à partir du [rendu officiel IllFonic](https://predator.illfonic.com/) et du [portfolio de Head Hoppers Studios](https://headhoppersstudios.artstation.com/projects/QXxAl8). Cette identification ne certifie pas la fidélité des équipements générés ni les surfaces absentes des vues.
- **Référence 7, demi-masque et étoffe jade :** identification **Pirate Predator**, confirmée par le [portfolio de Pedro Varella](https://pedro-varella.artstation.com/projects/qQg8zy) et une vue officielle [IllFonic](https://predator.illfonic.com/). La vue complémentaire en pied est conservée avec les références de continuation ; aucun corps modulaire Pirate n’est admis.
- Les inscriptions visibles **Dino Tomic, David Knapp, UZBEK85, ChuyCrown 2026, Joselu et Cults.DOOMLABS3D** servent de provenance locale. Elles ne certifient pas automatiquement l’auteur de chaque composant ni une identité canonique.
- La couverture *Chris Allen Design Variant* a été comparée à l’ancien `series02-red-marked-blades` : cette identification est **rejetée**, car les deux designs diffèrent.

Le [rapport historique de recherche](../production/user-variants-series03/review/comics-reference-audit.json) distingue les observations directes, les correspondances probables et les identités non résolues. Les identifications Exiled et Pirate sont consignées dans l’inventaire et le rapport de continuation. Les autres noms non établis restent descriptifs, notamment ceux des sujets 12 et 29.

## Ce que la modularité couvre réellement

Les sources natives, les bases corrigées et les pièces exportées sont conservées. Les preuves du premier lot de 29 personnages établissent une erreur RGBA maximale de **0** pour la reconstruction des corps ; la preuve du sujet 9 relève du rapport de continuation. Les équipements utilisent une échelle uniforme. Pour les rotations techniques déclarées, cette échelle est calculée avant rotation et les dimensions avant/après sont conservées dans la vérification. Les corrections du premier lot retirent notamment la grille fixe du visage du sujet 3, les attaches de chevilles du sujet 5, la barbe fixe du sujet 23, le collier du sujet 25, les dreadlocks corporelles du sujet 31 et la grille faciale du sujet 32. Les filets fins des corps 35/36 ont été retirés par des éditions natives, sans effacer les côtes biomécaniques du 36.

Le contour de tête du sujet 14 garde la crête et les longues mandibules sur la tête tout en excluant les épaules. Les sujets 14/15 utilisent une origine anatomique adaptée à leurs grandes couronnes. Les jambières et bottes du sujet 10 suivent l’écartement réel de ses jambes. Ces contrôles corrigent la séparation des pièces et les articulations ; ils ne mesurent pas une fidélité artistique à la photographie.

Des limites demeurent :

- **Sous-vêtements et sous-tenues :** shorts opaques, certains bustiers, combinaisons, bottes ou tissus de base sont permanents selon le sujet. « Corps sans équipement amovible » ne signifie donc pas que toute fibre textile a une pièce séparée. Les bases 8/10/18/19, notamment, conservent une sous-tenue couvrante documentée.
- **Surfaces invisibles :** dos, visages masqués, dessous d’armure, articulations et jambes hors cadre sont reconstruits. Pour les bustes 15/26/32/40, une part importante du corps entier n’est pas attestée par la photographie. La pose debout remplace certaines poses accroupies, assises ou dynamiques.
- **Filets :** le filet corporel du chef 1/2 n’a pas de sous-couche indépendante. Celui du sujet 20 a été exclu parce que ses mailles contenaient de la peau ; sa nouvelle génération ajourée a été refusée. La maille du plastron 35 reste groupée avec cette pièce amovible. Aucun nouveau filet autonome n’a été créé pour le 36. Les deux filets de cuisse du 23 sont, eux, des équipements distincts.
- **Ornements groupés :** certaines pointes restent solidaires du masque ou de l’épaulière, certains crânes et colliers restent sur leur support de poitrine, et les dreadlocks avant/arrière forment parfois une seule couche. Il n’existe pas une pièce pour chaque gravure, croc ou anneau.
- **Sujet 3 :** le brassard rouge n’a pas de pièce isolée fiable ; les deux tuyaux sont une pièce commune liée au torse, sans simulation de flexion propre jusqu’aux joues.
- **Sujet 19 :** le biomasque noir tenu à la main suit cette main ; il n’a pas une seconde apparence prête à porter sur la tête. Le trône de la référence n’est pas un équipement de chasseur.
- **Sujet 23 :** les chaînes très fines et certaines gravures ne sont pas reproduites à l’identique. Le calage du brassard et la distribution des mèches restent des points de revue artistique.
- **Palettes et proportions :** les sources monochromes et sculptures non peintes ne déterminent pas toutes les couleurs. Les microgravures, motifs de peau, silhouettes de pointes, longueurs de cape et proportions sont des adaptations de travail, avec des écarts visibles aux sources.

Ces limites sont enregistrées par personnage dans les compilés, les layouts et le catalogue. Les comparatifs exposent les écarts ; une validation humaine reste nécessaire avant de marquer un ensemble comme fidèle 1:1.

## Sujets non achevés et reprise des anciennes conversations

Le **sujet 9 est résolu comme personnage modulaire** : quinze segments corporels, quatorze équipements et aucune arme. Ses anciens kits et reçus restent historiques et ne décrivent plus son état courant.

| Référence | Sujet | État |
| --- | --- | --- |
| 6 | Exiled Predator — armure gravée | Corps modulaire manquant ; collection de 14 équipements, trois armes et étude équipée fixe disponible |
| 7 | Pirate Predator — demi-masque et étoffe jade | Identité et vue complémentaire en pied retrouvées ; corps modulaire manquant |
| 12 | Guerrier à chitine verte | Corps modulaire manquant ; collection de 13 équipements, trois armes et étude équipée fixe disponible |
| 29 | Guerrier vert à hache | Corps modulaire manquant ; identité canonique non établie |

Les reçus des générations précédentes et les éléments rejetés restent conservés dans `review/`. Les nouvelles sources admises, les études équipées et les limites encore ouvertes sont détaillées dans le rapport de continuation. Aucune des deux nouvelles collections ne prétend fournir l’anatomie cachée de son sujet.

La reprise ne clôt pas artificiellement les manquants historiques :

- **Radiant :** nouvelle tentative de corps refusée. Ses 13 équipements, deux armes et étude équipée fixe antérieurs restent disponibles ; aucun corps modulaire n’est ajouté.
- **Ancien noir/rouge :** base couvrante conservée ; anatomie découverte non achevée.
- **Ancien bleu acier à quatre cornes :** base mécanique couverte conservée ; surfaces sous armure inconnues. Le fusil recadré n’est pas transformé en arme complète inventée.
- **Montures :** les animations et le profil biomécanique antérieurs sont conservés. Cette série n’ajoute ni anatomie trois-quarts du cavalier rhino, ni six nouvelles anatomies montées des corps natifs.

Le [registre des éléments manquants](../production/user-variants-series03/missing-assets.json) conserve l’état précis et les preuves disponibles. L’utilisateur a indiqué ne pas disposer de vues entières supplémentaires ni d’un fusil non recadré pour les anciennes références noir/rouge et bleu acier ; ces limites restent donc documentées dans cette livraison.

## Vérification et maintenance

Les contrôles automatiques distinguent la conformité des fichiers, le comportement du jeu et la revue artistique. Les contrôles de sources vérifient les empreintes des références, kits, layouts, bases et PNG, les quinze segments corporels, la reconstruction RGBA, les pivots et la conservation ordonnée des entrées antérieures. `--check` ne réécrit aucun catalogue.

Les scénarios ciblent la sélection, le retrait des équipements, le corps restant complet, la sauvegarde/recharge, l’emprunt de pièces, les armes, six poses dans deux orientations et les rendus DOM/Canvas/Homeworld. Ils ne constituent pas un test de toute la campagne ni une certification artistique. Chaque preuve doit être rattachée aux empreintes du catalogue qu’elle a effectivement testé.

### Continuation courante

Les résultats de la continuation sont consignés dans [continuation-20261207/README.md](../production/user-variants-series03/continuation-20261207/README.md) et [continuation-20261207/verification.json](../production/user-variants-series03/continuation-20261207/verification.json), avec leurs empreintes et limites. Aucun total de tests définitif n’est repris ici avant consolidation de ce rapport. Les comptes de personnages et de pièces ci-dessus décrivent l’agrégat livré ; ils ne transforment pas les preuves historiques en une validation des trente personnages.

### Preuves historiques du premier lot

Le [bilan historique consolidé](../production/user-variants-series03/qa/verification.json) retient **92 cas unitaires uniques réussis pour le premier lot de 29 personnages**. La passe complète avait réussi 91/92 cas ; le seul échec venait de données de chute/extraction absentes du nouveau test Narin. Après correction de cette seule fixture, les 17 tests de la suite de visée ont tous réussi. Les 75 cas des autres suites gardent leur résultat réussi sur des sources identiques. Le bilan ne compte pas deux fois les tests relancés et ne couvre pas les ajouts de la continuation.

La première passe navigateur historique couvre **29 personnages et trois collections**, avec **168 scénarios et 384 exécutions pose/orientation**. La reprise des canons couvre cinq presets, 31 scénarios et 60 poses. La reprise Narin vérifie six contrôles effectifs et 12 poses ; son septième scénario enregistré, l’emprunt d’un masque entre deux presets, est non applicable dans une passe à un seul personnage. Cet emprunt a été testé lors de la passe complète historique. Les rapports indiquent leurs gels de catalogue respectifs ; les empreintes finales de cette reprise Narin restent celles du premier lot.

Toutes les captures sont conservées sans modification de pixels. Les images représentatives restent directement consultables ; les autres sont regroupées dans des archives ZIP avec un index des noms, tailles et SHA-256. Le [relevé visuel](../production/user-variants-series03/qa/runtime-visual-review.json) distingue les captures effectivement inspectées des contrôles automatiques.

Ces vérifications historiques utilisent Chromium 158 et des dépendances QA disponibles localement, avec React/ReactDOM 19.2.6 et Playwright Core 1.62.1 au lieu des versions 19.2.8 et 1.63.0 demandées par le projet. Elles ne constituent pas une exécution du build complet, de TypeScript sur toute l’application ou d’ESLint avec le lockfile exact. L’essai TypeScript partiel non qualifié n’est pas compté comme un contrôle réussi.

### Suivi CI historique de la PR initiale

La publication est disponible dans la [PR brouillon #265](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/265). Au premier commit publié, `e4cd38e0`, six workflows GitHub ont réussi et deux ont révélé des défauts de vérification, documentés dans le [relevé initial](../production/user-variants-series03/qa/ci-followup/github-initial.json). Le suivi corrige les deux causes :

- Le checkout réduit du contrôle de l’arsenal omettait les sources des trois nouvelles collections accessoires. Les chemins sont ajoutés au checkout et aux filtres de déclenchement. La reproduction avec Git passe de l’échec attendu dans 290 fichiers à un contrôle réussi dans 311 fichiers : **157 modèles et 176 PNG vérifiés**, avec **un nouveau cas de régression CI réussi**. Le [reçu Arsenal](../production/user-variants-series03/qa/ci-arsenal-sparse-recheck.json) conserve les deux exécutions et les empreintes inchangées des catalogues et du validateur.
- Le test PHG V182 cherchait une apostrophe littérale dans du JSX qui contient déjà l’entité `&apos;`. L’assertion accepte ces deux écritures en conservant la même exigence d’absence de modification du gameplay. La Forge et les archives ne changent pas. La suite complète réussit **11 cas sur 11** dans un snapshot isolé de 313 fichiers ; les [preuves PHG](../production/user-variants-series03/qa/ci-followup/phg-v182-receipt.json) restent séparées des 92 cas de la série 03.

Les [vérifications GitHub de la PR](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/265/checks) donnent l’état du dernier commit. Le succès d’un contrôle ciblé ne vaut pas exécution du build complet de l’application.

Voir [les commandes de reproduction et la structure des sources](../production/user-variants-series03/README.md), [la vérification des exports](../production/user-variants-series03/verification.json) et [les empreintes des comparatifs](../production/user-variants-series03/review/comparison-manifest.json).
