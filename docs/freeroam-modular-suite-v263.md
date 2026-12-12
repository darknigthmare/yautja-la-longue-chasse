# Personnages modulaires — continuation V263

10 décembre 2026 · suite de V262, branche de travail dédiée à la PR #318.

Cette livraison poursuit le Canopy, les opérateurs des utilitaires et les raccords d’arsenal. Elle conserve les identités et les sources existantes. Les créations originales restent marquées `generated-unvalidated` ; les contrôles de géométrie et de fonctionnement ne constituent pas une validation artistique humaine 1:1.

## Canopy : déplacement et possession

Les nouveaux départs du Garage emploient `canopyFlightVersion: 263`. Ils conservent `canopyCarryVersion: 262`, le même propriétaire, les mêmes gestes de 72 pas et les mêmes commandes enregistrées. Une ancienne sortie ne change pas de version lorsqu’elle est reprise. La leçon d’acquisition reste fixée à sa version V262 et à son véritable bord de terrasse.

Au sol, le planeur se laisse orienter par son pilote. Le contrôle vérifie la place des ailes pendant cette rotation. Avancer et accélérer ne font plus rouler le harnais et ne produisent ni poussée, ni chaleur, ni dépense d’énergie. Pour le déplacer, le joueur descend et le porte. Le guidage explique ce passage à pied au lieu de dessiner un itinéraire motorisé que le planeur ne pourrait pas suivre.

Un Canopy V263 en état peut partir et être repris avec une réserve d’énergie vide. Le contrôle vaut dans le Garage, le départ enregistré, la remontée dans le harnais et la consignation du trajet. Les autres modèles et les anciennes sorties gardent leurs exigences. L’état du véhicule, le propriétaire, la révision du registre et les gardes de sauvegarde restent vérifiés.

Le modèle de plané V262 reste utilisé en l’air : chute nécessaire au décollage, prise des courants, perte d’altitude, décrochage, obstacles et atterrissage. Le pilote n’obtient aucune propulsion supplémentaire par la touche d’accélération.

## Canopy : assemblage compact

Le siège, les poignées, les bras, les nervures et les étriers proviennent du même master. Le nouveau pliage les articule à leur échelle native. Il ne réduit pas uniformément l’appareil pour le faire passer pour un petit sac.

Un atlas auxiliaire original complète les surfaces manquantes : plaque dorsale, manchons ouverts/fermés, poche ouverte/fermée et bretelles. Le master, le prompt exact et la provenance sont conservés. Le master d’origine n’est pas remplacé.

La projection finale mesure environ **56,15 × 72,47 unités**, contre **192,79 × 125,47** avant compactage. Ces dimensions décrivent le rendu 2D. Les restrictions de passage, la profondeur de collision et les entrées d’instance restent celles de V262 ; aucune profondeur 3D n’est déduite de l’illustration. Le petit ajustement de position lors de la prise reste celui de V262 : au plus 12 unités, vérifié contre les obstacles, appliqué à la simulation puis animé au début du geste.

Si le master ou le nouvel atlas manque, le rendu utilise entièrement l’assemblage V262 disponible. Les deux assemblages ne sont pas mélangés. La possession, les ressources et le relevé d’actions continuent d’être déterminés par la simulation.

Le paquet conserve une taille unique et reste volumineux sur le Young ; sa pièce inférieure arrive près du sol dans la pose finale. Les 48 compositions fixes contrôlent les sources, les couches et les contacts, mais ne certifient pas chaque phase de marche ni une profondeur 3D.

Détails et mesures : [Canopy compact V263](canopy-compact-v263.md).

## Artisans et opérateurs des utilitaires

Le comptoir physique du Garage donne accès à deux postes :

| Poste | Action disponible | Limite conservée |
| --- | --- | --- |
| Forge mobile | Deux artisans modulaires accompagnent la réparation, la recharge ou la pose d’un module sur un châssis possédé. | Le service passe par le devis et l’écriture natifs du comptoir. Le poste ne distribue pas de Forge mobile ni de charge de Plasma Caster. |
| Grand Trophy Hauler | Deux opérateurs contrôlent les chaînes et les attaches de la plateforme vide. | Aucun chargement, extraction Colossus, trophée, véhicule ou récompense n’est accordé par cette inspection. |

Le service payant est appliqué lors de sa confirmation native. L’animation commence après un accusé conforme et ne déclenche aucune deuxième écriture à sa fin. Les devis périmés, changements de propriétaire ou de châssis et accusés incohérents restent bloqués. Une traversée conservée doit être reprise ou terminée avant ce travail ; l’ouverture du poste et sa commande relisent cette garde.

Ces équipes sont des créations du projet, affectées à un métier et à un lieu du clan. Elles réagissent à la demande donnée au poste et au travail visible. Leurs gestes ne prétendent pas établir une règle universelle de la culture yautja. Leurs articulations emploient les corps modulaires existants, avec contrôle des appuis sans équipement.

Détails des services, gestes et ouvertures : [Équipes des utilitaires V263](freeroam-utility-crews-v263.md).

## Références d’arsenal

Dix références supplémentaires utilisent des sources déjà produites. Le raccord conserve l’édition, l’empreinte de l’image, les dimensions, le pivot, l’ancrage et le côté effectivement disponible. L’apparence Cleopatra est une apparence du Smart Disc. Le montage gauche d’un équipement ne certifie pas son montage droit ou ses accessoires d’épaule.

Aucun modèle d’arme ni master supplémentaire n’est créé par ces dix raccords. Les lignes de catalogue décrivant une teinte, un camouflage, une décharge ou l’absence d’un équipement ne sont pas des modèles physiques à produire. Le rapport d’arsenal les distingue des manques d’images ; le total des références non reliées n’est donc pas un total de nouveaux sprites ou modèles.

