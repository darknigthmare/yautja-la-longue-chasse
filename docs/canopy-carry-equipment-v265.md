# Canopy V265 — préparation du portage et restrictions du guidage

## Résultat

Le choix d’une référence dorsale non raccordée ne bloque plus à lui seul un nouveau départ V265. Le précontrôle fournit les noms des équipements qui occupent réellement le dos et conserve séparément les références de l’atelier. Aucun choix d’apparence, objet d’inventaire ou équipement n’est retiré automatiquement.

Cette politique est explicitement sélectionnée dans le contenu du départ par `canopyEquipmentVersionV265: 265`. Le système de portage reste V262 et le vol reste V264. Le résultat booléen est enregistré dans `canopyCarryBackBlockedV262` au départ, puis rejoué. Le marqueur V265 n’est pas ajouté à l’état physique. Les anciens départs continuent d’utiliser leur règle et leur booléen historiques.

Base de comparaison : commit `f3f7a7cf7d554cc02b07d36b3c4dc004b64c0cf3`.

## Resolver et raccordement

`app/game/systems/homeworldCanopyCarryEquipmentV265.ts` expose :

```ts
canopyCarryEquipmentV265(appearance, weaponIds = []): {
  blocked: boolean;
  blockers: readonly { kind: 'backpack' | 'module' | 'scabbard' | 'weapon'; id: string; label: string }[];
  rememberedReferences: readonly { id: string; label: string }[];
}
```

| Sélection | Comportement V265 | Source de la décision |
| --- | --- | --- |
| Référence dorsale isolée, sans pièce raccordée | Conservée et expliquée ; ne réserve pas un équipement inexistant | Catalogue officiel et adaptateurs sélectionnés |
| Sac Feral Camo Reveal raccordé | Bloque avec son nom ; remplace le sac modulaire dans la liste des éléments affichés | `feralBackpackSelectedV253` et identité du manifeste V253 |
| Sac modulaire actuellement sélectionné | Bloque avec le nom de la pièce | `userHunterVariantParts` |
| Fourreau Golden Angel et épée effectivement équipée | Une seule raison de blocage pour l’assemblage | `goldenAngelScabbardV252` |
| Épée seulement mémorisée dans l’apparence | Ne l’équipe pas et ne crée pas de fourreau porté | Liste d’armes réellement équipée |
| Arme longue réellement rangée au dos | Bloque avec le nom du modèle ou de l’arme | `mountedHunterCarryLayers` |
| Combistick replié ou Smart Disc placé à la hanche | Ne réserve pas le dos | Même adaptateur de portage que le rendu |
| Tentacule Clan Leader explicitement fixé à l’une des deux épaules V265 | Ne crée pas une deuxième arme dorsale ; un arc réellement porté continue de bloquer | Sélection officielle réelle et adaptateur de portage partagé |
| Un des quatre paquetages explicites V180 | Reste bloquant avec le nom du catalogue | `HUNTER_BACKPACKS_V180` |

Les sources identiques sont dédoublonnées. Le fourreau, sa garde et le portage générique de la même épée ne deviennent pas plusieurs bloqueurs. Le sac Feral masque le module dorsal conformément au rendu, sans supprimer ce module de l’apparence mémorisée.

La décision ne consulte ni `Image`, ni un canvas, ni l’état de chargement réseau. Une image momentanément absente ne libère donc pas un équipement sélectionné. Les références `dos` et `dos-ornement` sont distinguées des modules réellement sélectionnés ; retirer un module peut laisser une référence mémorisée, qui est alors signalée comme telle.

### Paquetages V180 et données invalides

Les quatre choix réservés sont `field-pack`, `trophy-frame`, `caster-rack` et `survival-pack`. Leur vue actuelle est un schéma arrière V180, sans nouveau sprite de traversée. Ils restent des choix explicites de paquetage ; cette limite visuelle ne libère pas le dos.

Un identifiant V180 inconnu passé directement au resolver V265 n’est pas un cinquième modèle. Le test utilise volontairement une valeur malformée et vérifie que le vrai `normalizeHunterAppearanceV146` l’élimine avant un départ normalisé. Après normalisation, les prédicats V262 et V265 concluent tous deux que ce champ n’équipe aucun sac. Le resolver V262 est laissé inchangé, y compris son ancien comportement sur une valeur brute invalide.

## Guidage et cache

`app/game/systems/homeworldCanopyCarryGuidanceV265.ts` expose :

```ts
canopyCarryGuidanceV265(state, canopyEquipmentVersionV265?: 265)
```

