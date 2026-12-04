# Personnalisation et arsenal — livraison du LOT10

## Résultat

Cette continuation ajoute **10 PNG natifs retenus : 8 vues de corps et 2 modèles
d’armes**. Elle part du commit `c741751` et prolonge la PR #257 sur
`feat/customisation-arsenal-lot08`.

Le catalogue des équipements produits atteint **37 entrées : 36 modèles
d’armes et le lance-filet**, avec **56 PNG**, **47 vues ou composants liés**
et **9 ressources auxiliaires**. Les corps comptent **17 images pour 9 études**,
couvrant toujours **7 couples morphologie/corpulence sur les 17 déclarés**.
Six couples disposent d’un gabarit d’entraînement ; deux de ces études ont
maintenant leurs quatre angles principaux.

Le générateur d’images intégré a reçu **11 demandes nouvelles**, dont neuf
vues de corps et deux armes. Dix images sont retenues et une demande a été
refusée sans image. Les dix originaux représentent **10 393 848 octets**,
conservés à l’identique. Chaque angle a été généré séparément à partir de
références ; aucun ancien front n’a été écrasé et aucun profil n’est une
copie miroir obtenue par logiciel. Aucune passe de correction ni retouche
logicielle des pixels n’a été effectuée dans ce lot.

## Corps : deux ensembles de quatre vues

| Étude existante | Nouvelles vues LOT10 | Vues désormais disponibles |
| --- | --- | --- |
| Ancien athlétique | Profil gauche, profil droit, dos | **Face, deux profils et dos** |
| Chasseresse athlétique | Profil gauche, profil droit | Face et deux profils |
| Jeune sang sec — novice adulte | Profil gauche, profil droit, dos | **Face, deux profils et dos** |

Les faces retenues au LOT09 servent de référence principale pour l’identité,
la corpulence, la tenue anthracite et la palette. Les photographies NECA
Greyback et Scar, ainsi que le visuel officiel Valkyrie de Hunting Grounds,
servent de références secondaires pour les repères Yautja. Les tenues
d’entraînement demeurent des créations originales du projet. Les surfaces
cachées, plis arrière, portions de masque et arrangements de prédlocks sont
des reconstructions de travail.

La convention des profils est maintenant explicite dans l’interface :
**profil gauche = côté anatomique gauche visible et regard vers la gauche
de l’image ; profil droit = côté droit visible et regard vers la droite**.
La légende donne l’angle réellement affiché. Seuls les boutons correspondant
à une image disponible sont présentés. Les images restent regroupées sous
leur étude et leur combinaison exacte ; les restrictions des références
PHG nommées sont conservées.

La demande **huntress-balanced-training-rear-lot10** a été refusée à la
sortie par le générateur, avec la catégorie générique `other` et sans raison
de contenu plus précise. Le refus et le prompt exact restent dans le journal.
Aucune image de dos n’a été ajoutée pour cette Chasseresse.

La revue croisée des huit angles n’a demandé aucun retrait ni reclassement.
Les silhouettes sont entières, sans membre supplémentaire manifeste. Les
membres éloignés sont naturellement masqués dans les profils ; les mains
de dos et les détails anatomiques cachés ne sont pas validés pour animation.
Les marges verticales, de 13 à 59 pixels, sont plus courtes que demandé.
Les faibles franges alpha sont conservées dans les originaux. Les halos
colorés visibles dans certains visualiseurs correspondent largement à des
couleurs RGB sous alpha nul ; aucun grand fond opaque n’a été établi.

### Fichiers natifs ajoutés

| Vue | Dimensions | PNG |
| --- | --- | --- |
| Ancien — gauche | 1122 × 1402 | [elder-balanced-training-profile-left-lot10.png](../public/assets/produced-bodies/elder-balanced-training-profile-left-lot10.png) |
| Ancien — droit | 1122 × 1402 | [elder-balanced-training-profile-right-lot10.png](../public/assets/produced-bodies/elder-balanced-training-profile-right-lot10.png) |
| Ancien — dos | 1122 × 1402 | [elder-balanced-training-rear-lot10.png](../public/assets/produced-bodies/elder-balanced-training-rear-lot10.png) |
| Chasseresse — gauche | 1024 × 1536 | [huntress-balanced-training-profile-left-lot10.png](../public/assets/produced-bodies/huntress-balanced-training-profile-left-lot10.png) |
| Chasseresse — droit | 1024 × 1536 | [huntress-balanced-training-profile-right-lot10.png](../public/assets/produced-bodies/huntress-balanced-training-profile-right-lot10.png) |
| Jeune sang — gauche | 1024 × 1536 | [young-lean-training-profile-left-lot10.png](../public/assets/produced-bodies/young-lean-training-profile-left-lot10.png) |
| Jeune sang — droit | 1024 × 1536 | [young-lean-training-profile-right-lot10.png](../public/assets/produced-bodies/young-lean-training-profile-right-lot10.png) |
| Jeune sang — dos | 1024 × 1536 | [young-lean-training-rear-lot10.png](../public/assets/produced-bodies/young-lean-training-rear-lot10.png) |

Un ensemble de quatre illustrations ne constitue pas un rig ni une animation.
Ces images sont consultables dans le tiroir Corps ; elles ne remplacent pas
les membres articulés, les prises d’armes ou les collisions. Le nombre
d’anatomies couvertes ne change donc pas avec l’ajout de ces angles.

## Deux modèles d’armes raccordés