Détails, sources et exclusions : [Raccords d’arsenal V263](official-arsenal-references-v263.md).

## Écran de traversée et conservation des trajets

Les callbacks de retour, d’entrée en région et de sauvegarde sont publiés après le commit React, avant la prochaine frame. Un rendu abandonné ne peut plus remplacer le writer de la sortie en cours. La navigation se recalcule depuis une action utilisateur ou une frame acceptée ; elle conserve son cache, son seuil de déplacement de 80 unités et son délai de 60 pas pour un recalcul hors itinéraire.

Choisir un repère pendant une pause actualise immédiatement le guidage et le relevé. Reprendre le transport restaure la destination interrompue dans le pas de simulation accepté, avant la sauvegarde de cette action.

Quatre scénarios capturés avant les modifications servent de référence : conduite Canopy V262, trajet historique V238, autre véhicule et vol d’exercice V262. Leur état complet est comparé par SHA-256 aux résultats V263 ; ces références ne sont pas régénérées après modification. Le fichier de référence indique l’arbre V262 utilisé.

Les contrôles, empreintes et reçus sont consolidés dans [le résumé de vérification](../production/freeroam-continuation-v263/verification/summary.json). Les erreurs de premières tentatives sont conservées avec leurs corrections ; une tentative interrompue n’est pas comptée comme une réussite.

## Résultats consolidés et limite de validation

**80 tests ciblés distincts passent** : 61 contrôles communs de régression, quatre du rig compact, six du domaine des utilitaires et de leurs poses, sept des références d’arsenal et deux de visée/montage. Les essais incomplets, les reprises et les observations navigateur ne sont pas ajoutés à ce total.

| Parcours | Résultat acquis |
| --- | --- |
| Canopy dans l’interface réelle | Portage, pause, sauvegarde/reprise, deux sources absentes, pose interrompue, remontée à zéro énergie, guidage et deux projections en vol ; 12 captures. |
| Compactage sur les gabarits | 48 compositions, huit gabarits, deux directions, trois étapes ; 101 états raster et deux replis strictement RGBA identiques à V262. |
| Garage et utilitaires | Dix contrôles du vrai Garage, puis trois contrôles ciblés du reçu payé ; 808 poses numériques et cinq captures relues. |
| Archive d’équipement | 30 sélections/confirmations/rechargements et 12 vues ; réconciliation distincte d’une vignette Ahab historique restaurée exactement. |

Le Garage conserve maintenant le **devis accepté et le montant payé** pendant le geste et la pause. Le prix du niveau suivant n’apparaît qu’une fois le travail terminé. Le contrôle final confirme un seul paiement de 65 marques, le reçu de 65 conservé, puis le prochain devis de 130 ; aucun second paiement n’est déclenché par l’animation.

Les reçus finaux de navigateur et les manifestes ont été relus. Les reprises de galerie, la restauration Ahab et la correction d’affichage du Garage conservent leurs premiers reçus et précisent les seuls éléments rejoués. Les états initiaux échoués ne sont pas réécrits en réussites. La reprise finale ajoute une déclaration de type dans le renderer : son JavaScript émis est strictement identique. Deux variables inutilisées du test des utilitaires ont également été retirées, puis ses six tests ont été rejoués avec succès, sans les compter deux fois. La [réconciliation finale](../production/freeroam-continuation-v263/verification/resume-reconciliation.json) relie ces deux seuls écarts aux anciennes empreintes et corrige le sous-comptage du manifeste utilitaires : 30 fichiers contrôlés.

**Les contrôles finaux TypeScript et ESLint passent après la remise en ligne de l’environnement.** TypeScript vérifie le graphe transitif complet du périmètre existant : 1 669 fichiers, incluant les 16 fichiers de production TypeScript modifiés, sans diagnostic. ESLint vérifie les 38 fichiers concernés avec zéro erreur et zéro avertissement. Les options strictes, les vrais types et les règles sont conservés. La correction de typage rend explicites les champs de télémétrie optionnels V263 dans le résultat commun V262/V263 ; elle ne modifie pas le JavaScript du rendu.

Les premières tentatives interrompues par SIGKILL ou manque de mémoire V8 restent archivées. La reprise a permis de corriger le diagnostic TypeScript réel et les deux avertissements de variables inutilisées avant ces nouveaux contrôles réussis. Le résumé conserve séparément les anciens résultats incomplets et les résultats finaux.

La livraison reste dans la **PR en brouillon 318**. Elle apporte des comportements et des images vérifiés dans le périmètre indiqué ; elle ne revendique ni build global de tout le dépôt, ni campagne complète, ni mesure de performance sur une longue session, ni certification artistique humaine 1:1.

## Ce qui demeure ouvert

- Vue latérale articulée du City Hunter et anatomie propre de l’Assassin ; aucune image refusée précédemment n’a été relancée par une autre méthode.
- Références de catalogue restant sans source reliée, avec distinction des effets, teintes et véritables pièces.
- Nouvelle vue arrière du Canopy, profondeur physique mesurée du paquet, accès aux passages étroits et aux intérieurs avec ce paquet.
- Atterrissage spécifique sur branche, camouflage de feuillage et armes légères en vol du catalogue Canopy.
- Acquisition et emploi mobile de la Forge et du Grand Trophy Hauler, équipes en déplacement, preuve Colossus, chargement, itinéraire et écriture d’extraction.
- Validation artistique humaine des nouvelles pièces originales et des assemblages aux différentes anatomies.

Cette livraison ne valide pas une campagne entière ni un déploiement du jeu. Elle conserve une séparation explicite entre les comportements testés, les images contrôlées, les sources de référence et les fonctions encore absentes.
