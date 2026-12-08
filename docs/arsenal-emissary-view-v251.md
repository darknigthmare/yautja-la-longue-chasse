# V251 — Choix cosmétique de la vue Emissary #2

## Résultat et provenance

Le choix `emissary2-neca-rifle-view` utilise l’image existante `emissary2-rifle-packout-view-neca.png`. Il conserve la famille de jeu `rifle`, ses statistiques et son contrôle d’équipement. L’action du catalogue sélectionne une apparence ; porter le fusil passe toujours par l’arsenal normal. La présence de cette apparence ne déverrouille pas la famille et ne donne aucun objet supplémentaire.

Le groupe historique `emissary-neca-rifle` conserve son identité, son image #1 par défaut, ses deux références et son image #2 de rôle `alternate`. Le manifeste de production explique que ce groupe venait d’un rapprochement provisoire de deux vues publiées dans LOT06, sans certification de leur identité physique. Ce rôle ne qualifiait pas l’image #2 de composant incomplet. L’inspection du PNG montre une arme complète, crosse et poignée comprises.

La [publication primaire NECA du 24 juin 2019](https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-emissary-predator-3) confirme la présence d’un rifle dans les accessoires d’Emissary #2. Elle ne permet pas de déclarer une arme physique différente de celle d’Emissary #1. Le nouveau choix porte donc sur la présentation cosmétique, sans inventer une distinction d’arme canonique.

Le [manifeste additionnel V251](../production/arsenal-v251/explicit-view-models.json) précise l’image, sa référence exacte et son SHA-256. Les sources cumulatives LOT07 restent inchangées. Aucun PNG n’est ajouté, modifié ou redessiné.

## Calage sur l’image retenue

| Repère | Coordonnées de l’image native | Vérification |
|---|---|---|
| Image | 968 × 1 624 pixels | SHA-256 `6f1056c7e886f224cb81408a90e78ffdea4abac9e541f09fe95a6425748fe486` |
| Poignée arrière | `(390, 1233)` | Repère historique conservé ; alpha du pixel 252/255 |
| Bouche | `(548, 32)` | Centre de la lèvre supérieure visible ; alpha 250/255 |
| Axe du canon | `(0, −1)` dans l’image | Orientation montante du canon réellement observée |
| Transformation existante | Rotation 90°, grande dimension 140 pixels du rig | L’axe source devient +X ; échelle et point de prise restent inchangés |

Ces valeurs sont des coordonnées de dessin pour le rendu. Elles ne constituent pas des dimensions physiques ni une validation artistique humaine. Le seul enrichissement des métadonnées de l’image historique est le point `muzzle`. Le [rapport de préservation](../production/arsenal-v251/preservation-report.json) établit que les **120 anciens modèles et les 139 identités/empreintes d’images** sont conservés ; un seul modèle cosmétique est ajouté.

## Construction et sauvegardes

L’étape `include_explicit_view_models_v251` du builder lit le manifeste additionnel. Elle exige une image alternative du groupe source, la référence exacte, le bon SHA-256, la poignée historique et une bouche valide. Elle refuse un composant, fourreau, support ou effet, une collision d’identité, une mauvaise source et un axe ne correspondant pas à celui du tir. Elle ne change pas les rôles dans l’ancien groupe.

Le rebuild a également révélé deux omissions de prise en charge des sources V250 : les trois corps d’observation sont exportés sous `user-body-observations-*/…/compiled`, et Hornhead réutilise l’épée déjà présente sans réexporter cette arme. Le lecteur accepte maintenant ces sources et la réutilisation d’une identité d’arme déjà existante. Il refuse toujours une référence inconnue et une source compilée manquante. Les manifestes de corps n’ont pas été modifiés.

Les anciennes sauvegardes qui choisissent `emissary-neca-rifle` continuent d’afficher #1. Choisir #2 dans la forge reste annulable ; après confirmation, le modèle survit à la normalisation et au rechargement. Revenir au groupe historique reste possible.

## Preuves de visée et de tir

La passe de **63 tests ciblés**, enregistrée dans le [journal de contrôle](../production/arsenal-v251/behavioral-tests.log), comprend 36 contrôles d’atelier, 15 contrôles de visée/tir et 12 contrôles du pipeline. Elle ne s’ajoute pas aux anciens totaux de 29 ou 34 tests : ces suites antérieures sont reprises dans ce total.

Pour le choix #2, la suite exécute les fonctions de production extraites de `HuntCanvas.tsx` et le rendu réel `HunterRigPreview` :

- Deux orientations et trois angles : la transformation du PNG dans le DOM et dans Canvas conserve la même poignée et oriente l’axe montant observé du canon vers la direction de visée.
- **24 tirs** : visée active ou inactive, deux orientations, trois angles et deux échelles du joueur. Le projectile naît au point de bouche effectivement dessiné par la matrice Canvas, avec une tolérance de comparaison de `1e-8` pixel.
- **16 changements de visée vers un pointeur**, comprenant retournements, deux distances et deux décalages verticaux. Le projectile progresse vers la cible depuis sa bouche rendue.

