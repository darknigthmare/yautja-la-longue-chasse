# LOT13 — Alpha, armes nordiques PHG et personnalisation préservée

Date de travail : **5 décembre 2026**. Base : `6198593cf9357e267ae1f0a8d03ce7171a7dd69a`, branche `feat/customisation-arsenal-lot08`, suite de la PR brouillon [257](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/257).

## Résultat

Ce lot ajoute une étude équipée d’Alpha et deux armes disposant désormais de références intégrales exploitables : la **Viking Battle Axe** et le **Valkyrie Norse Hammer**. Les deux armes sont équipables par le catalogue existant, sauvegardées avec leur identité et utilisées par le combat de mêlée du jeu.

Il corrige aussi deux pertes de cohérence dans les éditeurs : un changement de gabarit conservait parfois un nom de personnage ou une corpulence incompatible ; un changement du nombre de wristblades remplaçait des pièces déjà personnalisées.

Les anciennes tenues humaines restent exclues des études proposées. Les images historiques, leurs identifiants, leurs calibrations et leurs preuves ne sont pas remplacés.

## Trois images natives retenues

| Ressource | Usage réel | Dimensions natives | Source principale |
| --- | --- | --- | --- |
| `classic-balanced-alpha-equipped-front-lot13.png` | Étude de face, exclusivement pour Alpha / Classique / Athlétique | 1024 × 1536 | Photo complète NECA `515754.jpg` |
| `viking-battle-axe-phg.png` | Modèle sélectionnable de la famille `heavy-melee` | 1025 × 1535 | Rendu de production Hexar / Head Hoppers, image 76 |
| `valkyrie-norse-hammer-phg.png` | Modèle sélectionnable de la famille `heavy-melee` | 1024 × 1536 | Rendu de production Hexar / Head Hoppers, image 77 |

**Quatre demandes de génération, trois PNG reçus et retenus, une demande refusée.** Aucun appel n’a été relancé, aucune transformation logicielle des pixels n’a été appliquée. Les trois PNG représentent **4 552 625 octets natifs**.

Les sources :

