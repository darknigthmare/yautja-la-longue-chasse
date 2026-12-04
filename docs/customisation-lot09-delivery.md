# Personnalisation et arsenal — livraison du lot 09

## Résultat

Cette continuation ajoute **huit PNG natifs retenus : cinq gabarits de corps et
trois modèles d’armes**. L’arsenal passe de 32 à **35 équipements**, soit
**34 modèles d’armes et le lance-filet**. Ses **54 PNG** comprennent
**45 vues ou composants liés** et **9 ressources auxiliaires**.

Les corps passent de quatre à **neuf études**, couvrant **7 couples de
morphologie/corpulence sur les 17 déclarés**. Six couples possèdent maintenant
un gabarit d’entraînement habillé. Une étude équipée et un gabarit peuvent
coexister pour le même couple : ils ne deviennent pas deux nouvelles anatomies.

Le lot utilise le générateur d’images intégré, à raison d’une demande par
nouvel asset : **13 demandes, 8 images produites et retenues, 5 refus sans
image**. Aucun ancien refus n’a été relancé, aucune image n’a été corrigée ou
transformée par logiciel dans ce lot. Les huit originaux représentent
**7 794 647 octets**, conservés à l’identique dans les ressources du jeu.

## Trois armes raccordées au jeu

| Nouveau modèle | Famille de combat | Comportement raccordé |
| --- | --- | --- |
| Sinestro Corps — épée jaune NECA | Épée | Sélection, équipement en main, sauvegarde, rendu et combat d’épée. |
| Sinestro Corps — lance jaune NECA | Arme d’hast | Sélection, équipement en main, sauvegarde, rendu et combat d’arme d’hast. |
| Assassin — lame de poignet NECA | Lames de poignet | Lame montée sur le boîtier existant, avec états déployé/replié, sauvegarde et combat. |

