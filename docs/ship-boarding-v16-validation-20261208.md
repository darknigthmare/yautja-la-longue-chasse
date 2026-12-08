# Abordage V16 — navigation entre les ponts et art natif

## Problème et résultat

Le suivi local pouvait rejoindre une échelle mais ne composait pas un trajet entre plusieurs supports séparés. Deux passerelles à la même hauteur étaient particulièrement trompeuses : l’itinéraire praticable impose parfois une descente, une traversée du pont inférieur, puis une remontée. Le captif de la Barge écorcheuse restait également un repère géométrique, sans poses de marche, d’escalade ou de portage.

La V16 ajoute un graphe des supports réels, raccorde les acolytes et le captif au mouvement natif, et introduit une famille de sprites originaux. Les mécanismes de bord sont placés aux points d’interaction du reducer existant. Le même Canvas reste monté pendant la décision et le retour. Les propriétaires de sauvegarde et de règlement V14/V15 conservent leur responsabilité.

Branche : `feature/ship-boarding-sabotage-escape-v2-20261207`. Point de départ : `1b221962caa98157764ec91f8ea2d58dbb36d756`. PR : [#270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270), conservée en brouillon. Les preuves historiques V12 à V15 restent inchangées.

## Navigation sur les corps de production

`shipBoardingDeckNavigationV16.ts` construit des intervalles de support selon la largeur et la hauteur du corps. Les parois solides séparent ces intervalles. Les seules transitions verticales candidates proviennent des échelles et chaînes du monde. Le chemin choisi donne une intention au solveur de collision ; il ne déplace pas instantanément un acteur.

La distinction de gabarit compte : dans le test de corridor de 100 unités, le captif haut de 94 unités passe directement, tandis que l’acolyte haut de 112 unités doit descendre puis remonter. Une échelle nominale sans support à son extrémité ne crée pas un nouveau pont. Un itinéraire devenu impossible laisse les corps physiquement bloqués.

Le cache contient seulement de la géométrie et se recalcule lorsque coordonnées ou collisions changent. La continuité d’une échelle se fonde sur son identifiant, afin qu’une copie identique du tableau ne casse pas une reprise en cours de mouvement. Aucun chemin, waypoint ou champ `climbing` n’est ajouté au captif sérialisé.

L’identité d’abordage est transmise explicitement depuis `GameState.insertionRunId`. Le vrai test Canvas a montré que `insertion.runId` porte une identité de rites ; l’utiliser seul aurait laissé le nouveau code inactif malgré la réussite d’une simulation de système isolé. Le suivi planétaire conserve sa branche existante.

La [preuve détaillée de navigation](ship-boarding-v16-navigation-20261208.md) décrit les douze cas, les 75 tests voisins et les limites. Elle inclut une véritable archive V3 capturée sur une échelle, décodée et restaurée, puis comparée pendant 420 images, ainsi qu’un retour depuis la passerelle jusqu’à l’embarquement et la poussée. Ce dernier parcours confirme deux acolytes extraits et un captif sauvé depuis des positions initiales contrôlées.

## Identité artistique et raccord au rendu

La personne représentée est le captif `barge-ecorcheuse-captive-01`, déjà instancié par le jeu, avec les attributs `project-original` et `offworld-noncombatant`. Cette identité originale ne désigne aucun personnage de film. Les variantes utilisent une référence commune et conservent tenue, proportions, orientation et point d’appui. La provenance et les prompts se trouvent dans [le dossier art V16](../production/ship-boarding-v2-20261207/art-v16/).

La famille comprend l’attente, les entraves, quatre phases de marche, deux phases d’escalade, la blessure au sol et le portage. La console du réacteur et la vanne de pression complètent les nouveaux PNG. Le cadre et le panneau de porte V21 sont réutilisés sous leurs propres chemins ; leurs proportions sont conservées lors du glissement du panneau derrière le cadre.

`app/game/data/shipBoardingArtV16.json` décrit les dimensions réelles, les rectangles de pixels d’alpha strictement supérieur à 8/255, les pivots et l’orientation. `shipBoardingArtV16.ts` découpe seulement la zone source lors du dessin Canvas : les fichiers de livraison ne sont pas réencodés pour modifier artificiellement leurs marges.

Les poses suivent les états physiques : mouvement horizontal observé, prise réelle sur une échelle selon les vitesses du captif, blessure et statut natif de transport. Les passagers embarqués disparaissent de la scène. Un captif porté est dessiné après le chasseur ; même si son PNG manque ou a de mauvaises dimensions, le repère technique reste au premier plan. Le rendu ne modifie ni hitbox, ni santé, ni reçu de sauvetage.

Les mécanismes suivent l’origine réelle d’insertion et les points d’approche du reducer. La console reste visible après désarmement, même si `armingAt` revient à zéro. L’apparition et l’état des vannes dépendent des avaries réellement présentes. La progression du sas pilote la position du panneau.

La revue des captures a révélé un chevauchement entre le nom du captif et l’instruction de la vanne quand le groupe se rassemble aux machines. Les libellés de console et de vanne occupent désormais deux hauteurs distinctes au-dessus des acteurs, sur un fond sombre. Les mécanismes restent derrière les corps ; cette correction conserve la profondeur de la scène tout en rendant leurs instructions lisibles.

Le chargement est limité aux abordages natifs. Une coque sans le captif défini ne demande pas ses textures ; les chasses planétaires ne chargent pas cette famille. La préférence de réduction du mouvement fige les phases d’animation et supprime la pulsation des libellés actifs.

Les mains levées dépassent le sommet du crâne dans les deux poses de grimpe. Une mesure complémentaire crâne/appui, conservée dans `art-v16/runtime-calibration.json`, garde l’enveloppe crâne–appui à 94 unités tout en laissant dépasser les mains. Elle corrige un raccourcissement visuel de 3 à 4 unités, sans modifier l’image ni le collider.

**Statut artistique : revue humaine en attente.** Le contrat `validated` n’est attribué à aucune ressource. L’existence d’alpha, un rendu réussi et une cohérence visuelle technique ne certifient pas une fidélité canonique 1:1. L’audit distingue les coques et la capsule déjà présentes dans Git de leurs usages autorisés par l’identité du navire ; la capsule de Dek n’est pas assimilée à une capsule générique de la Barge originale.

## Fixtures et contrôles voisins

Les fenêtres de texte devenues trop courtes et les marqueurs littéraux de source ont été remplacés par des recherches dans l’AST. Les tests de reprise/exploration lient les fonctions de production nécessaires, dont les contrôles de repli et les closures V14 ; ils ne remplacent pas ces contrôles par des retours permissifs.

Le mode `--check-instrumentation` du script canopée exécute le transport réel et vérifie que l’observateur puis `finish` reçoivent exactement une fois le même résultat. Il couvre le succès et le repli physique. Les [preuves des fixtures](../production/ship-boarding-v2-20261207/qa-v16/fixture-repairs/) séparent cette vérification Node des tentatives navigateur qui n’ont pas qualifié leur parcours.

## Qualification du lot intégré

Les résultats définitifs, commandes, empreintes et captures du lot intégré sont consignés dans `production/ship-boarding-v2-20261207/qa-v16/validation.json` et son README. Les passes antérieures des sous-lots restent datées et ne sont pas attribuées rétrospectivement à un autre arbre.

| Qualification exécutée sur le lot final | Résultat |
|---|---|
| 28 fichiers de tests intégrés | 376/376, aucun échec ni test ignoré |
| Lint strict des 14 fichiers ciblés | Réussi, aucune alerte |
| Instrumentation du transport terminal | Succès et repli : deux résultats natifs conservés, 471 images par cas |
| Navigateur V16 : navigation et art | Quatre groupes réussis, huit captures, 14 textures observées en situation |
| Script navigateur V15 inchangé réexécuté sur V16 | Quatre groupes réussis, trois scénarios, dix captures |
| Identité des sources pendant la qualification finale | 83 empreintes inchangées avant/après |

Les suites détaillées de navigation et d’art font partie des 376 tests et ne s’ajoutent pas à ce total. Les [preuves finales](../production/ship-boarding-v2-20261207/qa-v16/README.md) donnent les limites propres à chaque contrôle. Le lint complet de HuntCanvas et GameClient ainsi que TypeScript intégral sont conservés dans le workflow du commit publié.

Le scénario navigateur V16 utilise le vrai host et le vrai Canvas. Ses positions initiales et objectifs sont contrôlés, les ennemis sont désactivés pour isoler navigation et art, et la caméra est placée pour les captures. La blessure appelle directement le helper de dégâts ; ce parcours ne qualifie pas les collisions d’armes. Les positions proches du sas sont préparées pour le contrôle visuel de fermeture ; le test de navigation distinct couvre le véritable trajet complet des passagers. Les actions de libération, armement, désarmement, portage et fermeture passent par les contrôles natifs.

Les appels de dessin des ressources attendues sont contrôlés avant la création de la planche de revue. La planche utilise des clones et ne peut pas faire passer une image absente de la scène pour un rendu réellement observé. Le mode de rendu logiciel est déclaré ; aucun benchmark ni qualification du rendu accéléré n’en découle.

La troisième tentative V16 réussit ses quatre groupes et produit huit captures. Les quatorze textures du catalogue ont toutes été dessinées dans le Canvas réel avant la planche isolée, sans erreur JavaScript, erreur console, requête échouée ni ressource manquante. Les observations prises avant relâchement confirment un désarmement à 5,5 secondes natives et une fermeture après embarquement du captif porté.

La régression de campagne V15 reste également réussie sur V16 : règlement conjoint de la route, des marques, du journal, du roster et du checkpoint ; conservation des octets lors d’écritures refusées ; réconciliation d’un reçu exact sans double paiement ; refus du propriétaire devenu obsolète face à une seconde page ; persistance des pertes après projectile fatal et rechargement. Ses dix captures ne présentent aucune erreur navigateur ni ressource manquante. La concurrence testée est ordonnée entre deux propriétaires ; elle ne constitue pas une preuve d’opération atomique simultanée.

Les deux tentatives antérieures sont conservées dans `qa-v16/diagnostics`. La première préparait une position au-delà d’une limite de mission encore active ; le fixture résout désormais ses prérequis déclarés avant de placer le joueur. La deuxième a expiré après 45 secondes murales, sans observation du maintien avant relâchement. Le troisième essai accorde 120 secondes murales au contrôle et relève le compteur pendant le maintien, en conservant la durée native requise. Ces diagnostics ne sont pas effacés ni présentés comme des validations réussies.

## Éléments restant ouverts

Le graphe V16 qualifie les supports statiques et transitions réelles testées. Les ascenseurs dynamiques, écoutilles mobiles, stratégies de protection et tirs de couverture ne sont pas livrés par ce lot. Les captures n’établissent pas une campagne entière jouée sans préparation, ni une qualification manette/tactile.

L’inventaire artistique conserve les éléments non produits ou partiellement produits : ensembles de réacteur par classe, câbles et articulations, variantes de dégâts des coques, tourelles finales, effets de vide/feu/gel, animations de libération/panique, pose de mort dédiée et cinématique complète. Les droits de prise, épaves, conséquences de factions et communications restent des chantiers séparés. Les nouveaux sprites ne les marquent pas terminés.

La CI du commit publié, la revue artistique et un déploiement sont des qualifications distinctes. La PR reste en brouillon et aucune fusion n’est effectuée.
