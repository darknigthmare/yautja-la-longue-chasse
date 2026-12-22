# Biomask V6 — pose physique, image native et contact

## Contrat de présentation

Le mouvement conserve le biomask et sa texture existants. La position `ground`
reste le point d’appui et d’identité utilisé par les contacts. Le mouvement
optionnel fournit deux données de présentation : `angle`, en radians, et `lift`,
en pixels monde. Un déplacement positif de `lift` monte dans le monde.

| Chemin | Application du mouvement | Point d’appui conservé |
| --- | --- | --- |
| Hunt, dessin natif | Quatrième argument optionnel de `biomaskGroundMatrixV1` ; angle ajouté après le fitting, translation verticale de `-lift`. | `mask.ground` |
| Hunt, collision | `createBiomaskGroundColliderV4` transmet `mask.groundMotionV6` à cette même matrice et transforme les coins de l’alpha mesuré. | `collider.ground` |
| Isles, image native | Le bitmap objet reste neutre ; `entity.biomaskMotionV6` transforme le plan déjà attaché. | Position du parent Three |
| Isles, collision | `createIslesGroundMaskSurfaceV5({ ..., motion })` reconstruit l’enveloppe depuis les coins de `source.alpha` non modifié. | `surface.ground` |
| Récupération | `operation.groundAngleV6`, capturé par le cycle au début du geste, reste disponible après le transfert au rangement. | `operation.ground` jusqu’à la fin du geste |

L’angle physique est ajouté comme angle monde : il n’est pas multiplié par le
facing du chasseur. Le réglage de fitting et la texture sélectionnée restent
ceux du chemin natif. Aucun recalcul de condition, changement d’identité ou
avancement de simulation ne dépend du rendu.

## Repères Isles

Le plan natif mesure 2,4 × 3,2 mètres pour un bitmap 384 × 512 pixels, soit
160 pixels par mètre. Son grip est `(width / 2, footY)` dans le bitmap.
Pour un coin source `(x, y)`, on note `dx = x - width / 2` et `dy = y - footY`.
Avec l’angle `a` et la hauteur `lift`, les coordonnées locales sont :

```text
x_local = (cos(a) * dx - sin(a) * dy) / 160
y_local = (lift - sin(a) * dx - cos(a) * dy) / 160
```

Le canvas descend sur Y, alors que Three monte sur Y. La rotation locale Z du
plan vaut donc `-a`. La position de son centre est tournée elle aussi, autour du
grip au pied du parent, puis relevée de `lift / 160`. Tourner le plan uniquement
autour de son centre aurait déplacé le masque par rapport à son point d’appui.

L’enveloppe de contact retient le minimum et le maximum des coordonnées Y
transformées. Son rayon horizontal est le maximum des distances absolues X
des coins transformés. Cette enveloppe contient le billboard à tous les yaws
de caméra ; elle ne change pas lorsque la caméra tourne. Elle reste une boîte
de gameplay 2,5D, mesurée depuis l’alpha, avec les limites déjà documentées pour
V5 : les trous transparents à l’intérieur de l’enveloppe ne sont pas testés
pixel par pixel et cette boîte ne représente pas un casque volumétrique 3D.

`source.alpha`, `source.footY`, `source.width` et `source.height` décrivent
toujours le bitmap neutre. Un tick ultérieur peut reconstruire la surface avec
ces mesures et le mouvement courant, sans accumuler une ancienne rotation et
sans effectuer une nouvelle lecture de pixels.

## Transfert du sol vers la main

Le dessin au sol de Hunt utilise déjà le facing canonique `+1`, afin de rester
immobile lorsque son propriétaire se retourne. La récupération utilise la
même orientation du masque, y compris quand le chasseur regarde à gauche.
L’IK et la paume conservent le facing du chasseur. Cela supprime le retournement
instantané qui serait autrement visible au tick du pickup.

L’angle capturé reste constant pendant l’approche de la main. Après le pickup,
il décroît doucement vers zéro sur la même fraction de trajet que le transfert
du grip vers le rangement. L’angle ne disparaît pas lors de l’effacement de
`groundMotionV6` par le cycle : il appartient alors à l’opération sauvegardée.
L’image garde donc sa pose au transfert, puis se remet dans sa position de
rangement. Les lectures répétées et l’option de mouvement réduit ne changent
ni l’état physique ni le point de contact.

La récupération d’un masque encore en mouvement reste sous l’autorité du
cycle V6 et des contrôles du terrain ; cette couche présente le geste admis.

## Cache et périmètre des vérifications

La clé de copie native Isles dépend de l’identité du masque, de sa condition,
de son emplacement logique et de la palette de vision. Le déplacement, la
rotation, le rebond, le yaw et le curseur du geste ne déclenchent pas une
nouvelle peinture, une lecture d’alpha ou une mise à jour de texture GPU. Un
changement de peintre propriétaire continue à remplacer la copie selon le
cycle de ressources existant.

Les suites ajoutées sont :

- `tests/biomask-ground-presentation-v6.test.mjs` : 5 scénarios. Ils contrôlent
  les matrices et les coins de collision, plusieurs échelles et facings, la
  hauteur réelle des interceptions, la capture et la reprise de l’angle et
  l’égalité de toute la matrice au pickup.
- `tests/isles-ground-mask-presentation-v6.test.mjs` : 4 scénarios. Ils
  contrôlent les signes des repères, la reconstruction de l’alpha, la hauteur
  des tirs et la vraie closure `renderGroundMask` extraite du source. Le plan
  Three parcourt 90 poses physiques/yaws avec une seule peinture et une seule
  lecture d’alpha ; le changement de condition ou de vision invalide la copie.

Le harnais Isles utilise un plan Three réel déjà attaché et une source d’alpha
explicitement synthétique. Il vérifie la transformation et le cache, sans
revendiquer un décodage des textures artistiques, une capture WebGL ou une
validation visuelle navigateur. Les suites historiques de présentation V1 et
de contact V4 complètent la régression ciblée. Les commandes, sorties brutes,
versions et empreintes des fichiers sont conservées dans
`production/biomask-lifecycle-v6/presentation/`. Aucun build global n’appartient
à ce lot.