La suite complète couvre **10 armes à feu et 160 trajectoires vers un pointeur**, avec une erreur maximale de **0,000244305 pixel**, sous le seuil de 0,01 pixel. Elle teste aussi les canons d’épaule, la convention de l’ancien arc et les autres montages de poignet concernés. Ces mesures vérifient la géométrie des transformations et des tirs simulés, sans attester une fidélité artistique 1:1.

Le pipeline complet régénère le catalogue et vérifie les **139 PNG natifs** : dimensions, alpha, limites, octets et empreintes. L’ancienne collection reste présente avec tous ses modèles.

Dans la recette navigateur cumulée, le choix #2 a aussi passé la sélection, l’annulation, la confirmation et le rechargement sans équipement implicite. La dernière étape comprenant son équipement normal et le retour à #1 n’a pas abouti dans ce parcours : Chromium s’est arrêté, et une reprise complète ultérieure a échoué dès la navigation initiale. Ces arrêts et les sept étapes antérieurement observées sont [documentés séparément](customisation-arsenal-v251.md#vérification-réalisée).

La reprise ciblée `--emissary-only` **passe ensuite ses deux scénarios**, sans ressource manquante ni erreur JavaScript. Elle vérifie la persistance de #2 puis son équipement par l’arsenal normal, les visées droite et gauche dans le rig, le retour à #1, l’annulation et la confirmation après rechargement. Les captures des deux orientations ont été inspectées. Le [rapport ciblé réussi](../production/freeroam-modular-presence-20261208/official-arsenal-v251/emissary-interaction-report.json) conserve sa portée : les interactions sont contrôlées dans un navigateur neuf, sans le décodage forcé de toute la galerie, et le diagnostic du parcours cumulé reste disponible.

## Les neuf références avec image qui restent ouvertes

Les sept images autres que les gauntlets et le rifle ont été inspectées par un second agent en lecture seule. Les images et leurs SHA figurent dans l’[audit détaillé](../production/freeroam-modular-presence-20261208/official-arsenal-v251/remaining-asset-audit.json).

| Références | Constat sur les ressources et le runtime | Raccord encore nécessaire |
|---|---|---|
| Jungle Hunter — ordinateur de poignet | Deux vues complètes ; coque et capot fusionnés, projections de base différentes. Le modèle V132 existant dessine un prototype vectoriel V139 distinct de ces PNG. | Pièces compatibles, capot indépendant, charnière et ancrage au poignet. Lier simplement le prototype homonyme ne rendrait pas ces images utilisables. |
| City Hunter — ordinateur de poignet | Une vue ouverte complète ; coque et capot fusionnés. Aucun état fermé correspondant. | Vue fermée, découpe du capot, charnière et raccord au rig, en conservant le déblocage de campagne existant. |
| Lasershot — griffe amovible | Le PNG représente une main mécanique entière, doigts déployés et attache de figurine ; aucun modèle d’équipement ne le référence. | Remplacement de la main native, masquage, socket du poignet et pose de prise. Le grappin voisin est une autre pièce. |
| Golden Angel — fourreau | Référencé comme `sheath` par l’épée ; les sélections et calques runtime de l’arsenal ne dessinent pas ce rôle. | Ancrage dorsal, occultation et état coordonné avec l’épée rangée. Le repère générique `companion` n’est pas une greffe dorsale. |
| City Hunter — effet de canon | Image sans modèle propriétaire ; elle montre un blast de bouche avec embase. La voie d’effets actuelle de l’arsenal suit un projectile mobile. | Modèle City correspondant, ancrage au muzzle et fenêtre du tir. L’utiliser comme projectile changerait son rôle. |
| Feral — bouclier replié et déployé (2 références) | Brassard en perspective et disque de face, sans entrée commune, famille d’équipement ou commande reliée. | Ancrage au poignet, états et transition compatibles, puis comportement associé. Un changement arbitraire de PNG ne valide pas leur raccord. |
| Feral Camo Reveal — backpack | Vue arrière unique, sans sélection d’équipement dorsal ni montage correspondant. | Attache au torse, occultations par bras/dreadlocks et états de camouflage appropriés. |
| Feral Camo Reveal — dispositif médical | Instrument isolé ; le Medicomp possède déjà des phases de soin, mais aucune ne sélectionne ce PNG. | Socket de main et position d’application reliés à ces phases. Il ne devient pas automatiquement un nouveau gadget de ceinture. |

Après l’ajout de la vue #2, le catalogue officiel conserve **252 références à illustrer ou à relier** : ces **9 références avec images exactes**, plus **243 sans identité d’image retrouvée dans les manifestes inspectés**. Une image complète de corps, un nom apparenté ou une pièce d’un autre personnage ne remplace pas une preuve de correspondance.