Il renvoie `null` hors V265 ou hors portage. Pendant le portage V265, il renvoie `{ carried: true, restricted: true, message }`. Le message rappelle que certains passages piétons restent trop étroits, que le tracé ne garantit pas le passage du paquet et qu’il faut le poser dehors avant un seuil.

Le cache existant reçoit un cinquième argument facultatif :

```ts
advanceNavigationCacheV263(cache, state, target, inInstance, canopyEquipmentVersionV265?: 265)
```

Seul un appel explicitement V265 ajoute l’état porté à la clé. Prendre ou poser le Canopy invalide alors immédiatement le guidage. Les appels historiques à quatre arguments conservent leurs clés et leurs résultats. Le planificateur reste piéton : cette modification n’affirme pas que l’itinéraire a été vérifié avec l’encombrement du paquet.

Le type de destination de portage et le message d’arrivée sont raccordés dans l’interface par le lot principal. Ils ne nécessitent pas une autre route géométrique lorsque les coordonnées de la cible sont identiques.

## Vérification ciblée

Commande réellement exécutée depuis la racine du dépôt :

```sh
TMPDIR=/tmp/yautja-modular-v265 node --expose-gc --test --test-reporter=tap --test-concurrency=1 tests/canopy-equipment-v265.test.mjs
```

**14 tests passent, aucun échec.** Les essais intermédiaires à 11 puis 12 tests sont conservés comme journaux de travail ; ils ne sont pas ajoutés au total final.

La couverture comprend 14 références dorsales isolées et le sac Feral raccordé, 19 sacs modulaires, les quatre paquetages V180, la normalisation d’une valeur invalide, les équipements mixtes, les doublons, le fourreau avec ou sans arme équipée, les deux fixations d’épaule Clan Leader, l’immutabilité des entrées, la restriction de guidage et l’invalidation à la prise/pose.

### Parcours réel du seuil de la capitale

Le test part de `createOpenWorldV225`, utilise les commandes enregistrées du jeu et marche jusqu’au point de prise. Il soulève le Canopy, rejoint l’approche du lieu puis son seuil. Il constate le refus d’entrée, pose le même transport, entre, marche jusqu’au portail de sortie, revient dehors et reprend ce transport.

Aucune position n’est affectée par le test. Les deux changements de système de coordonnées sont les interactions normales d’entrée et de sortie de l’instance.

| Mesure observée | Résultat |
| --- | ---: |
| Seuil | `capital-clan-heart` |
| Ticks depuis le départ | 1 387 |
| Segments de commandes compressés | 485 |
| Ticks surveillés après l’approche initiale | 1 029 |
| Marche extérieure pendant cette surveillance | 1 002,348454 unités |
| Marche intérieure | 288,033333 unités |
| Plus grand déplacement local par tick | 2,166667 unités |
| Entrée / sortie de l’instance | Ticks 1 087 / 1 312 |
| Propriétaire du transport à chaque tick surveillé | Un seul |

Le transport conserve ses ressources pendant les déplacements et le séjour intérieur. Son point de stationnement extérieur reste identique pendant l’instance. Les commandes rejouent exactement l’état avant l’entrée puis après la reprise du Canopy. Le même enregistrement sans marqueur V265 conserve exactement le même état physique lorsque son booléen dorsal est identique.

Ce parcours valide un seuil réel de la capitale. Il ne prétend pas couvrir chaque grotte, tous les territoires élites ou chaque passage étroit du monde.

### Sources historiques

`production/freeroam-continuation-v265/equipment/verification/baseline.json` contient les empreintes relevées avant modification et comparées à la base Git. Les six sources de portage, d’équipement V262, de vol et de présentation V262/V263/V264 sont restées identiques octet pour octet. Le fichier du cache est conservé dans la baseline avec le rôle distinct `version-gated-change`.

Le journal final est `production/freeroam-continuation-v265/equipment/verification/equipment-tests-final.tap`. Le diagnostic du parcours y contient les valeurs non arrondies. La synthèse machine se trouve dans le fichier voisin `summary.json`.

## Limites du sous-lot

Les collisions conservent l’empreinte conservatrice V262 : rayon 20, déport existant, balayage et restrictions de passage de type véhicule. La garde au sol visuelle V264 ne devient pas un nouveau contour physique. Aucune profondeur 3D n’est déduite des images.

Ce sous-lot ne produit aucun nouveau modèle, image, pose d’équipement ou statut de validation artistique. Il ne comporte pas de capture navigateur propre : les captures du Garage et des messages de traversée appartiennent à la recette intégrée du lot principal. TypeScript, ESLint et la publication sont également vérifiés à cette échelle, après gel des autres sources.
