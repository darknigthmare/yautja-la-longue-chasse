# Recherche et réconciliation — jeux et comics

Date : 7 décembre 2026. Point de départ : catalogue de 157 modèles / 176 PNG. La recherche porte sur **49 candidats ciblés**, pas sur l'intégralité de la franchise.

## État du lot

| État | Candidats |
| --- | ---: |
| Bloqué par l'outil | 1 |
| Produit — fidélité à valider | 10 |
| Référence visuelle incomplète | 33 |
| Comparaison avec existant | 5 |

Les dix masters ont chacun leur PNG natif, leurs références et leur prompt dans `games-generated.json`, ainsi qu'une spécification de pièces dans `specs/`. Chaque pièce doit être découpée dans les pixels du même master sans changement d'échelle. La reconstruction exacte des pixels est vérifiée par le compilateur du projet ; elle ne certifie pas les proportions d'un accessoire original. **Aucune fidélité canonique 1:1 n'est certifiée.**

## Réconciliation de chaque candidat

Les références du développeur, de l'éditeur, du fabricant et les manuels originaux établissent les identités/mécaniques. Les captures du jeu postées par des joueurs sont explicitement distinguées des documents officiels. Les chiffres d'équilibrage de commentaires de joueurs ne sont pas repris.

| ID | État | Référence d'identité | Motif restant / limite |
| --- | --- | --- | --- |
| `oni-chain-whip-phg` | Bloqué par l'outil | [phg-oni](https://forum.predator.illfonic.com/t/oni-predator-is-here/36985) | L'image officielle et cinq captures PS Store montrent seulement le fouet rangé. Une tentative de génération de cet état a été rejetée par le système automatique (violence, input). Aucun PNG produit; pas de contournement. Chaîne déployée, nombre de segments et liaisons restent aussi non documentés. |
| `jotun-shock-gauntlet-phg` | Produit — fidélité à valider | [phg-jotun](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412) | Single source view is three-quarter, wrist/back surfaces are hidden Side-profile dish and cuff dimensions inferred, not physically measured Animation pivot/stem separation is a proposed game adaptation, not confirmed mechanical blueprint |
| `father-yautja-sword-phg` | Produit — fidélité à valider | [phg-father](https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649) | Grip previously obscured by character hand True orthographic side and scale are inferred from one official three-quarter view |
| `exalted-dual-swords-phg` | Produit — fidélité à valider | [phg-exalted](https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265) | Grip obscured by hand in reference Second sword shape/symmetry not shown; runtime duplication is adaptation until visually verified True orthographic projection and scale inferred |
| `anubis-eye-of-ra-phg` | Produit — fidélité à valider | [phg-anubis](https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078) | Single official oblique held-weapon view Grip and rear contours partly obscured; exact physical size not available |
| `gladiator-trident-phg` | Produit — fidélité à valider | [phg-gladiator](https://forum.predator.illfonic.com/t/gladiator-predator-is-here/34743) | Orthographic reprojection and exact relative shaft lengths inferred from official three-quarter full view Small shaft area behind hand restored from adjacent visible rods; reverse face not observed |
| `witch-scout-drone-phg` | Produit — fidélité à valider | [phg-witch](https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352) | Broad-face orthographic candidate is projected from official front-three-quarter view rather than inventing a hidden aerodynamic side profile Unseen body thickness and reverse geometry not certified; no weapon barrel or laser point assigned |
| `cleopatra-ancient-disc-phg` | Produit — fidélité à valider | [phg-cleopatra](https://blog.playstation.com/2021/08/31/become-the-fearsome-cleopatra-with-this-months-new-additions-to-predator-hunting-grounds/) | Reprojected circular broad-face view from three-quarter official screenshot Exact tooth positions and proportions require comparison/approval; no unseen reverse face certified |
| `war-club-phg` | Produit — fidélité à valider | [phg-warclub](https://forum.predator.illfonic.com/t/patch-notes-1-13/11296) | Official game model shown in a user-posted screenshot on official forum, not an official model sheet True orthographic side inferred from menu three-quarter view; hidden mechanism and reverse face not observed |
| `elder-sword-phg` | Référence visuelle incomplète | [phg-elder](https://forum.predator.illfonic.com/t/patch-notes-1-08/8038) | Artiste du modèle identifié, mais galerie ArtStation inaccessible au téléchargement. Capture menu consultée ne montre qu'une icône. Un rendu entier à faible définition a été trouvé sur un site de presse; provenance de ce rendu vers l'artiste/éditeur et détails fins restent à valider avant production. |
| `wrist-launcher-city-phg` | Référence visuelle incomplète | [phg-dlc](https://predator.illfonic.com/) | Existence du lanceur PHG City Hunter confirmée par le développeur; aucune vue complète isolant la bouche, l'affût et la coque n'a été validée. Icône blanche de jeu insuffisante. Ne pas substituer automatiquement le gantelet du film. |
| `plasmacaster-hunter-phg` | Référence visuelle incomplète | [phg-core](https://predator.illfonic.com/the-predator/) | Visuel officiel de tir flou et frontal; autre visuel montre le canon de face, support derrière l'épaule. Profil complet canon + bras + socle non établi. Icône silhouette blanche ne fournit pas les détails manquants. |
| `wristblades-hunter-phg` | Référence visuelle incomplète | [phg-core](https://predator.illfonic.com/the-predator/) | Vue officielle complète du personnage consultée, gantelet visible mais deux lames partiellement superposées et surface interne invisible. Paire exacte à échelle commune et profil de boîtier nécessitent une vue complémentaire. |
| `smart-disc-phg` | Produit — fidélité à valider | [phg-core](https://predator.illfonic.com/the-predator/) | Official complete game disc shown in perspective. Orthographic reprojection and face details are generated interpretations, not a certified model extraction. No hidden reverse face or internal steering mechanism is depicted. |
| `combistick-phg` | Référence visuelle incomplète | [phg-core](https://predator.illfonic.com/the-predator/) | Visuel officiel coupe les deux extrémités de la lance et masque le centre par la main. Icône de silhouette inspectée ne remplace pas un modèle détaillé complet. |
| `samurai-katana-phg` | Produit — fidélité à valider | [phg-samurai](https://store.playstation.com/en-us/product/UP9000-CUSA15400_00-PHGD02PDLC000000) | Full extended silhouette observed. Menu's in-game description confirms retractability and temporary bleeding; closed state and internal mechanism unseen. Orthographic rotation/projection, surface finish and fine details are generated interpretations, not a certified model extraction. Blade separated at visible housing junction; no speculative telescopic subsegments. |
| `alpha-sickle-phg` | Comparaison avec existant | [phg-warclub](https://forum.predator.illfonic.com/t/patch-notes-1-13/11296) | Faucille PHG et crochet Alpha NECA : identité visuelle commune plausible, comparaison détaillée non achevée. Conserver les références distinctes; aucune fusion ni duplication automatique. |
| `crossbolt-gun-phg` | Comparaison avec existant | [phg-feral](https://forum.predator.illfonic.com/t/patch-notes-3-1-0/34699) | Modèle NECA Feral déjà présent. La variante PHG doit être comparée face par face avant d'ajouter un second modèle; différences de gameplay ne prouvent pas différences de géométrie. |
| `feral-shield-phg` | Comparaison avec existant | [phg-feral](https://forum.predator.illfonic.com/t/patch-notes-3-1-0/34699) | Bouclier Feral déjà disponible dans le catalogue et promu en arme autonome par le lot courant; correspondance exacte modèle PHG/film/NECA non certifiée. |
| `feral-spear-phg` | Comparaison avec existant | [phg-feral](https://forum.predator.illfonic.com/t/patch-notes-3-1-0/34699) | Combistick Feral déjà présent en état replié et demi-lame séparée. Vue complète déployée et comparaison PHG encore nécessaires, ne pas qualifier cette ligne comme déjà entièrement produite. |
| `scarface-glaive` | Référence visuelle incomplète | [concrete-jungle-manual](https://oldgamesdownload.com/wp-content/uploads/manuals/predator-concrete-jungle_xbox_manual_en_6td.pdf) | Glaive identifié dans le manuel et le cabinet du jeu; trois silhouettes/tier styles visibles dans une capture 576×371. Taille trop faible pour établir détails, jonctions et dénomination précise de chaque tier. |
| `scarface-combistick` | Référence visuelle incomplète | [concrete-jungle-manual](https://oldgamesdownload.com/wp-content/uploads/manuals/predator-concrete-jungle_xbox_manual_en_6td.pdf) | Trois lances et leurs pointes figurent dans le cabinet 576×371; résolution et détails de rétraction insuffisants pour des profils fidèles distincts. |
| `scarface-wristblades` | Référence visuelle incomplète | [concrete-jungle-manual](https://oldgamesdownload.com/wp-content/uploads/manuals/predator-concrete-jungle_xbox_manual_en_6td.pdf) | Trois paires/tier styles paraissent dans le cabinet 576×371. Gantelet, glissières et largeur relative des lames ne sont pas documentés dans cette vue. |
| `scarface-plasmacaster` | Référence visuelle incomplète | [concrete-jungle-manual](https://oldgamesdownload.com/wp-content/uploads/manuals/predator-concrete-jungle_xbox_manual_en_6td.pdf) | Canons de plusieurs tiers visibles en petites vignettes dans le cabinet du jeu; bras support et socle manquent. Ne pas recopier une forme de film à leur place. |
| `scarface-smart-disc` | Référence visuelle incomplète | [concrete-jungle-manual](https://oldgamesdownload.com/wp-content/uploads/manuals/predator-concrete-jungle_xbox_manual_en_6td.pdf) | Trois disques de formes différentes visibles dans le cabinet du jeu; nomination par tier et fins détails de poignée/lames trop petits pour génération fidèle. |
| `avp2000-wristblades` | Référence visuelle incomplète | [avp2000-manual](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3730/manuals/Aliens%20Versus%20Predator%20Classic%202000%20Manual.pdf?t=1579791217) | Le manuel original confirme identité et fonctionnement de cette arme. Aucune référence visuelle complète du modèle du jeu n'a été validée dans cette recherche; le texte du manuel ne suffit pas à reconstruire les surfaces/parties cachées. |
| `avp2000-plasma-pistol` | Référence visuelle incomplète | [avp2000-manual](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3730/manuals/Aliens%20Versus%20Predator%20Classic%202000%20Manual.pdf?t=1579791217) | Le manuel original confirme identité et fonctionnement de cette arme. Aucune référence visuelle complète du modèle du jeu n'a été validée dans cette recherche; le texte du manuel ne suffit pas à reconstruire les surfaces/parties cachées. |
| `avp2000-speargun` | Référence visuelle incomplète | [avp2000-manual](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3730/manuals/Aliens%20Versus%20Predator%20Classic%202000%20Manual.pdf?t=1579791217) | Le manuel original confirme identité et fonctionnement de cette arme. Aucune référence visuelle complète du modèle du jeu n'a été validée dans cette recherche; le texte du manuel ne suffit pas à reconstruire les surfaces/parties cachées. |
| `avp2000-plasmacaster` | Référence visuelle incomplète | [avp2000-manual](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3730/manuals/Aliens%20Versus%20Predator%20Classic%202000%20Manual.pdf?t=1579791217) | Le manuel original confirme identité et fonctionnement de cette arme. Aucune référence visuelle complète du modèle du jeu n'a été validée dans cette recherche; le texte du manuel ne suffit pas à reconstruire les surfaces/parties cachées. |
| `avp2000-smart-disc` | Référence visuelle incomplète | [avp2000-manual](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3730/manuals/Aliens%20Versus%20Predator%20Classic%202000%20Manual.pdf?t=1579791217) | Le manuel original confirme identité et fonctionnement de cette arme. Aucune référence visuelle complète du modèle du jeu n'a été validée dans cette recherche; le texte du manuel ne suffit pas à reconstruire les surfaces/parties cachées. |
| `avp2-wristblades` | Référence visuelle incomplète | [avp2-manual](https://manuals.plus/m/80b7f8b338cc0a93dfd1de5b751b4d6e271e91eed31f934119d52710179952f2) | Manuel original consulté pour ses deux modes et contraintes. Vue complète du modèle AVP2, états mobiles et jonctions non obtenus; ne pas mélanger avec AVP Classic ou AVP2010. |
| `avp2-combistick` | Référence visuelle incomplète | [avp2-manual](https://manuals.plus/m/80b7f8b338cc0a93dfd1de5b751b4d6e271e91eed31f934119d52710179952f2) | Manuel original consulté pour ses deux modes et contraintes. Vue complète du modèle AVP2, états mobiles et jonctions non obtenus; ne pas mélanger avec AVP Classic ou AVP2010. |
| `avp2-plasma-pistol` | Référence visuelle incomplète | [avp2-manual](https://manuals.plus/m/80b7f8b338cc0a93dfd1de5b751b4d6e271e91eed31f934119d52710179952f2) | Manuel original consulté pour ses deux modes et contraintes. Vue complète du modèle AVP2, états mobiles et jonctions non obtenus; ne pas mélanger avec AVP Classic ou AVP2010. |
| `avp2-speargun` | Référence visuelle incomplète | [avp2-manual](https://manuals.plus/m/80b7f8b338cc0a93dfd1de5b751b4d6e271e91eed31f934119d52710179952f2) | Manuel original consulté pour ses deux modes et contraintes. Vue complète du modèle AVP2, états mobiles et jonctions non obtenus; ne pas mélanger avec AVP Classic ou AVP2010. |
| `avp2-plasmacaster` | Référence visuelle incomplète | [avp2-manual](https://manuals.plus/m/80b7f8b338cc0a93dfd1de5b751b4d6e271e91eed31f934119d52710179952f2) | Manuel original consulté pour ses deux modes et contraintes. Vue complète du modèle AVP2, états mobiles et jonctions non obtenus; ne pas mélanger avec AVP Classic ou AVP2010. |
| `avp2-smart-disc` | Référence visuelle incomplète | [avp2-manual](https://manuals.plus/m/80b7f8b338cc0a93dfd1de5b751b4d6e271e91eed31f934119d52710179952f2) | Manuel original consulté pour ses deux modes et contraintes. Vue complète du modèle AVP2, états mobiles et jonctions non obtenus; ne pas mélanger avec AVP Classic ou AVP2010. |
| `avp2-netgun` | Référence visuelle incomplète | [avp2-manual](https://manuals.plus/m/80b7f8b338cc0a93dfd1de5b751b4d6e271e91eed31f934119d52710179952f2) | Manuel original consulté pour ses deux modes et contraintes. Vue complète du modèle AVP2, états mobiles et jonctions non obtenus; ne pas mélanger avec AVP Classic ou AVP2010. |
| `avp2-remote-bomb` | Référence visuelle incomplète | [avp2-manual](https://manuals.plus/m/80b7f8b338cc0a93dfd1de5b751b4d6e271e91eed31f934119d52710179952f2) | Bombe répertoriée dans les commandes du manuel; comportement précis, distinction jeu de base/extension et modèle complet restent à vérifier. Pas d'art généré sur le seul nom. |
| `avp2010-wristblades` | Référence visuelle incomplète | [avp2010-manual](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/10680/manuals/AVP_G4W_MG_UK_DD.pdf?t=1603127038) | Identité et usage confirmés par le manuel Sega original. Vue complète du modèle final, faces latérales et articulation non obtenues; ne pas substituer le modèle de film ou celui d'un autre jeu. |
| `avp2010-plasmacaster` | Référence visuelle incomplète | [avp2010-manual](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/10680/manuals/AVP_G4W_MG_UK_DD.pdf?t=1603127038) | Identité et usage confirmés par le manuel Sega original. Vue complète du modèle final, faces latérales et articulation non obtenues; ne pas substituer le modèle de film ou celui d'un autre jeu. |
| `avp2010-combistick` | Référence visuelle incomplète | [avp2010-manual](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/10680/manuals/AVP_G4W_MG_UK_DD.pdf?t=1603127038) | Identité et usage confirmés par le manuel Sega original. Vue complète du modèle final, faces latérales et articulation non obtenues; ne pas substituer le modèle de film ou celui d'un autre jeu. |
| `avp2010-proximity-mine` | Référence visuelle incomplète | [avp2010-manual](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/10680/manuals/AVP_G4W_MG_UK_DD.pdf?t=1603127038) | Identité et usage confirmés par le manuel Sega original. Vue complète du modèle final, faces latérales et articulation non obtenues; ne pas substituer le modèle de film ou celui d'un autre jeu. |
| `avp2010-smart-disc` | Référence visuelle incomplète | [avp2010-manual](https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/10680/manuals/AVP_G4W_MG_UK_DD.pdf?t=1603127038) | Identité et usage confirmés par le manuel Sega original. Vue complète du modèle final, faces latérales et articulation non obtenues; ne pas substituer le modèle de film ou celui d'un autre jeu. |
| `extinction-plasma-scythe` | Référence visuelle incomplète | [extinction-manual-fr](https://db.hfsplay.fr/files/2019/09/19/Aliens_Versus_Predator_-_Extinction_001_kgcGTen.pdf) | Arme/unité et amélioration attestées dans le manuel original. Le manuel ne fournit pas une vue de fabrication isolée assez détaillée; modèle de base et version améliorée doivent être distingués avec vues du jeu avant sprites. |
| `extinction-killscreen` | Référence visuelle incomplète | [extinction-manual-fr](https://db.hfsplay.fr/files/2019/09/19/Aliens_Versus_Predator_-_Extinction_001_kgcGTen.pdf) | Arme/unité et amélioration attestées dans le manuel original. Le manuel ne fournit pas une vue de fabrication isolée assez détaillée; modèle de base et version améliorée doivent être distingués avec vues du jeu avant sprites. |
| `extinction-hydra-launcher` | Référence visuelle incomplète | [extinction-manual-fr](https://db.hfsplay.fr/files/2019/09/19/Aliens_Versus_Predator_-_Extinction_001_kgcGTen.pdf) | Arme/unité et amélioration attestées dans le manuel original. Le manuel ne fournit pas une vue de fabrication isolée assez détaillée; modèle de base et version améliorée doivent être distingués avec vues du jeu avant sprites. |
| `extinction-blazer` | Référence visuelle incomplète | [extinction-manual-fr](https://db.hfsplay.fr/files/2019/09/19/Aliens_Versus_Predator_-_Extinction_001_kgcGTen.pdf) | Arme/unité et amélioration attestées dans le manuel original. Le manuel ne fournit pas une vue de fabrication isolée assez détaillée; modèle de base et version améliorée doivent être distingués avec vues du jeu avant sprites. |
| `extinction-predgun` | Référence visuelle incomplète | [extinction-manual-fr](https://db.hfsplay.fr/files/2019/09/19/Aliens_Versus_Predator_-_Extinction_001_kgcGTen.pdf) | Arme/unité et amélioration attestées dans le manuel original. Le manuel ne fournit pas une vue de fabrication isolée assez détaillée; modèle de base et version améliorée doivent être distingués avec vues du jeu avant sprites. |
| `machiko-rifle-neca` | Comparaison avec existant | [comics-neca18](https://store.necaonline.com/blogs/news/shipping-this-week-predator-series-18-aliens-ultimate-warriors-chucky-body-knocker-and-ultimate-chucky-restock-1) | Fabricant confirme le fusil accessoire de Machiko; comparaison avec le fusil Broken Tusk existant non achevée. Pas de nouveau modèle anonyme ni identité partagée affirmée sans preuve. |

## Mécaniques documentées

| ID | Mécanique confirmée ou état de vérification |
| --- | --- |
| `oni-chain-whip-phg` | traction à distance et désorganisation; étourdissement confirmé |
| `jotun-shock-gauntlet-phg` | impulsion sonique et recul des cibles |
| `father-yautja-sword-phg` | tranchant chauffé au plasma |
| `exalted-dual-swords-phg` | frappes rapides; fente croisée imparable, récupération longue |
| `anubis-eye-of-ra-phg` | plasma concentré plus rapide/tendu, cadence et capacité moindres |
| `gladiator-trident-phg` | Maniement/portabilité améliorés, puissance de mêlée et lancer moindre; plusieurs tridents transportables (description officielle PS Store). |
| `witch-scout-drone-phg` | déploiement furtif puis impulsion marquant les proies |
| `cleopatra-ancient-disc-phg` | modèle visuel distinct du Smart Disc |
| `war-club-phg` | désorientation; dernier coup de combo imparable |
| `elder-sword-phg` | mêlée et combo |
| `wrist-launcher-city-phg` | lanceur distinct confirmé |
| `plasmacaster-hunter-phg` | tir plasma à longue portée |
| `wristblades-hunter-phg` | mêlée avec deux lames |
| `smart-disc-phg` | guidage multi-cible et retour |
| `combistick-phg` | mêlée et lancer, format repliable |
| `samurai-katana-phg` | Description intégrée au jeu : épée à un tranchant rétractable; attaques à deux mains et saignement temporaire. |
| `alpha-sickle-phg` | arme mêlée confirmée; modèle PHG distinct à comparer au crochet NECA |
| `crossbolt-gun-phg` | carreau guidé et pénétrant |
| `feral-shield-phg` | absorbe dégâts puis surcharge énergie |
| `feral-spear-phg` | combat à deux mains; extrémités barbelée et contondante |
| `scarface-glaive` | mêlée lourde confirmée |
| `scarface-combistick` | mêlée lourde confirmée |
| `scarface-wristblades` | déploiement/rétraction et mêlée légère |
| `scarface-plasmacaster` | arme consommant énergie |
| `scarface-smart-disc` | arme consommant énergie |
| `avp2000-wristblades` | coups légers ou chargés |
| `avp2000-plasma-pistol` | dégâts énergétiques, coût énergie |
| `avp2000-speargun` | projectile physique; empalement |
| `avp2000-plasmacaster` | charge stockable; acquisition liée à vision |
| `avp2000-smart-disc` | retour ou récupération, rappel énergétique |
| `avp2-wristblades` | mêlée légère et coup chargé |
| `avp2-combistick` | frappe horizontale ou verticale |
| `avp2-plasma-pistol` | tir direct ou salve courbe étourdissante |
| `avp2-speargun` | tir simple ou trois projectiles; récupération |
| `avp2-plasmacaster` | charge stockable et guidage par vision |
| `avp2-smart-disc` | guidage, rappel ou téléportation énergétique |
| `avp2-netgun` | capture renversante; filet découpable |
| `avp2-remote-bomb` | arme listée dans commandes; détail à vérifier |
| `avp2010-wristblades` | coups, garde, contre, exécution |
| `avp2010-plasmacaster` | tir rapide ou chargé précis |
| `avp2010-combistick` | lancer précis |
| `avp2010-proximity-mine` | piège consommant énergie |
| `avp2010-smart-disc` | frappe plusieurs cibles |
| `extinction-plasma-scythe` | attaque lourde de Vanguard |
| `extinction-killscreen` | interception de projectiles |
| `extinction-hydra-launcher` | salve guidée; amélioration multi-cible |
| `extinction-blazer` | attaque incendiaire; variante double |
| `extinction-predgun` | déploiement avant tir; mobilité hors tir |
| `machiko-rifle-neca` | accessoire confirmé; comparer au fusil Broken Tusk avant duplication |

Les comportements mis en œuvre dans La Longue Chasse sont un design de jeu propre au projet. Les valeurs d'équilibrage et les limites d'animation proposées ne sont pas des dimensions ou des statistiques canoniques.

## Sources visuelles de production

| Arme | Sources complètes et origine |
| --- | --- |
| `jotun-shock-gauntlet-phg` | [Source 1](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412) · [Source 2](https://forum.predator.illfonic.com/uploads/default/original/3X/b/b/bbe2ada00af2f753f9d9ffd8901ff8c734c81341.jpeg) |
| `father-yautja-sword-phg` | [Source 1](https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649) · [Source 2](https://forum.predator.illfonic.com/uploads/default/original/3X/5/a/5a2022a80e7eb95a77ffe33f4e1473c317b5fd93.jpeg) |
| `exalted-dual-swords-phg` | [Source 1](https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265) · [Source 2](https://forum.predator.illfonic.com/uploads/default/original/3X/6/9/69972c2add7580387c04a3dcb41f398ce0880efe.jpeg) |
| `anubis-eye-of-ra-phg` | [Source 1](https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078) · [Source 2](https://forum.predator.illfonic.com/uploads/default/original/3X/3/7/37673eba38c82af9576971c60256e32400f86b5a.jpeg) |
| `gladiator-trident-phg` | [Source 1](https://forum.predator.illfonic.com/t/gladiator-predator-is-here/34743) · [Source 2](https://store.playstation.com/en-gb/product/UP3095-PPSA24179_00-PHGDLCGLADIATOR1/) · [Source 3](https://image.api.playstation.com/vulcan/ap/rnd/202411/1517/eeca07cbf95c27e2c0b65cb8ce145224c6c3401ab5e8fea9.jpg) · [Source 4](https://image.api.playstation.com/vulcan/ap/rnd/202411/1517/b0abd926bdf056e0b1a3be66eac5585b6906aabe80b1d112.jpg) |
| `witch-scout-drone-phg` | [Source 1](https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352) · [Source 2](https://forum.predator.illfonic.com/uploads/default/original/3X/5/8/58a5f51d350d1406283d358c521a8dcce6278d1a.jpeg) |
| `cleopatra-ancient-disc-phg` | [Source 1](https://blog.playstation.com/2021/08/31/become-the-fearsome-cleopatra-with-this-months-new-additions-to-predator-hunting-grounds/) · [Source 2](https://live.staticflickr.com/65535/51412748956_1769c7c2d5_b.jpg) |
| `war-club-phg` | [Source 1](https://forum.predator.illfonic.com/t/patch-notes-1-13/11296) · [Source 2](https://forum.predator.illfonic.com/t/hook-is-still-lock-for-me/25552) · [Source 3](https://forum.predator.illfonic.com/uploads/default/original/3X/1/8/1882961560baf1624afc73d89f26baa388068229.jpeg) |
| `smart-disc-phg` | [Source 1](https://predator.illfonic.com/the-predator/) · [Source 2](https://a.storyblok.com/f/115795/1600x900/a18bbefc57/pred-smart-disc.png) |
| `samurai-katana-phg` | [Source 1](https://predator.illfonic.com/) · [Source 2](https://store.playstation.com/en-us/product/UP9000-CUSA15400_00-PHGD02PDLC000000) · [Source 3](https://forum.predator.illfonic.com/t/samurai-predator-dlc/11298) · [Source 4](https://forum.predator.illfonic.com/uploads/default/original/2X/3/3d439543844c658a3095bf5d0d314075fc155a56.jpeg) |

War Club et Katana utilisent des captures réelles des menus du jeu publiées par des joueurs sur le forum officiel. Leurs identités sont recoupées avec les annonces du développeur/éditeur. Le Smart Disc et le disque Cleopatra utilisent des images promotionnelles officielles. Les autres masters PHG s'appuient sur les illustrations officielles des DLC ; les zones occultées et la projection orthographique sont des reconstructions signalées.

## Blocage Oni

Le fouet est documenté sous sa forme rangée sur l'image « Oni Chain 1 » et dans les cinq vues du PS Store inspectées. La chaîne déployée n'y est pas visible. Une génération de l'état rangé a été refusée par le système automatique de l'outil imagegen : `moderation_blocked`, HTTP 400, étape `input`, catégorie `violence`, requête `6edd3ff6-bd32-425a-a2b4-2eba79d51613`. Aucun fichier n'a été produit, aucune nouvelle tentative de contournement n'a été lancée. Ce blocage technique reste distinct du manque de référence pour l'état déployé.

## Réutilisations à comparer

| Candidat | Modèle existant rapproché | Statut |
| --- | --- | --- |
| `alpha-sickle-phg` | `alpha-hook` | Correspondance à vérifier ; pas de fusion automatique. |
| `crossbolt-gun-phg` | `feral-spear-gun-neca` | Correspondance à vérifier ; pas de fusion automatique. |
| `feral-shield-phg` | `feral-wrist-shield` | Correspondance à vérifier ; pas de fusion automatique. |
| `feral-spear-phg` | `feral-combistick` | Correspondance à vérifier ; pas de fusion automatique. |
| `machiko-rifle-neca` | `broken-tusk-rifle-neca` | Correspondance à vérifier ; pas de fusion automatique. |

Le Feral Combistick existant comprend un état replié et une demi-lame séparée. Ce rapprochement ne remplit donc pas à lui seul la demande d'une vue complète déployée et de toutes les parties à échelle commune.

## Couverture encore à rechercher

- Concrete Jungle ritual/clan weapon upgrade visual variants: per-tier original gameplay reference needed
- Concrete Jungle sonic trap, fire bomb, pulse mine, plasma mine: locate original manual/game visuals before canonical art
- AVP Primal Hunt, Extinction spear-master/plasma-glaive/disc upgrades, 1994 Capcom arcade Hunter/Warrior, Atari Jaguar, AVP Evolution, AVP PSP Requiem: dedicated source/art audit outstanding
- PHG every class-specific cannon, support arm, gauntlet and wristblade: individual visual comparison outstanding
- Dark Horse back-catalogue and Marvel Predator crossovers: issue/page visual audit outstanding
- Marvel vibranium arsenal confirmed by publisher catalogue, but individual weapon shapes and mechanisms need issue/page references; do not generate a generic vibranium skin and claim fidelity.
- Killer of Killers: official film page confirms release/identity; Farzad's artist page explicitly describes early exploratory alternatives. Such concepts must not be labelled final film designs. Jotun/Oni PHG adaptations retain separate provenance from on-screen versions.
- Published UI icons from the community FairYautja/HG source were inspected: white silhouettes rather than detailed production renders, inadequate for canonical surface reconstruction.

## Pistes documentées mais non produites

- [Elder Sword — artiste du modèle](https://musaabalazawi.artstation.com/projects/e0OBaG) : galerie inaccessible au téléchargement dans cette session. Une [image de presse en basse définition](https://cdn.tgdd.vn/GameApp/268885/vu-khi-800x450.jpg) montre l'épée entière, mais sa provenance et les détails fins ne sont pas encore validés.
- [Concrete Jungle — cabinet du jeu](https://forum.predator.illfonic.com/uploads/default/original/2X/0/0760c5a7e5eaa1552fdb57560f8cfbff6859b57a.jpeg) : plusieurs styles visibles sur une seule capture de 576×371. Il faut nommer et documenter chaque tier avec des vues plus grandes. L'autre image consultée dans ce fil était un mème et a été exclue.
- [Killer of Killers — film officiel](https://www.20thcenturystudios.com/movies/predator-killer-of-killers) et [Farzad Varahramyan — conception](https://farzadart.com/killerofkillers/) : l'artiste explique travailler sur des explorations précoces et des alternatives qui peuvent différer du résultat final. Ces dessins ne sont pas utilisés pour affirmer une fidélité au film.
- [Icônes de jeu publiées par la communauté](https://github.com/FairYautja/HG) : les fichiers consultés sont des silhouettes blanches. Ils aident à l'identification, pas à reconstruire fidèlement les surfaces et mécanismes.

## Fichiers et limites

`games-comics.json` contient pour chacune des 49 lignes : statut, source(s), raison du maintien en attente ou chemin du master et de sa spec. Les statuts ne sont pas des déclarations d'exhaustivité. Les armes partageant un gameplay, comme Hook/War Club et Cleopatra/Smart Disc, conservent leurs identités visuelles. Les personnages/classes ne génèrent pas automatiquement une variante distincte de canon, bras, gantelet ou lames sans comparaison visuelle.
