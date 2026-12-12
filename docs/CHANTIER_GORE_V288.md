# Gore V288 — couronnes de référence et contacts de prélèvement

**11 décembre 2026 — continuation de V287, PR #317.**

V288 rapproche trois vues de dents de leurs références déjà présentes dans le
jeu et raccorde trois contacts de bouche aux sprites de mort. Les prélèvements
gardent la même identité physique jusqu'au rangement en réserve. Le détail des
preuves est dans [production/hunt-feedback-v288](../production/hunt-feedback-v288/README.md).

## Résultat intégré

| Pièce | Modification V288 | État maintenu |
| --- | --- | --- |
| Défense terminale de mandibule Bad Blood, brute | Nouvelle génération de référence retenue après trois tentatives ; crête supérieure plus proche et silhouette améliorée | Même identifiant, pivot, axe et longueur physique |
| Croc avant-centre Hell-Hound, brut | Contour de 64 points appliqué aux pixels de la mâchoire V285 | Même pièce ; aucun nouveau PNG de jeu |
| Même croc nettoyé | Second contour de 64 points sur la mâchoire V284 | Cette base sert nettoyage, traitement, séchage et montage |
| Défense Bad Blood nettoyée et dent Drone brute/nettoyée | Illustrations V287 conservées | Les anciens fichiers et leurs limites restent documentés |

Cela représente **un nouveau PNG de jeu**, **deux découpes au rendu** et
**trois remplacements d'identifiants visuels existants**. Le registre cumulé
contient 24 entrées logiques, utilisant 22 PNG distincts. Ces nombres ne créent
aucune pièce supplémentaire, récompense ou permission de récolte.

### Fidélité aux références

Le nouveau Bad Blood conserve la toile source de 1024 × 1536 et les repères
`(592,902)` → `(392,1272)`. L'écart entre la crête retenue et sa frontière source
interprétée passe d'environ 17 à 3 pixels. Le recouvrement mesuré de la couronne
passe de 0,9358 à 0,9583. Il s'agit d'une amélioration de génération, avec des
différences locales de texture et une incertitude sur le contour manuel.

Les cinq essais Hell-Hound n'amélioraient pas suffisamment ensemble la forme et
les fissures. Les deux vues actives dessinent donc les PNG parents inchangés
sous leurs contours mesurés. Le contrôle Canvas final retrouve **11 919 pixels
intérieurs bruts et 11 317 nettoyés strictement identiques en RGBA** à leurs
sources ; aucun pixel visible ne fuit au-delà de la bande de bord de deux pixels.
Les bornes alpha mesurées correspondent exactement aux deux enregistrements.
La frontière sombre émail/gencive reste estimée à environ ±3 pixels : cette
preuve de texture ne supprime pas l'incertitude du contour.

Les douze images de référence, trois classeurs disponibles et six documents de
bible ont été rapprochés dans
[CHANTIER_GORE_V288_REFERENCES.md](CHANTIER_GORE_V288_REFERENCES.md).
Ce sont des références du projet, et non une nouvelle certification sur des
captures de film. Les six états conservent `generated-review-draft` et une revue
artistique humaine non attestée.

## Rendu et anatomie

`huntTrophySpriteDataV288.ts` fournit les trois remplacements au registre cumulé.
Le renderer Canvas et le composant SVG d'atelier lisent le même contour source.
Chaque SVG utilise son propre identifiant de `clipPath`, pour éviter que deux
aperçus ne partagent accidentellement une découpe.

Le sélecteur vérifie la référence parente, son espèce, sa pièce, son image, son
SHA, ses dimensions et ses stades. La ressource de l'enfant doit appartenir à
la ressource du parent. Une relation ambiguë, une image incompatible ou un
contour invalide conserve le secours existant. Les parents privés de leur dent
gardent leurs images partielles V286 et leur cadrage original.

Les nouvelles coordonnées de contact appartiennent aux cellules de mort, et
suivent leur transformation réelle au sol ou en suspension :

| Proie | Point dans la cellule 256 × 192 | Interprétation |
| --- | --- | --- |
| Bad Blood | `(184,173)` | Bord visible du bas du visage masqué |
| Drone | `(183,170)` | Limite visible de bouche fermée |
| Hell-Hound | `(211,123)` | Surface antérieure de bouche, distincte de la charnière de mâchoire |

