# ClanWars V241 — faux phare, renforts et portage

Cette livraison poursuit V240 (`41812772`) dans la PR 254, sur la branche `feat/clan-war-rts25d-assault-art`. Elle ajoute un contrat RTS physique, deux terrains d’assaut, la récupération de charges après repli et les gestes d’artisan/porteur réellement raccordés au moteur.

## Comportements livrés

| Partie | Résultat |
| --- | --- |
| **RTS15 — Le faux feu de l’île** | Deux plans de marche, deux escaliers à capacité, passerelle entre pitons, falaises opaques, observation du signal, console, optique transportable ou destructible, rafales, gardes avec munitions finies, repère à rallumer et retour nominatif. |
| **OR002 — Couper le renfort adverse** | Une réserve doit être réellement vue ; la seconde porte s’ouvre à l’échange 28. Les deux commandes doivent être fermées avant 76. Les réserves non entrées restent hors du terrain, tandis que les adversaires présents poursuivent le combat. |
| **OR018 — Conserver le portage** | Deux lots existants, deux formations U19, prise et dépôt au contact, ralentissement et gabarit chargé, ponton à passage exclusif, contrôle matériel sous escorte puis extraction des mêmes lots. |
| **OR019 — Récupération** | Un site contenant seulement des charges abandonnées reste accessible. Le secours reprend leurs identités et positions sans réécrire le rapport de repli précédent. |
| **Art** | 24 poses U19/U20 et cinq états d’objet du phare : **29 nouveaux PNG**, **595 PNG runtime distincts** au total. |

Les coordonnées, cadences, durées et la partition du portage en deux lots sont des réglages d’exercice documentés. Les effectifs et les rôles proviennent des règles du projet. Deux formations U19 ne sont pas deux personnes artificiellement créées : chaque formation conserve ses membres source.

## RTS15 : le terrain et le retour sont physiques

Le niveau inférieur couvre la plage et la gorge. Le niveau supérieur porte les pitons, la passerelle, l’observatoire et la console. L’étage affiché intervient dans la sélection, la projection, les trajets et la visibilité. Les escaliers font monter chaque personne progressivement ; un combattant en franchissement n’est pas sélectionné comme s’il occupait déjà l’une des surfaces.

La fausse balise peut être neutralisée par intervention intacte ou destruction de l’optique. Les conséquences sont distinctes : tour éteinte, endommagée, sans lentille ou laissée sans occupant. La lentille possède une identité, un porteur et un état de retour. Elle peut être déposée et reprise ; elle n’est dessinée qu’une fois, et disparaît du sommet lorsque son module est retiré. Une optique détruite n’est pas dessinée comme une charge intacte au sol. Les effets de tir et d’impact conservent leur étage.

Les gardes poursuivent les contacts effectivement vus. Leurs chargeurs et leur réserve sont finis ; un rechargement exige la réserve physique. Les rafales interrompent les visées longues. Un repli adverse peut emporter la même lentille avec son garde existant ; aucune unité de remplacement n’est inventée.

Le nouveau panneau expose l’état du phare, l’observation, la lentille, les escaliers, le repère et les pertes. Les munitions cachées restent masquées tant qu’elles ne sont pas observées. Les actions affichent les mêmes conditions d’accès, de rôle, de disponibilité et de ressources que le moteur.

## Animations reliées au travail

U20 utilise `artisan-work` pendant une progression matérielle de réparation, de montage ou d’intervention sur un dispositif. U19 reçoit `cargo-haul` pendant son travail de charge et `carry-cargo` lorsqu’il porte effectivement un lot. Le portage chargé suspend ses tirs et refuse le feu concentré et le camouflage.

Le renderer RTS déduit ses reçus de l’augmentation réelle des compteurs de travail ; une nouvelle vue ou un chargement de sauvegarde ne crée pas un faux geste. Une attente de garde, de marée, d’accès ou d’opérateur cesse d’alimenter le cycle. La pause fige les gestes. Le Stage latéral emploie les reçus de progression produits par son moteur et l’âge propre de ces reçus.

Les 24 poses sont réparties en six séquences de quatre images, générées indépendamment pour chaque direction. Les personnages U19 ne contiennent ni caisse ni câble intégré ; les objets restent dessinés séparément à leur position réelle. Les identités U20 V235 et U19 V236, leurs marches et leurs repos sont conservés.

Le [registre d’art](../art-source/clan-war-v241/runtime-inventory.json) compte 436 poses latérales, 24 vues RTS fixes, 48 images d’effets, 79 objets/terrains et huit poses de faune. Les trente rôles conservent leur marche dans les deux sens. Douze associations rôle/sens proposent une attaque et dix associations rôle/sens/action un soutien animé.

Les onze originaux, prompts, pivots, rectangles et empreintes sont préservés. Les 29 découpes sont identiques aux rectangles RGBA source, avec une transparence réelle et un alpha maximal aux bords de 1/255. Cette vérification ne remplace pas l’examen artistique humain.

## Continuité des sauvegardes

La nouvelle clé RTS V241 conserve l’accès aux anciennes positions. Un RTS15 générique ancien garde son interprétation et son effectif, sans injection rétroactive d’objets ou d’unités. Les 24 missions passent la sérialisation/reprise de leur format courant.

Le lecteur V241 vérifie les plans, les trajets, les escaliers, les porteurs, les quantités et les chronologies. Il adapte au lecteur historique les points d’attaque situés sur les pitons puis restitue le point original ; un checkpoint au milieu du combat couvre ce cas. Le contrôle porte sur la cohérence de l’état, sans prétendre authentifier un historique signé de chaque commande.