- [NECA, Alpha Predator — fiche officielle](https://necaonline.com/2020/01/predator-7-scale-action-figure-ultimate-alpha-predator-100th-edition-figure/) et [photo complète utilisée](https://eadn-wc04-13179453.nxedge.io/wp-content/uploads/2020/01/515754.jpg).
- [Hexar / Head Hoppers — rendus de production PHG pour IllFonic](https://hexarstudio.artstation.com/projects/WXwkzQ).
- [Annonce officielle Viking / Battle Axe](https://blog.playstation.com/2020/10/27/october-free-update-and-new-paid-dlc-arrive-in-predator-hunting-grounds/).
- [Annonce officielle Valkyrie / Norse Hammer](https://blog.playstation.com/2021/02/16/new-year-new-mode-new-content-for-predator-hunting-grounds/).

Les planches des armes montrent la tête, le manche et l’anneau terminal sur trois vues. Elles lèvent la limitation documentaire du LOT12, dont les portraits cachaient une partie de la géométrie.

### Alpha

L’association est volontairement précise : `alpha-neca-founder`, gabarit `classic`, corpulence `balanced`, face seule. Le PNG ne devient ni une étude générique de Classique, ni une illustration d’une référence PHG, ni une vue de dos inventée.

La silhouette équipée laisse apparaître la peau claire, les dreadlocks, les pièces de carapace, les gantelets, les protections de jambes et l’arme osseuse documentés. Les mains, les griffes, les pieds et la hampe sont entiers. La source est une figurine officielle ; son équipement insectoïde ne définit pas une nouvelle anatomie biologique.

La revue conserve les limites visibles : tête et cuirasse légèrement amplifiées, pose redressée, ornements et microtextures recomposés, marge basse courte. Il s’agit d’une **étude fixe de référence** ; le chasseur animé continue d’utiliser le rig existant et ses équipements personnalisés.

### Viking et Norse

Les nouveaux modèles suivent les fonctions existantes de sélection, de montage, de sauvegarde et de mêlée. Ils utilisent les statistiques actuelles de `heavy-melee` ; aucun nouveau déblocage, aucune nouvelle statistique ni famille de combat n’est inventé. Le modèle implicite des anciennes sauvegardes reste Scarface.

Le builder connaît maintenant le sous-type descriptif `hammer` et le raccorde à `heavy-melee`. Les prises sont des calibrations de travail : Viking `(482, 1030)`, Norse `(514, 1105)`, rotation du calque de 90°, longueur de travail de 155 pixels de rig, ancrage existant `(218, 229)`.

Les revues indépendantes relèvent des gravures, ligatures, usures et ajours recomposés. Les silhouettes, l’asymétrie de la hache, la tête double du marteau et leurs anneaux sont conservés. Les images restent **`generated-unvalidated`**, **`not-certified-1-to-1`**, **`humanArtValidated: false`**.

Le fond gris/bleu visible dans certains aperçus du PNG Norse correspond à du RGB sous alpha nul. La lecture des pixels et le compositing dans Chromium sur damier confirment qu’il n’apparaît pas à l’affichage. Aucune régénération ni suppression logicielle de fond n’a été nécessaire.

## Corrections des éditeurs

### Anatomie cohérente dès le brouillon

`selectHunterBodyV178` est la transition commune aux deux éditeurs. Elle conserve les cosmétiques et les choix d’arsenal, supprime une référence morphologique incompatible, retire une corpulence interdite et abandonne l’identité PHG lorsque le joueur choisit explicitement une anatomie installée.

Un profil compatible et une corpulence autorisée restent conservés. Une entrée inconnue n’altère pas le brouillon. Ainsi, Greyback ne reste plus associé à un Super, et le passage de Super Colosse à Jeune affiche immédiatement la corpulence par défaut autorisée.

### Nombre de wristblades sans perte de pièces

`setWristbladeCountV188` redimensionne seulement le montage choisi. Il conserve le boîtier, les couleurs, les identifiants retenus et leurs délais d’animation. Les nouveaux emplacements reçoivent des identifiants sans collision ; lorsqu’une série de délais existait, les nouveaux emplacements commencent à zéro.

Réduire le nombre conserve les préfixes des pièces et des délais. Choisir « Par défaut » retire uniquement la surcharge de ce bras. L’autre bras, les autres assemblages et le choix d’arme de combat restent conservés. Les nombres et côtés invalides ne modifient rien.

## État cumulé après LOT13

| Mesure | Total |
| --- | ---: |
| Équipements dans l’arsenal | **40** |
| Modèles d’armes / lance-filet | **39 / 1** |
| PNG d’arsenal | **59** |
| Visuels liés / ressources auxiliaires | **50 / 9** |
| Octets natifs d’arsenal | **63 116 662** |
| PNG de corps / études conservées | **26 / 12** |
| PNG / études de corps actifs | **5 / 5** |
| PNG / études de corps archivés | **21 / 7** |
| Couples morphologie-corpulence avec étude active | **3 / 17** |
| Profils nommés servis | **3** |
| Références PHG dédiées actives | **0** |
| Études actives à quatre angles | **0** |

Les six anciennes études en tenue humaine restent archivées, avec leurs vingt PNG. La tentative Berserker du LOT12 reste également archivée pour écart à sa référence. Ces archives ne sont pas comptées comme couverture active.

## Vérification

**148 tests distincts validés dans vingt fichiers de tests.** La première exécution a validé 146 tests ; deux étaient bloqués par des fichiers absents du checkout sélectif. Après restauration exacte depuis la base Git, les sept tests des deux fichiers concernés ont tous passé. Le rapport consolidé utilise le dernier résultat de chaque test, sans compter deux fois les tests rejoués. Aucun code produit ni assertion produit n’a été modifié pour résoudre ces absences.

Les contrôles couvrent les images natives et les manifestes, les identités d’équipement, le rendu des modèles, le vrai runtime de mêlée, les sauvegardes, les transitions anatomiques, les assemblages, les matrices du rig et la préservation des corrections de visée du LOT12.

**Neuf scénarios interactifs** utilisent les composants de production dans Chromium 141, à 1440 × 1100, avec le vrai sérialiseur de campagne et une clé de stockage de contrôle isolée :

1. Greyback vers Super, aperçu du brouillon puis confirmation et rechargement.
2. Super Colosse vers Jeune et retour à une corpulence autorisée.
3. Conservation de Puissant lors d’un changement compatible Feral vers Classique.
4. Retrait de l’identité PHG après choix explicite d’une autre anatomie.
5. Sélection, affichage et persistance d’Alpha.
6. Exclusion d’Alpha pour une autre corpulence ou le profil Jungle Hunter.
7. Nombre de lames 2 → 4 → 1 → Par défaut, avec conservation des pièces, couleurs, délais et de l’autre bras.
8. Équipement de Viking, affichage dans les deux orientations et rechargement.
9. Même parcours pour Norse.

Le parcours final ne comporte aucune exception JavaScript ni ressource manquante. Les captures sont des preuves des composants réels dans le banc de contrôle ; elles ne constituent pas un parcours complet de campagne ou un build de production requalifié.

TypeScript ciblé : **0 diagnostic**, huit racines et les déclarations officielles Next/CSS/images, **543 fichiers projet résolus**, **1 516 sources et déclarations**. ESLint ciblé : aucune erreur ; un avertissement préexistant sur l’emploi d’une image native dans le tiroir d’études.

Le navigateur temporaire a été installé hors du projet, dont les dépendances verrouillées sont conservées. La commande de reproduction et les empreintes des fichiers exercés figurent dans les preuves du navigateur.

## Préservation et limites restantes

L’audit compare les fichiers au commit de départ : **82 anciens PNG sur 82 identiques en bytes** (25 corps et 57 arsenal), 25 anciennes lignes de corps, sept politiques, 57 lignes visuelles et 38 anciennes entrées d’équipement profondément identiques. Les pivots, dimensions et coordonnées de sortie historiques restent intacts.

La demande Jungle Hunter a été refusée à la sortie du service, sans PNG et sans reprise. Aucune entrée runtime n’est créée pour une ressource absente. La source complète inspectée est documentée pour le suivi.

La fidélité 1:1 demeure un objectif de production et de revue humaine. Alpha n’apporte pas un rig directionnel complet, et les deux nouvelles armes réutilisent l’animation et l’équilibrage existants. La PR reste en brouillon ; ce document n’affirme ni fusion dans la branche principale, ni livraison de production.

## Preuves et fichiers

- [Rapport consolidé](../production/customisation-lot13/verification.json)
- [Résultats des tests distincts](../production/customisation-lot13/verification-tests.json)
- [Parcours navigateur](../production/customisation-lot13/browser/verification.json)
- [Entrées vérifiées dans le navigateur](../production/customisation-lot13/browser/tested-inputs.json)
- [Alpha et armes sur damier](../production/customisation-lot13/browser/native-alpha-compositing.png)
- [TypeScript ciblé](../production/customisation-lot13/typescript-verification.json)
- [Audit de préservation](../production/customisation-lot13/preservation-audit.json)
- [Revue des corps](../production/customisation-lot13/body-source-review.json)
- [Revue indépendante des armes](../production/customisation-lot13/arsenal-independent-art-review.json)
- [Production des armes](../production/produced-arsenal/lot13-generated-review.json)
- [Audit d’intégration de l’arsenal](../production/produced-arsenal/lot13-integration-audit.json)
- [Livraison LOT12 conservée](customisation-lot12-delivery.md)
