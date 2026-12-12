# Canopy V261 — mouvement continu des ailes

## Défaut de la présentation V260

V260 raccordait quatre illustrations récupérées à la montée et à la descente
du véhicule. Le fondu entre deux poses superposait leurs contours pendant le
mouvement. Les appuis du pilote étaient résolus, mais les ailes pouvaient
apparaître en double.

V261 utilise la seule illustration déployée comme texture d'un maillage
animé en deux dimensions. La silhouette évolue continûment depuis cette
source. Le fichier PNG reste strictement inchangé ; les trois autres poses
V260 restent conservées comme études et preuves historiques. Le renderer
actif ne les télécharge plus pour cette animation.

## Pose et dessin

Les deux ailes disposent d'un pivot, d'un secteur texturé et d'un contour
mesurés sur le master. L'ouverture fait varier continûment leur angle de
déploiement. La transformation conserve le rayon des sommets par rapport au
pivot, leur ordre et l'orientation des triangles. Le repli produit un faisceau
resserré, sans interpoler l'opacité d'un deuxième dessin.

Le harnais, les points d'appui, la traverse centrale, les attaches et les
colliers des articulations restent fixes. La texture mobile et la zone
retirée du corps utilisent **la même intersection de masque et de secteur**.
Un pixel situé hors du secteur mobile reste donc sur le corps, au lieu de
disparaître puis de revenir au dernier instant.

La revue indépendante a détecté cette dernière erreur sur une première
version : 611 pixels opaques réapparaissaient brutalement à la fin de la
transition dans la recette isolée. La partition a été corrigée, et une garde
sur le raster près des racines complète désormais les tests de géométrie.
Les résultats avant et après restent distingués dans les preuves V261.

Le rendu comporte 28 triangles. Les subdivisions radiales du premier
prototype ont été retirées : dans ce calcul, tous les points d'un même rayon
suivent la même transformation linéaire et ces subdivisions étaient
redondantes. Les trajectoires et le repli restent identiques, avec moins de
commandes de dessin et moins de coutures d'anticrénelage.

## Horloge, chargement et mémoire

L'horloge de présentation V260 est conservée. Elle suit les ticks de la
simulation et l'occupation du véhicule : ailes déployées à vitesse nulle
lorsque le pilote est monté, repli au stationnement, inversion continue lors
d'une remontée, pause au même tick et passage direct à la cible pour les
mouvements réduits. Aucune valeur n'est ajoutée à la sauvegarde.

Le master doit être décodé en 1 536 × 1 024. Une source absente, incomplète ou
de mauvaises dimensions conserve la nacelle historique complète, avec ses
propres appuis. La recette injecte une erreur de chargement sur ce master,
puis vérifie la récupération de la même URL après rechargement.

Les masques des deux ailes sont calculés une seule fois par image décodée et
partagés entre les vues. Chaque canvas propriétaire conserve une seule
surface de composition réutilisable de 768 × 512 pixels. La pose totalement
ouverte rend directement le master. Un nouveau propriétaire conserve son
propre état de composition ; une nouvelle image décodée invalide les anciens
pixels même si la progression n'a pas changé.

Le rendu conserve les coordonnées source du harnais. La surface plus petite
ne change donc ni l'assise, ni les prises, ni les étriers, ni la géométrie du
personnage. Il ne s'agit pas d'une réduction des longueurs corporelles.

## Vérification

Les preuves et captures sont dans
`production/freeroam-continuation-v261/canopy/` et `canopy-rig/`.

`tests/canopy-wing-rig-v261.test.mjs` vérifie :

- le SHA-256 et les dimensions du master intact ;
- la disponibilité exacte de la source ;
- 194 états de maillage, soit 2 716 triangles finis et correctement orientés ;
- la conservation des rayons, le retour à la géométrie source et l'absence de
  saut angulaire dans les états échantillonnés ;
- les caches par propriétaire et par image, leur réutilisation et leur
  invalidation au remplacement de l'image décodée.

La recette `scripts/qa-canopy-wing-rig-v261.mjs` exerce le véritable renderer
de transport et les véritables actions de déplacement. Elle couvre 112
compositions — six corps natifs et deux variantes, deux sens et sept degrés
d'ouverture — puis la descente, le repli, la pause, la remontée, les mouvements
réduits et la panne de source.

Une comparaison visuelle affiche le fondu V260 et la déformation V261 au même
degré d'ouverture. La mesure de coût inclut une lecture de pixel qui force
le navigateur à terminer son travail de rasterisation ; un simple temps de
soumission des commandes n'est pas présenté comme le coût complet du rendu.
Le rapport précise le navigateur, la surface, les échantillons et les
limites. Ce banc isolé en rendu logiciel ne constitue pas une mesure de FPS
du jeu complet.

Le passage final du 10 décembre à 13:18 UTC, conservé dans
`canopy/browser/attempts/2026-12-10T13-18-41.884Z/report.json`, donne :

| Composition isolée, lecture de pixel comprise | Médiane | 95e centile | Maximum observé |
| --- | ---: | ---: | ---: |
| Fondu V260 | 5,2 ms | 7,9 ms | 47,5 ms |
| Déformation V261 | 10,2 ms | 14,3 ms | 96,4 ms |

Chaque série conserve 100 mesures après 20 images de chauffe, sur une surface
de 768 × 512 pixels. V261 coûte donc davantage sur ce banc lorsque la pose
change. La réutilisation de la composition à progression constante et le
retour direct au master totalement ouvert limitent le travail répété, sans
constituer une preuve de performance du jeu sur une machine physique. La
validation en scène sur le matériel cible reste à effectuer ; cette livraison
ne revendique pas un gain de FPS.

Le contrôle de fin d'ouverture compare la pose `0.999999` à la pose `1` :
**zéro pixel opaque perdu et zéro pixel opaque ajouté**. Il reste 134 pixels
dont l'alpha diffère de plus de 64 niveaux, avec un écart maximal de 91,
attribuable aux bordures rasterisées ; il ne s'agit pas d'une égalité RGBA
de toutes les frontières anticrénelées.

## Portée artistique

Le Canopy reste une création originale du projet, en état
`generated-unvalidated`. Cette animation est une déformation texturée en 2D :
elle peut raccourcir visuellement des largeurs et modifier la courbure
apparente pendant le repli. Elle ne modélise pas des baleines rigides en 3D,
une membrane d'épaisseur connue ou les faces cachées du mécanisme.

La pose repliée de ce rig n'est pas une nouvelle reproduction certifiée de
l'illustration repliée V260. Le mouvement, les petits ornements végétaux et
les surfaces inversées restent sujets à revue artistique. Le portage compact
au dos, ses gestes d'installation/retrait et une physique de vol sont toujours
des travaux distincts, non produits par cette continuation.

## Relecture culturelle

Référence : le Canopy original du projet. Point de vue : le pilote utilise
son équipement de traversée. Geste lisible : les ailes suivent la mise en
service ou le stationnement, avec une assise stable. Conséquence : animation
de présentation, sans nouveau rite, privilège de clan, coût ou bonus de
déplacement.