Les trois points correspondent à des pixels opaques des atlas épinglés par
SHA. Ils ne représentent pas des racines cachées. **Aucun masque de suppression
de dent n'est ajouté au cadavre aplati** : cette petite pièce n'y est pas encore
isolée par une référence visuelle suffisante.

La longueur de couronne reste dérivée du parent. Dans la recette de terrain,
elle vaut environ 3,5145 unités pour Bad Blood, 2,2486 pour Hell-Hound et 0,1648
pour le Drone. Ce dernier reste subpixel et ne produit aucun pixel visible dans
les échantillons de tenue et de victoire enregistrés. Son aperçu d'inspection
à l'atelier reste plus grand ; son objet physique n'est pas agrandi.

## Validation locale finale

| Vérification | Résultat et portée |
| --- | --- |
| Node | **285/285**, 22 fichiers ; aucun échec ni test ignoré |
| TypeScript strict ciblé | **5 fichiers modifiés**, 1 128 sources résolues, zéro diagnostic |
| ESLint | **19 fichiers**, zéro erreur et zéro avertissement |
| Chromium 153 | **29 contrôles de parcours**, zéro erreur de page ou ressource |
| Terrain natif | **6 rencontres / 18 échantillons / 48 contrôles** : les trois espèces au sol et suspendues |
| Découpe source | **2 contrôles raster**, 23 236 pixels intérieurs RGBA exacts |
| Images | **17 PNG de preuve**, dont 8 scènes complètes à 1280 × 720 et 2 planches de comparaison |
| Traçabilité navigateur | **890 sources et 22 PNG actifs inchangés**, 77 ressources servies vérifiées |

Les rencontres utilisent de vrais dommages, les admissions de rites, `stepGame`,
le portage, la suspension, les gestes, le solveur de rig et les victoires de
production. La suspension provient d'un véritable reçu de hissage sur le
support existant ; aucune coordonnée de support ou main n'est injectée pour
forcer l'acceptation. Les acteurs, leur placement initial et les graines sont
contrôlés. Les rendus complets utilisent le fond et les textures de jungle
existants, mais cette fixture ne constitue pas un parcours intégral de campagne
ni une qualification de tout le HUD React, de l'audio ou de tous les appareils.

L'atelier reçoit **six objets issus de trois donneurs** : chaque dent d'abord,
puis son parent privé de cette même dent. Il termine **24 travaux et 90 gestes**,
débitant **84 marques** sur les 200 initiales. L'outil conserve ses six reçus
pour une condition finale de 70/100. Les six groupes d'archive gardent leurs
qualités et leurs empreintes anatomiques, après un rechargement puis une
fermeture/réouverture de page dans le même contexte. Les tentatives de répéter
un geste, un retour ou un archivage n'ajoutent rien.

Le devis d'honneur de retour est 9 pour les trois donneurs. Cette recette ne
revendique pas un règlement complet des récompenses de mission.

## Corrections des bancs existants et CI

Trois anciens bancs échouaient sur l'état cumulatif du jeu : catalogue figé à
V112, attentes de profils de corps dépassées et dépendance de victoire absente
du contexte VM. Ils suivent maintenant les fonctions et catalogues réels ;
les refus, l'unicité physique, la conservation et le dépôt restent vérifiés.
Leurs **82 cas** sont compris dans les 285 tests finaux.

Les workflows `dev-travel` et `gameplay-cloud-v94` incluent l'art V288, ses trois
JSON nécessaires et les trois nouveaux tests. Leur configuration ne constitue
pas une conclusion de CI distante. Le candidat d'inventaire produit pour V287
ne couvre pas ce nouvel arbre ; aucune égalité de manifeste n'a été contournée.
Voir [ci-diagnostic.md](../production/hunt-feedback-v288/ci-diagnostic.md).

La publication vise la branche existante de la PR #317, qui reste en brouillon.
Elle ne vaut ni fusion sur `main`, ni déploiement manuel en production.

## Suite à prioriser

1. Obtenir des vues de mort et de bouche où les petites dents sélectionnées sont
   réellement visibles, puis mesurer leurs masques de retrait individuels.
2. Affiner les derniers écarts Bad Blood et les frontières Hell-Hound sur des
   références plus détaillées ; garder la revue artistique distincte des tests.
3. Étendre ces recettes aux autres petites pièces et morphologies déjà admises,
   puis qualifier la continuité dans une chasse complète et les contrôles CI
   sur la tête publiée.
