# Continuation B — références visuelles du camp

**Date : 6 décembre 2026 · DLC v0.4.0 · 8 PNG natifs nouveaux.**

Ce lot prépare les décors et accessoires de la reconnaissance puis de l’assaut du camp. Les huit sorties natives ont été inspectées visuellement, copiées sans modification de pixels et accompagnées d’un JSON de provenance. Il contient **sept sprites avec alpha** et **un fond opaque**. Les ancres ci-dessous constituent le contrat transmis au raccord runtime ; ce document ne remplace pas le rapport d’intégration du lot global.

Aucune validation artistique humaine ni certification 1:1 au film n’est acquise. Les silhouettes visibles, matières et couleurs reposent sur les captures ; les parties cachées et les adaptations à la vue latérale restent explicitement reconstruites.

## Ressources livrées

| Ressource | Dimensions natives | Canal / alpha | Boîte visible α > 16 (x, y, largeur, hauteur) | Captures données au générateur |
|---|---:|---|---|---|
| [camp-watchpost](../assets/camp-watchpost.png) | 1713 × 918 | RGBA 0–255 | 85, 135, 1530, 701 | 120, 170 |
| [camp-footbridge](../assets/camp-footbridge.png) | 2067 × 761 | RGBA 0–255 | 62, 108, 1947, 587 | 147, 175, 141 |
| [camp-rest-hut-background](../assets/camp-rest-hut-background.png) | 1672 × 941 | RGB opaque | 0, 0, 1672, 941 | 121, 141 |
| [camp-supply-sacks](../assets/camp-supply-sacks.png) | 1774 × 887 | RGBA 0–255 | 248, 119, 1279, 682 | 123 |
| [camp-woven-basket](../assets/camp-woven-basket.png) | 1536 × 1024 | RGBA 0–254 | 132, 105, 1256, 867 | 173 |
| [camp-earthenware-jug](../assets/camp-earthenware-jug.png) | 1199 × 1312 | RGBA 0–255 | 179, 126, 833, 1082 | 141 |
| [camp-fire-smoke](../assets/camp-fire-smoke.png) | 1024 × 1536 | RGBA 0–254 | 143, 129, 721, 1295 | 145, 170 |
| [camp-wood-debris](../assets/camp-wood-debris.png) | 2172 × 724 | RGBA 0–255 | 89, 209, 2000, 382 | 190, 147 |

## Références et décisions de forme

Les captures **120 et 170** montrent un poste bas ceint de sacs de sable avec un soubassement tressé/maçonné. Elles ne justifient pas une grande tour sur pilotis. `camp-watchpost` conserve cette silhouette ; les fondations et plusieurs faces sont reconstruites. Le même poste peut servir de référence commune aux concepts de poste de guet et de bunker, sans prétendre qu’il s’agit de deux bâtiments distincts.

Les captures **147, 175 et 141** montrent des platelages, circulations en bois et rambardes du camp. Elles ne livrent pas un pont complet sous une vue latérale exploitable. `camp-footbridge` est donc un module de charpente reconstruit, clairement séparé du tronc `log-bridge` déjà présent.

Les captures **121 et 141** montrent une salle commune sous un toit de palmes, avec table, claies et poteaux. `camp-rest-hut-background` reprend cette fonction et garde la table libre pour recevoir la jarre séparément. Aucune couchette n’est attestée : le concept de baraquement reste une relation approximative s’il est associé à ce fond.

Le plan **123** atteste les sacs pâles à l’extérieur. Le plan **173** atteste une grande corbeille rectangulaire tressée ; l’inspection du plan **125** confirme aussi la présence de paniers rectangulaires près des sacs, mais ce dernier n’a pas été donné au générateur. Le plan **141** fournit la jarre brune, sans anse évidente. Les contenus de ces récipients restent inconnus.

Les plans **145 et 170** guident la couleur des flammes et de la fumée. Les plans **190 et 147** guident les débris de rambarde et platelage. Les deux ressources sont séparées pour que leur présence dépende de l’état du camp. Le feu/fumée reste une seule image statique.

## Points de raccord transmis au runtime

| Ressource | Point proposé en pixels natifs | Usage / limite |
|---|---|---|
| `camp-watchpost` | (850.0, 836) | Bas-centre de la silhouette α > 16. |
| `camp-footbridge` | (1035.5, 695) | Bas des supports ; ligne de marche distincte proposée de (100,405) à (1975,405), dessus du platelage y355–443. Aucune rampe aux extrémités. |
| `camp-rest-hut-background` | (1221, 495) | Pied de la jarre sur la table ; point normalisé (0,73 ; 0,526), à transformer avec le cadrage du fond. |
| `camp-supply-sacks` | (887.5, 801) | Bas-centre de la silhouette α > 16. |
| `camp-woven-basket` | (760.0, 972) | Bas-centre de la silhouette α > 16. |
| `camp-earthenware-jug` | (595.5, 1208) | Bas-centre de la silhouette α > 16. |
| `camp-fire-smoke` | (504, 1408) | Base visuelle des flammes ; bbox alpha finit à y1424. Présence après dommage, en gardant les personnages lisibles. |
| `camp-wood-debris` | (1089.0, 591) | Bas-centre de la silhouette α > 16. |