Les charges latérales gardent leur identité entre dépôt, reprise, perte et extraction. Un lot déjà perdu ou revenu ne peut pas redevenir une charge disponible dans le registre du secours. Le choix du terrain et le panneau d’affectation OR019 exposent aussi les sites avec charges seules.

## Parcours reproductibles

| Parcours | Résultat vérifié dans le moteur |
| --- | --- |
| RTS15, composition source inchangée | **Victoire à 104,433 s**, trois retours, une perte, lentille ramenée, 13 checkpoints identiques après reprise. |
| Combat RTS15 | 12 tirs alliés et sept adverses ; U02 tombe sur le piton. U05 revient à 2/18 PV, un U13 à 11,5/19,5 PV et l’autre à 19,5/19,5 PV. |
| Ressources RTS15 | 37,6 RAV disponibles + 20 en caches + 2,4 consommés = 60. Sept projectiles adverses tirés + 12 en réserve + huit en chargeurs = 27. |
| OR002 | Observation à 19, fermeture à 35, victoire à **63 échanges / 74 commandes**. |
| OR018 | Contrôles à 74 et 92, deux lots revenus à **162 échanges / 180 commandes** ; un seul groupe chargé à la fois sur le ponton. |
| OR018 puis OR019 | Dépôt et repli en 19 échanges, récupération en 40 ; mêmes lots, ancien rapport inchangé. |

RTS15 utilise exclusivement les commandes publiques depuis son état source, sans modification de PV, positions, ressources ou objectifs. Les parcours d’assaut choisissent leur composition initiale parmi les rôles V6 puis utilisent les commandes publiques ; les ennemis source restent actifs et les replays sont identiques. Les tests de limites utilisant des fixtures sont identifiés séparément dans les audits.

## Vérification commune

La passe commune finale réussit **377 tests sur 47 fichiers**, sans échec, annulation ni test ignoré, en 97,15 s. Le lint ciblé termine avec **zéro erreur et six avertissements** : trois usages d’images natives dans la galerie et trois variables de déstructuration volontairement écartées dans le script de preuve d’assaut.

Les **cinq rendus serveur** passent sans exception ni avertissement : briefing RTS15, panneaux RTS15 et RTS14, galerie et écran initial de chargement des opérations. Les CSS sont stubées et les effets navigateur ne sont pas exécutés ; ce contrôle ne vérifie pas le Canvas ni la mise en page. Le bundle local contient 700 entrées applicatives et compile sans avertissement.

Le **TypeScript strict complet n’a pas pu terminer localement** : le processus à 2 048 Mo a reçu SIGKILL ; les essais à mémoire bornée de 1 024 et 1 280 Mo ont atteint leur limite de heap. Aucun succès TypeScript local n’est annoncé. Les journaux sont conservés ; la CI dédiée exécute le même projet strict sur le commit publié, et son état exact est rapporté dans la PR.

Le script `scripts/verify-clan-war-v241.mjs` reprend les 42 fichiers de régression V240 et découvre les cinq fichiers V241. Le workflow `clan-war-rts25d-assault-v241.yml` exécute ce contrôle sur le SHA exact de la branche de PR, avec ses sources d’art, et conserve les journaux. Le checkout sparse de ce workflow a été relu indépendamment par rapport aux 47 fichiers et à leurs dépendances physiques.

La recette locale compilée emploie les véritables composants du jeu. **La recette interactive V241 n’a pas pu être vérifiée** : l’unique serveur géré de prévisualisation sert une autre partie du projet, « Recette Traversée ». Il n’a pas été interrompu. Les captures V240 restent des preuves historiques ; aucune victoire navigateur, mesure de FPS ou validation visuelle Canvas V241 n’est annoncée.

## Couverture et limites

La couverture atteint **14 contrats RTS physiques sur 24** : RTS01–09, RTS12–16. Les dix autres, dont RTS11, conservent leurs objectifs génériques. L’assaut propose huit géométries pour neuf contrats : OR001, OR002, OR004, OR005, OR006, OR010, OR018, OR019 et OR020.

Les transactions du propriétaire de campagne, les XP RTS15, les spécialisations, la fatigue RTS et le contrôle héroïque commun restent ouverts ; `campaignApplied: false`. Les hauteurs supplémentaires et la cavité MAP07 de RTS14 ne sont pas ajoutées par cette tranche. Une lentille tombée au milieu d’un escalier reste au point réel et se sauvegarde, mais aucune interaction de récupération sur la portion verticale n’existe encore.

Les détails de biome du catalogue d’assaut, notamment le brouillard corrosif et les interférences de masque, ne disposent pas ici de nouveaux systèmes dédiés. Les attaques manquantes, blessures, chutes, transition de prise U01 et cycles RTS animés sous huit angles restent à produire. `humanArtValidated: false` et `canonCertified: false` restent explicites. Le bundle local n’est pas un build Next de production.

## Preuves détaillées

- [Audit RTS15 et correspondances Bible](clan-war-rts-bible-audit-v241.md)
- [Assauts OR002, OR018 et récupération OR019](clan-war-assault-maps-v241.md)
- [Reçu du parcours RTS15](qa/clan-war-rts-v241/native-rts15.json)
- [Parcours et replays latéraux](qa/clan-war-assault-v241/native-routes.json)
- [Art, extraction et provenance](../art-source/clan-war-v241/README.md)
- [Validation générale](../art-source/clan-war-v241/validation.json)
- [État de la recette navigateur](../art-source/clan-war-v241/browser-review.json)