| Modèle | Identité et raccord | PNG natif |
| --- | --- | --- |
| **Ahab — paire de lames de poignet NECA** | Un modèle à deux lames, monté sur le boîtier existant ; le déploiement/repli du poignet pilote l’ensemble. | [ahab-wrist-blades-neca.png](../public/assets/produced-arsenal/ahab-wrist-blades-neca.png), 1774 × 887 |
| **Exiled — Hook, apparence du War Club PHG** | Arme tenue en main, raccordée à la famille de mêlée lourde du jeu. | [exiled-hook-war-club-phg.png](../public/assets/produced-arsenal/exiled-hook-war-club-phg.png), 1774 × 887 |

Les fiches passent par la sélection, l’équipement, la sauvegarde, le HUD,
les rendus DOM/Canvas et les comportements des familles existantes.

La [présentation officielle NECA d’Ahab](https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-ahab-ultimate-dream-sequence-jason-and-chucky-thanos-groot-head-knockers-1)
décrit des configurations à deux et trois lames. Trois photographies ont été
comparées pour produire la paire retenue ; espacement, courbure et petites
dents restent réinterprétés. Le PNG comprend les lames seules, avec leurs
racines visibles. Une configuration supplémentaire ne compterait pas comme
une nouvelle arme distincte.

Les [notes officielles IllFonic 2.28](https://forum.predator.illfonic.com/t/patch-notes-2-28/24642)
identifient le Hook comme apparence du War Club. La [capture officielle d’Exiled](https://blog.playstation.com/?p=355980)
montre une géométrie distincte du crochet osseux Alpha déjà présent. La petite
portion de manche cachée par la main a été reconstruite. Une seule vue complète
était exploitable ; le revers et les mesures exactes restent à établir.
Le raccord à la mêlée lourde de La Longue Chasse ne revendique pas les
statistiques originales de Hunting Grounds.

### Conservation des anciennes sauvegardes

Le choix automatique utilisait le premier modèle dans l’ordre du catalogue.
L’ajout d’Exiled avant Scarface aurait donc changé le visuel lourd d’un joueur
n’ayant pas choisi de modèle précis.

Les **dix modèles par défaut du LOT09 sont désormais fixés par leur identité**.
Une sélection enregistrée reste prioritaire. Pour un catalogue réduit qui
ne contient plus le modèle par défaut, le repli cherche une entrée de la
même famille. Les dix correspondances ont été comparées au catalogue du
commit de départ ; deux tests couvrent la sauvegarde ancienne et le
catalogue réduit.

### Candidats différés après examen

| Candidat | Motif du report |
| --- | --- |
| Lance Cracked Tusk | Une géométrie différente du Combistick City déjà présent n’a pas été démontrée. |
| Oni Chain Whip | Les images montrent un mécanisme au poignet replié ; son rendu et sa géométrie déployée doivent être établis. |
| Norse Hammer et Battle Axe PHG | Les références de détail accessibles dans ce lot ne montraient pas les armes entières. |
| Canon de poignet Assassin | Un ancrage fonctionnel au poignet doit être prévu. |
| Flintlock Golden Angel | Un profil de pistolet à un coup doit être développé. |

Ces six candidats n’ont pas été générés. Ils restent distingués du refus
effectif de la vue de dos Chasseresse.

## Vérification de la livraison

- **180 tests communs réussis**, aucun échec, test ignoré ou annulé, en
  **38,6 secondes**. Les entrées modifiées sont restées identiques pendant
  l’exécution. Le journal et la commande exacte sont conservés.
- **56 PNG d’arsenal vérifiés**, représentant **59 954 110 octets natifs**.
  Les trois revues des lots 08 à 10 et leurs sept images retenues sont
  rapprochées du catalogue.
- **17 PNG de corps vérifiés**, avec dimensions, empreintes et transparence ;
  couverture recalculée depuis le module utilisé par l’interface.
- Lint ciblé sans erreur ni avertissement ; typechecks ciblés des corps et
  de l’arsenal sans diagnostic.
- Revue indépendante des huit vues de corps et des deux armes. Les dix
  PNG restent `generated-unvalidated` et `not-certified-1-to-1`.

Les 44 tests spécialisés d’arsenal et les 13 tests spécialisés de corps
recoupent la passe commune de 180 : leurs totaux ne s’additionnent pas.

**Limites de validation :** aucun exécutable de navigateur compatible n’a été
trouvé ; aucun nouveau téléchargement n’a été tenté. Aucun parcours
interactif de la personnalisation n’est déclaré validé dans ce lot. Le build
global de production n’a pas été requalifié. Les pivots, prises d’armes,
faces cachées, raccords animés et fidélité artistique 1:1 nécessitent encore
une validation adaptée. La livraison reste une continuation de la PR en
brouillon ; les contrôles GitHub sont à relever sur le commit effectivement
publié, séparément des résultats locaux ci-dessus.

## Prompts et preuves

- [Bilan commun et empreintes des dix images](../production/customisation-lot10/verification.json)
- [Journal des 180 tests](../production/customisation-lot10/verification-tests.log)
- [Couverture des corps](../production/customisation-lot10/body-runtime-coverage.json)
- [Contrat de présentation des vues](../production/customisation-lot10/body-runtime-integration.md)
- [Prompts et résultats Ancien](../production/customisation-lot10/body-generation-elder.json), [Chasseresse](../production/customisation-lot10/body-generation-huntress.json) et [Jeune sang](../production/customisation-lot10/body-generation-young.json)
- [Revue croisée des huit vues](../production/customisation-lot10/body-art-cross-review.json)
- [Prompts, références et revue des armes](../production/produced-arsenal/lot10-generated-review.json)
- [Revue indépendante des armes](../production/customisation-lot10/arsenal-art-cross-review.json)
- [Vérification de l’arsenal](../production/produced-arsenal/lot10-pipeline-verification.json)
- [Comparaison des dix modèles par défaut](../production/customisation-lot10/default-model-compatibility.json)