La surface de la table occupe approximativement le quadrilatère natif `(770,465), (1473,465), (1607,517), (829,524)` dans le fond de 1672 × 941. Ces mesures décrivent l’image générée ; elles ne sont pas des dimensions physiques du tournage. La passerelle doit être raccordée à sa hauteur de platelage si elle est traversée, ou placée dans un plan de décor distinct.

## Réutilisation des ressources existantes

| Concept | Décision |
|---|---|
| `fuel_can` | Conserver le tambour métallique existant. Le plan123 ne prouve ni un jerrycan distinct ni son contenu : ne pas déclarer une couverture exacte de fuel_can. |
| `ammo_boxes` | Conserver les caisses en bois existantes du plan185. Le plan173 montre aussi des caisses de stockage, mais ne permet pas de certifier leur contenu ni de transformer leur intitulé en munitions. |
| `guard_bunker / wood_watchpost` | Une ressource commune de poste bas peut représenter les formes visibles120/170. Ne pas inventer une deuxième fortification ni une haute tour sur pilotis pour remplir deux concepts. |
| `camp_barracks_interior` | L’office existant et la salle commune121/141 sont deux compositions distinctes. La nouvelle salle commune ne prouve pas un dortoir ou des couchettes. |
| `camp_footbridge / wood_bridge` | Le tronc de franchissement existant n’est pas le platelage en planches et rambardes du camp. Le nouveau module reste une reconstruction partielle de charpentes visibles, sans pont entier attesté. |
| `hut / damaged hut / sandbags / palm screen / pump / satchel` | Réutiliser les ressources déjà présentes ; aucune nouvelle génération redondante de ces objets. |

## Provenance et vérification des fichiers

Chaque [JSON de provenance](../art-source/) contient le prompt exact, le nom du résultat natif, son SHA-256, les références film avec leur SHA-256, le guide visuel réutilisé, les limites et les mesures de canal alpha. Les huit empreintes des fichiers copiés correspondent aux sorties originales du générateur. Aucun recadrage, changement de taille, dessin par script, suppression de fond ou nettoyage raster n’a été appliqué.

Les sept silhouettes au seuil **alpha > 16** gardent une marge. Des valeurs alpha très faibles atteignent parfois les bords du canevas ; elles sont conservées. Le panier et le feu/fumée possèdent un alpha maximal de **254**. Leur RGB peut contenir des couleurs dans des pixels d’alpha nul : ces couleurs ne forment pas un fond opaque lors d’un rendu qui respecte l’alpha. Le fond intérieur est **RGB opaque**, plein cadre par conception.

La vérification de ce lot porte sur les références inspectées, les fichiers natifs et les propositions d’ancrage. L’intégration du manifeste, les comportements du jeu, le cadrage réel dans le navigateur et la nouvelle couverture de scènes relèvent des contrôles du lot global.

## Captures inspectées

31 captures ont été inspectées visuellement ; 10 ont été fournies aux générations. Les JPG du film restent en cache de travail et ne sont pas distribués dans le dépôt. Les empreintes et observations détaillées sont conservées dans [le relevé JSON](VISUAL_REFERENCE_CAMP_20261206B.json).