Les deux armes Sinestro conservent leur identité de crossover. La source
[NECA du coffret Green Lantern / Sinestro Corps Predator](https://store.necaonline.com/blogs/news/nycc-2019-convention-exclusives-complete-roundup-and-pre-sale-details-1)
distingue l’épée et la lance ; les photographies ont été examinées pour leurs
formes jaunes respectives. Certaines portions des poignées sont occultées
par les mains et restent reconstruites dans les PNG.

La [figurine Assassin NECA](https://store.necaonline.com/products/predator-2018-deluxe-armored-assassin-predator-12-inch-action-figure)
fournit une lame détachable. Le nouvel asset représente cette lame seule ;
le jeu réutilise le boîtier de poignet et les états de déploiement déjà présents.
Aucun nouveau mécanisme de gantelet ni moveset source complet n’est revendiqué.

Ces ajouts utilisent les familles de combat et le format de sauvegarde
existants. Le composant de combistick Feral du lot 08 reste une pièce
d’inspection et ne devient pas une arme complète supplémentaire.

## Cinq corps consultables dans le tiroir Corps

| Nouveau gabarit | Couple du jeu | Vue réelle | Dimensions natives |
| --- | --- | --- | --- |
| Chasseresse athlétique | huntress-balanced | Face | 1024 × 1536 |
| Chasseresse sèche | huntress-lean | Face | 1024 × 1536 |
| Ancien athlétique | elder-balanced | Face | 1122 × 1402 |
| Ancien puissant | elder-powerful | Face | 1121 × 1403 |
| Jeune sang sec | young-lean | Face | 1024 × 1536 |

Les cinq tenues anthracite sont des créations de travail. Les Chasseresses
s’appuient sur le visuel officiel [Valkyrie de Hunting Grounds](https://blog.playstation.com/2021/02/16/new-year-new-mode-new-content-for-predator-hunting-grounds/),
les Anciens sur la figurine
[Greyback / Elder NECA](https://necaonline.com/2022/07/predator-2-7-scale-action-figure-ultimate-elder-predator/),
et le Jeune sang sur l’identité visuelle de
[Scar NECA Series 14](https://store.necaonline.com/blogs/behind-the-scenes/172393927-closer-look-predators-series-14-action-figures-final).
Le Jeune sang est une adaptation originale pour un **novice adulte** de notre
jeu ; ce choix ne prétend pas mesurer une biologie de la jeunesse ou reproduire
le costume de Scar.

Les images restent des études fixes liées à leur couple exact. Les notes
signalent la reconstruction du bas du corps des Chasseresses, les détails
de masque et les proportions réinterprétés, ainsi que l’expression de
Scar plus ouverte que demandé. Aucune silhouette entière n’est coupée.
Les marges verticales des Chasseresses sont cependant courtes.

Les membres articulés, les animations, les prises d’armes et les collisions
ne sont pas remplacés par ces images. Aucune étude ne possède encore l’ensemble
face, profil gauche, profil droit et dos.

### Références PHG nommées

Le résolveur protégeait les profils morphologiques nommés mais ignorait
`phgBodyReferenceIdV177`. Un gabarit générique pouvait alors apparaître
pour une référence PHG seulement associée au même rig approximatif.

Ce repli est corrigé : les **34 références PHG** gardent un état vide explicite
tant qu’aucune étude ne leur est dédiée. Cela empêche de présenter le Super
Predator du film comme le Berserker PHG, ou un gabarit inspiré de Valkyrie
comme le costume de Cleopatra. La référence reste sauvegardée ; choisir
explicitement une anatomie générique retire cette référence par le chemin
existant.

## Couverture cumulée des corps

| Couple | Étude équipée | Gabarit d’entraînement |
| --- | --- | --- |
| classic-lean | — | — |
| classic-balanced | City Hunter, trois quarts | — |
| classic-powerful | — | — |
| elder-lean | — | — |
| elder-balanced | Greyback, face | Face |
| elder-powerful | — | Face |
| super-balanced | Berserker, face | Face |
| super-powerful | — | — |
| super-colossal | — | — |
| feral-lean | — | — |
| feral-balanced | — | — |
| feral-powerful | — | — |
| huntress-lean | — | Face |
| huntress-balanced | — | Face |
| huntress-powerful | — | — |
| young-lean | — | Face |
| young-balanced | — | — |

Les cinq nouveaux refus concernent **huntress-powerful, super-colossal,
feral-lean, feral-powerful et young-balanced**. Le service fournit la
catégorie générique `other` au stade de sortie, sans raison de contenu
plus précise. Ces échecs restent dans les journaux et ne créent aucune
ligne d’image dans le catalogue. Les autres manques et refus antérieurs
restent visibles dans le suivi des lots précédents.

## Contrôle des armes produites

L’audit de la livraison cumulée des lots 01 à 07 rapproche **114 PNG**
avec **88 images retenues** et **26 révisions remplacées**. Les **49 images
retenues relevant de l’arsenal** étaient déjà toutes présentes ; les autres
images retenues concernent les corps, mains, armures et autres pièces.

La commande `python3 scripts/build-produced-arsenal-manifest.py --check`
vérifie désormais aussi les revues de livraison
`production/produced-arsenal/lot*-generated-review.json`. Une image retenue
doit posséder son fichier, ses bonnes métadonnées et un rattachement effectif
au modèle cible. Une pièce explicitement incomplète ne peut remplacer la
source principale d’une arme complète.

Les déclencheurs et chemins de récupération du workflow incluent ces revues.
Le contrôle a réussi dans une copie isolée de ses **60 fichiers nécessaires**,
sans dépendance à un ancien espace de travail ni à Node.

## Vérification de cette livraison

- **178 tests réussis**, aucun échec, test ignoré ou annulé, en 38,2 secondes.
  Ils couvrent catalogue, emport, sauvegardes, rendus, visée, combat, états
  de la lame Assassin, snapshots V116, reprise de chasse et personnalisation.
- **54 PNG d’arsenal vérifiés**, représentant **58 075 015 octets natifs**.
  Les deux revues des lots 08/09 et leurs cinq images retenues sont rapprochées
  du catalogue.
- **9 PNG de corps** contrôlés par dimensions, empreintes et transparence,
  avec bilan recalculé depuis le module utilisé par l’interface.
- Contrôles lint ciblés sans erreur ni avertissement ; typecheck ciblé de
  quatre racines de personnalisation sans diagnostic.
- Revue croisée des huit nouvelles images et du filtrage PHG. Les images
  conservent `generated-unvalidated` et `not-certified-1-to-1`.

Les suites spécialisées de 42 tests d’arsenal et de 13 tests de corps recoupent
les 178 tests communs : leurs totaux ne s’additionnent pas.

**Limites de validation :** Chromium demeure absent. Le téléchargement
standard avait reçu HTTP 403 au lot 08 et n’a pas été répété. Aucun parcours
interactif ni capture du jeu n’est donc déclaré validé dans ce lot. Le build
global de production n’a pas été requalifié. Les pivots, la fidélité visuelle
1:1, les faces cachées et la revue artistique humaine restent à vérifier.
La livraison prolonge la PR en brouillon, sans fusion à la production.

## Prompts, fichiers et preuves

- [Arsenal LOT09 et intégration des modèles](customisation-arsenal-lot09.md)
- [Contrat de raccord des corps](../production/customisation-lot09/body-runtime-integration.md)
- [Bilan et empreintes de livraison](../production/customisation-lot09/verification.json)
- [Journal des 178 tests](../production/customisation-lot09/verification-tests.log)
- [Couverture calculée des corps](../production/customisation-lot09/body-runtime-coverage.json)
- [Prompts corps A](../production/customisation-lot09/body-generation-a.json),
  [B](../production/customisation-lot09/body-generation-b.json),
  [C](../production/customisation-lot09/body-generation-c.json)
- [Prompts et revue des armes](../production/produced-arsenal/lot09-generated-review.json)
- [Revue indépendante des corps](../production/customisation-lot09/body-art-cross-review.json)
- [Revue indépendante des armes](../production/customisation-lot09/arsenal-art-cross-review.json)
- [Audit historique de couverture](../production/produced-arsenal/lot09-historical-coverage.json)
- [Contrôle isolé de la CI](../production/produced-arsenal/lot09-isolated-ci-check.json)
