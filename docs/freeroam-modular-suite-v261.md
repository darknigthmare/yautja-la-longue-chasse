# Personnages modulaires V261 — pilotes, Canopy et support City

Continuation du 10 décembre 2026 à partir de la V260 publiée dans
`16084af4470a79508b0f32b3acc2c19b28865965`, arbre
`c7039600793e3744e1074860a21df62f57404d15`. La livraison est destinée à la
[PR318](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/318),
en brouillon. Une publication de cette branche ne constitue pas un
déploiement du jeu ni une fusion dans `main`.

## Résultat jouable et visuel

Trois utilitaires disposent maintenant d'une illustration avec un poste de
conduite identifiable, raccordé au personnage sélectionné. Le Canopy ouvre
et replie ses ailes à partir d'une seule texture, sans le double contour du
fondu V260. Une nouvelle étude de plasmacaster City apporte un support court
complet, distinct du modèle HCG déjà disponible.

| Élément | Modification V261 | Limite conservée |
| --- | --- | --- |
| Sled du voleur de trophées | Siège devant la cage, deux prises, deux appuis et passes de profondeur pour le pilote | Une vue illustrée et son reflet ; pas d'animation de chargement |
| Forge mobile de clan | Poste de conduite à l'avant, séparé du creuset et de l'établi | Les deux artisans ne sont pas ajoutés comme PNJ animés |
| Grand Trophy Hauler | Poste bas sur le pont avant, hors des arches et de la cargaison | Les deux opérateurs de levage ne sont pas ajoutés comme PNJ animés |
| Canopy | Déformation continue des deux ailes ; harnais et contacts conservés | Animation 2D originale, sans mécanique 3D, vol physique ou portage au dos |
| Étude City à support court | Sélection de Forge, trois pièces natives et support complet, suivi de visée et sauvegarde | Vue trois-quarts générée, joints internes fixes, fidélité 1:1 non certifiée |

Les quatre nouvelles illustrations complètes — trois véhicules et une étude
City — sont déclarées `generated-unvalidated`. Le Canopy réemploie le master
V260 intact. Les fichiers, prompts, dimensions, empreintes et réserves de
revue sont conservés avec chaque lot.

## Pilotes utilitaires : les contacts suivent l'anatomie

Les cinq points de contact sont enregistrés sur les surfaces dessinées :
bassin, deux mains et deux pieds. Les solveurs existants préservent les
longueurs des membres et le corps choisi. Les rebords proches du poste passent
devant le personnage et les mains de prise terminent la composition.

La matrice couvre **5 778 poses**, soit trois véhicules, 107 demandes
d'apparence, deux sens, trois vitesses et trois zooms. Certaines demandes de
gabarit sont normalisées vers le même corps : ce nombre ne représente pas
107 anatomies différentes. L'erreur maximale sur un contact ajusté est de
`0,0000095913` pixel monde.

Ce résultat géométrique ne signifie pas que les plateformes peintes sont
mobiles. Les extensions de présentation relient les repères source aux
contacts ajustés ; les images complètes ne sont pas encore des kits de
pédales articulées indépendantes. Le cas Couronne osseuse sur la Forge
demande environ **15,1 unités supplémentaires à zoom 1** sur un appui.

La disponibilité de la nouvelle source commande ensemble l'illustration,
les contacts, les occlusions et la visibilité du pilote. En cas d'image
absente ou de dimensions incorrectes, l'ancien véhicule et sa politique de
poste non résolu sont conservés ensemble. Aucun pilote n'est placé dans la
cage, dans la cargaison ou sur l'établi pendant ce repli.

Les vues d'inspection des véhicules retirent armure, masque, filet, gants,
bottes, armes et accessoires qui cachent les articulations. Cette
présentation de contrôle ne change pas la sauvegarde.

Détails : [postes utilitaires V261](freeroam-utility-stations-v261.md).

## Canopy : continuité corrigée et coût mesuré

Un maillage de **28 triangles** anime les ailes de la source déployée.
Le harnais, les attaches et les colliers des articulations restent fixes.
Le même masque délimite les pixels retirés du corps et les pixels mobiles.
Cette partition corrige un défaut détecté en revue : **611 pixels opaques
réapparaissaient à la fin de l'ouverture** dans un premier essai. Le contrôle
final en retrouve **zéro perdu et zéro ajouté**. De petites différences
d'anticrénelage persistent et sont chiffrées dans le reçu.

La descente replie les ailes, la remontée inverse le mouvement, la pause
conserve la pose et les mouvements réduits passent directement à la cible.
La pose ouverte demeure stable à vitesse nulle. L'état de présentation est
propre à chaque canvas et n'est pas ajouté à la sauvegarde. La panne du master
et son rechargement sont exercés dans le navigateur.

Le rendu est plus coûteux pendant les transitions : dans le banc Chromium
logiciel isolé, lecture de pixel comprise, la médiane passe de **5,2 ms**
pour le fondu V260 à **10,2 ms** pour la déformation V261 ; les 95es centiles
sont respectivement **7,9 et 14,3 ms**. Ces chiffres ne mesurent pas les FPS
du jeu complet. Le cache réutilise la composition à progression constante,
et la pose totalement ouverte rend directement l'image source. Une mesure
en scène sur le matériel cible reste à effectuer.