| Capture | Observation utile |
|---|---|
| [115](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-115.jpg) | Équipe en reconnaissance dans le feuillage derrière une maçonnerie ; pas de structure entière isolable. |
| [120](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-120.jpg) | Poste bas rectangulaire ceint de sacs de sable, avec soubassement sombre tressé/maçonné ; fondations partiellement cachées. |
| [121](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-121.jpg) | Hutte collective ouverte, hommes autour d’une table, poteaux de bambou, claies et chaume ; aucune couchette visible. |
| [123](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-123.jpg) | Façade de hutte, sacs pâles empilés et tambour métallique ; les objets et la charpente sont partiellement masqués. |
| [124](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-124.jpg) | Gros plan de Dutch aux jumelles ; aucun nouveau mobilier du camp isolable. |
| [125](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-125.jpg) | Sacs clairs et paniers rectangulaires à l’extérieur de la hutte, derrière et à côté des personnages ; référence inspectée sans être donnée au générateur. |
| [126](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-126.jpg) | Dutch derrière un tronc ; aucun nouvel élément du camp clairement isolé. |
| [128](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-128.jpg) | Sentinelle derrière des sacs de sable, arme au premier plan ; aucune preuve de carburant ni de munitions contenues dans une caisse. |
| [130](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-130.jpg) | Vue rapprochée du parapet en sacs de sable du poste ; grande partie du soubassement hors champ. |
| [131](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-131.jpg) | Véhicule au premier plan et hutte collective ouverte en arrière-plan ; feu déjà visible dans la cour. |
| [135](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-135.jpg) | Sacoche verte manipulée sur le véhicule ; elle ne permet pas de confirmer un jerrycan ou une caisse à munitions. |
| [137](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-137.jpg) | Véhicule et planches latérales de sa benne ; pas une passerelle du camp. |
| [139](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-139.jpg) | Guerrillero et véhicule ; garde visible mais pas de nouveau bunker distinct. |
| [140](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-140.jpg) | Blain au milieu des palmes ; aucun nouveau mobilier isolable. |
| [141](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-141.jpg) | Table commune, jarre brune à panse ronde, claies/palmes et ouverture sur le camp ; supports de table et bas de jarre masqués en partie. |
| [142](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-142.jpg) | Dutch au pied d’un arbre ; pas de nouvel objet de stockage. |
| [145](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-145.jpg) | Incendie et fumée auprès d’une hutte ; plusieurs parties de la structure restent occultées. |
| [147](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-147.jpg) | Plateforme/balcon de bois et rambardes du camp avec incendie au-dessus ; vue oblique partiellement cachée. |
| [148](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-148.jpg) | Personnage près d’un palmier ; fumée en arrière-plan, aucun nouveau groupe de débris au sol identifiable. |
| [149](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-149.jpg) | Dutch près d’un palmier ; aucun nouvel objet spécifique. |
| [150](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-150.jpg) | Hutte en feu derrière des combattants ; couleur et matière d’incendie, sans objet complet isolé. |
| [155](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-155.jpg) | Flammes hautes derrière Blain et les palmes ; formes masquées par le premier plan. |
| [160](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-160.jpg) | Cockpit avec incendie à l’extérieur ; laissé au périmètre hélicoptère/équipage. |
| [165](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-165.jpg) | Contre-plongée pendant l’explosion ; aucun nouveau prop complet plus précisément attesté. |
| [170](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-170.jpg) | Poste bas à sacs de sable dans l’explosion ; cohérent avec le poste 120, sans preuve d’un second bunker distinct. |
| [173](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-173.jpg) | Entrepôt couvert : grande corbeille rectangulaire tressée au premier plan, caisses empilées à droite ; leur contenu et leur matière exacte ne sont pas certifiés à cette résolution. |
| [175](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-175.jpg) | Circulation étroite et planches derrière un personnage, près de la hutte ; topologie complète hors champ. |
| [176](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-176.jpg) | Gros plan de Dutch ; aucun nouveau prop. |
| [180](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-180.jpg) | Écran de palmes et cloison existants, déjà représentés par camp-palm-screen. |
| [189](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-189.jpg) | Personnages devant une paroi pendant l’assaut ; pas d’objet de stockage supplémentaire. |
| [190](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-190.jpg) | Rambarde de branches/bambou rompue au-dessus des rochers et explosion en haut du cadre ; organisation du tas au sol non visible. |

## Limites maintenues

- Les références sont des images fixes, souvent partielles. Les faces occultées, vues latérales et compositions dégagées sont des reconstructions pour le jeu.
- Aucun asset de ce lot n’est validé humainement ni certifié 1:1 au film. La conformité technique de copie et d’alpha n’équivaut pas à une validation artistique.
- Sept images possèdent un canal alpha réel ; les très faibles franges natives peuvent atteindre le canevas. Toutes leurs silhouettes au seuil alpha>16 gardent une marge. Les PNG originaux restent inchangés.
- Le fond est RGB opaque plein cadre. Le panier et le feu/fumée culminent à alpha254 ; ils restent très légèrement translucides même au cœur.
- Le feu/fumée est une seule image statique. Aucun cycle d’animation complet de fumée, effondrement, destruction ou changement d’état n’est livré par ces PNG.
- La passerelle est un module reconstruit de platelage et rambarde ; les extrémités, supports et longueur ne sont pas un relevé de pont entier du film.
- Les contenus des sacs, paniers, tambours et caisses ne sont pas certifiés. Fuel_can et ammo_boxes ne doivent pas être marqués exacts sur cette seule base.
- La présence d’une salle commune ne prouve pas des baraquements de couchage.
- Les blocages de génération déjà consignés ailleurs sont conservés ; ce lot ne réessaie ni arc, ni Claymore, ni masque précédemment bloqués.

Documents historiques préservés : ce rapport ne réécrit pas les constats de la continuation précédente. Les drapeaux `humanValidated`, `human_artistic_validation` et `canonical_1_to_1_validated` restent tous à `false`.
