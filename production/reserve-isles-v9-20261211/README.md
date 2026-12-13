# Réserve V9 — projections des modèles natifs des Isles

## Livrable graphique

Huit modèles existants ont chacun deux exports PNG transparents : **profil** et
**trois-quarts**. Les seize images sont dans
`public/game/assets/reserve-isles-v9/`. Le manifeste de fonctionnement est
`app/game/data/reserveIslesNativeArtV9.json`.

| Modèle | Longueur native retenue | Vue profil | Vue trois-quarts |
| --- | ---: | --- | --- |
| Ours brun | 2,2 m | `ours-brun-side.png` | `ours-brun-quarter.png` |
| Loup | 1,5 m | `loup-side.png` | `loup-quarter.png` |
| Cerf | 2,0 m | `cerf-side.png` | `cerf-quarter.png` |
| Sanglier | 1,4 m | `sanglier-side.png` | `sanglier-quarter.png` |
| Jaguar | 1,9 m | `jaguar-side.png` | `jaguar-quarter.png` |
| Crocodile | 3,6 m | `crocodile-side.png` | `crocodile-quarter.png` |
| Lion | 2,4 m | `lion-side.png` | `lion-quarter.png` |
| Buffle | 2,8 m | `buffle-side.png` | `buffle-quarter.png` |

Les dimensions sont celles de `app/game/data/islesModelsV1.json`. Les fichiers
GLB sont les modèles du projet, produits précédemment avec Meshy puis optimisés
par `scripts/build-isles-models-v1.mjs`. Ce lot n'ajoute ni génération artistique,
ni changement de texture, de géométrie ou d'anatomie.

![Deux vues fixes des huit animaux](contact-sheet.png)

## Rendu et appui au sol

Le générateur emploie la version de Three verrouillée par le projet et son
`GLTFLoader`. Il reprend la normalisation de `islesSceneV1.ts:withModel` :
maximum de l'étendue horizontale ramené à la longueur native, centrage X/Z et
minimum Y à zéro. Les matériaux et textures originaux restent utilisés.

Les deux caméras sont orthographiques et distinctes. Le profil regarde depuis
le côté −X sans plongée ; le trois-quarts regarde depuis le vecteur
`[-1, 0.60, 1]`. Le +Z avant du modèle apparaît à droite dans les deux exports.
Le moteur peut ensuite retourner horizontalement la vue pour une orientation
à gauche ; ce miroir ne constitue pas un troisième angle de caméra.

Chaque modèle conserve le même nombre de pixels par mètre dans ses deux vues.
Le manifeste donne un rectangle source, une largeur/hauteur de référence et le
**pivot projeté de l'origine au sol**. Dans la vue en trois-quarts, ce pivot se
trouve au centre de l'empreinte, entre les pieds. Il ne faut pas le remplacer
par le pixel le plus bas, qui correspond à un appui plus proche de la caméra.
Les deux vues partagent la même boîte de référence pour conserver une échelle
uniforme pendant leur sélection.

L'éclairage reprend les valeurs diurnes de la scène native : hémisphère
`#dfeee6/#3b4a32` à 1,1, soleil `#fff1d6` à 1,8 et ambiante blanche à 0,15.
Aucun sol, filtre de vision, effet de camouflage, ombre de réception ou décor
n'est inscrit dans les PNG. Leur fond est un canal alpha réellement transparent.

## Reproduction et contrôle

```bash
node scripts/render-reserve-isles-native-v9.mjs
node scripts/render-reserve-isles-native-v9.mjs --check
```

Le premier appel utilise Chromium local. `RESERVE_ART_CHROMIUM` peut fournir son
chemin explicite ; l'exécutable `/tmp/chromium` est utilisé s'il est déjà présent.
Le script n'installe aucun navigateur ni dépendance. Le second appel relit les
octets des GLB et PNG, sans ouvrir de navigateur ni réécrire les exports.

La génération de cette reprise et `--check` ont réussi pour les huit sources et
les seize images. Le reçu `export-receipt.json` conserve les empreintes des
sources et sorties, les dimensions, le nombre de pixels visibles/opaques et
transparents, ainsi que l'absence d'erreurs de page et de ressource.

Contrôles effectués :

- Chaque GLB correspond au chemin et à la longueur de sa définition native.
- Chaque PNG contient des pixels opaques et transparents réels.
- La silhouette entière conserve douze pixels de marge transparente après
  découpe, sans doigt, patte, corne, bois ou queue coupés.
- Les deux angles ont des contenus distincts, une échelle commune et un pivot
  mesuré par projection de la caméra.
- La planche a été inspectée : espèces reconnaissables, textures conservées,
  avant à droite et appuis cohérents avec les deux projections. Elle représente
  une revue technique par l'assistant, pas une approbation artistique humaine.

Les vérifications de chargement DOM/Canvas, de capture, de stase, de largage et
de reprise relèvent des recettes de fonctionnement V9. Ce reçu de rendu ne les
déclare pas réussies à leur place.

## Limites gardées ouvertes

Les huit GLB contiennent **zéro skin et zéro animation**. Les exports sont des
poses fixes. Les cycles de locomotion, attaque, impact, chute/mort, contention
vivante et stase restent à produire et à vérifier séparément. Le statut reste
`human-review-pending`.

Ce lot conserve les modèles natifs du jeu. Il n'atteste aucune fidélité
canonique à une créature ou à une scène de film. Il ne doit pas être assigné
automatiquement aux espèces voisines, aux variantes teintées, aux modèles
agrandis ou aux personnages uniques à partir d'une simple ressemblance de nom.

Fiche de relecture culturelle : **référence** — modèles terrestres natifs des
Isles ; **point de vue** — caméra latérale ou en trois-quarts ; **usage du clan** —
présentation de la prise dans le système existant, sans ajout de règle d'honneur ;
**geste lisible** — pose fixe de l'animal, sans prétention de comportement nouveau ;
**conséquence** — identité et statut vivant/mort restent pilotés par la simulation.