Détails et maxima observés : [ailes du Canopy V261](canopy-wing-rig-v261.md).

## City : nouveau kit, identité et acquisition explicites

L'étude `city-neca-short-mount-study-v261` est raccordée au Catalogue des
pièces, dans la famille Plasmacaster. Elle comprend le pied, le montant court
et le canon. La recomposition des trois extractions natives reproduit
exactement les quatre canaux des **1 572 864 pixels** du master. Le support
générique est supprimé pour cet assemblage complet, sans doubler les bras de
montage.

Les joints internes sont fixes. Le raccord d'épaule existant assure le suivi
de visée ; aucune articulation cachée ou course télescopique n'est inventée.
La sélection change l'apparence d'une famille d'arme déjà acquise. Elle
n'accorde pas cette arme et conserve le corps, l'inventaire et l'emport.
Le canon HCG historique reste une autre identité.

La recette City utilise les vrais composants de Forge et de prévisualisation.
Pour examiner les raccords, elle applique l'apparence d'inspection aux seules
pièces affichées, désactive les gantelets et masque le filet natif par un style
limité au portrait de recette. Ce dernier reste un calque présent mais
invisible, explicitement enregistré dans les preuves ; cette présentation
n'est pas une nouvelle option générale du jeu. La sélection logique et la
sauvegarde restent intactes. Les calques effectivement visibles sont contrôlés
sur les dix-huit vues finales.

Les sources primaires, les images antérieures écartées, les décisions de
génération et la limite trois-quarts sont détaillées dans
[l'étude City V261](city-short-mount-study-v261.md). Une demande de retouche
vers une vue plus latérale a été refusée par le générateur ; elle n'a produit
aucun fichier et n'a pas été réessayée. La vue retenue reste une adaptation
artistique à valider.

## Catalogue et anatomies encore manquantes

L'audit généré pour V261 recense **408 références**, dont **58 raccords
arsenal**. Il conserve **239 références seules**, réparties entre
**234 éléments manquants** et **5 études**. L'ajout d'une étude générée ne
transforme pas une référence canonique incomplète en reproduction terminée.
Les trois véhicules originaux ne sont pas comptés comme des références
officielles de la franchise.

L'audit Assassin / Upgrade vérifie le catalogue de **83 corps, 2 460 pièces
et 7 collections**. Aucun kit anatomique dédié validé n'y a été trouvé.
Le proxy Super reste explicitement incomplet. Les anciennes illustrations
statiques et les candidats rejetés ne sont pas requalifiés en corps jouables.
Les neuf contrôles d'identité existants passent sur les sources inchangées.

La suite requiert une source anatomique distincte, ses segments et ses
surfaces cachées, des appuis adaptés au jarret et au métatarse, ainsi qu'une
tête et des mandibules propres. Les besoins précis et la provenance des
absences figurent dans [l'audit Assassin V261](assassin-anatomy-audit-v261.md).

## Preuves et portée de validation

Les reçus sont regroupés dans
[`production/freeroam-continuation-v261/`](../production/freeroam-continuation-v261/).
Le dossier `verification/` conserve la vérification d'intégration, les
commandes, les diagnostics et la comparaison des empreintes aux sources
finales. Les passages interrompus et les corrections du dispositif de
recette restent distingués des passages valides.

Le lot d'intégration final passe **69 tests sur 69**, sans échec, annulation
ou test ignoré. Les neuf tests d'identité de l'audit Assassin constituent un
passage distinct. ESLint passe sur les vingt fichiers de code modifiés ou
ajoutés, sans erreur ni avertissement. Le typage strict ciblé du renderer et
de ses dépendances passe également. Deux tentatives de typage plus large,
incluant notamment la Forge, ont été arrêtées avec le code 137 sans diagnostic
TypeScript ; ce contrôle plus large n'est donc pas déclaré réussi. Les reçus
conservent ces arrêts et le périmètre exact de la commande réussie.

| Recette | Portée |
| --- | --- |
| Utilitaires, navigateur réel | 144 compositions, trois pannes de source, stationnement et mouvements réduits |
| Canopy, navigateur réel | 112 compositions, descente, pause, repli, remontée, panne et reprise du master |
| City, Forge et sauvegarde | Six sélections confirmées et rechargées, puis douze vues valides de course et d'escalade |
| Visée City | 108 configurations DOM/Canvas du nouveau kit ; 30 configurations géométriques d'épaule supplémentaires |
| Corps et supports | Matrices géométriques avec invariants anatomiques, cas de gabarits extrêmes et chargements incomplets |

Ces contrôles emploient les composants et renderers de production dans des
scènes isolées. Ils n'établissent ni une campagne parcourue intégralement,
ni une mesure de performance du jeu complet, ni une validation artistique
humaine de fidélité 1:1. Les déploiements, la fusion de la PR, le kit Assassin,
les mécanismes indépendants des plateformes utilitaires et les animations
de travail de leurs équipages restent hors du résultat livré ici.
