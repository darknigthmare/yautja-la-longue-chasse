# Ciblage d’éclaireur V4 — éditeur transitoire

## Contrat

`systems/huntScoutTargetV4.ts` gère uniquement l’intention du joueur :

```ts
type HuntScoutTargetStateV4 = {
  kind: HuntScoutKindV1;
  order: "scout" | "patrol";
  point: { x: number; y: number };
  selecting: boolean;
};
```

Il n’existe aucun format de checkpoint pour cet éditeur. Une sélection ne dépense
ni réserve, ni batterie, ni unité et ne crée pas d’éclaireur. La prévisualisation
et les commandes natives restent responsables de la route, des obstacles, de la
liaison, de l’endurance et du départ effectif.

| Fonction | Résultat |
| --- | --- |
| `huntScoutTargetBoundsV4(kind, world)` | Bornes du monde réduites du rayon natif de l’éclaireur. |
| `beginHuntScoutTargetV4(kind, order, world, viewport)` | Point au centre de l’intersection visible avec ces bornes ; `selecting: true`. |
| `setHuntScoutTargetPointV4(state, point, world)` | Copie bornée du point choisi ; `selecting: false`. |
| `nudgeHuntScoutTargetV4(state, delta, world)` | Même sélection bornée après déplacement relatif. |
| `reselectHuntScoutTargetV4(state)` | Conserve le point et rouvre la sélection dans la scène. |

Le viewport `{x,y,width,height}` est exprimé **en coordonnées monde**, à partir de
la caméra actuelle. Les coordonnées CSS d’un clic doivent être converties par la
scène avant `setHuntScoutTargetPointV4`. Une vue hors du monde, des bornes invalides
ou un modèle inconnu renvoient `null` à l’ouverture. Une nouvelle saisie non finie
laisse l’état précédent intact.

Le point demeure celui demandé s’il se trouve dans un obstacle : c’est la
prévisualisation native qui explique le refus. L’éditeur ne déplace pas silencieusement
le point vers un autre lieu et ne recherche aucune position d’ennemi.

## Composant

`HuntScoutTargetV4.tsx` reçoit `state`, `bounds`, `preview?`, `disabled?`, `onPoint`,
`onCancel`, `onChooseCanvas` et `onViewCenter?`. Les bornes passées au composant sont
celles de `huntScoutTargetBoundsV4`, déjà réduites du rayon natif.

Deux champs numériques permettent de régler X et Y. Quatre boutons accessibles au
clavier et au toucher décalent le point de 32 unités de monde. Le bouton de centre
de vue demande au parent de lire la caméra **au moment du clic**. La sélection sur
le terrain reste un callback distinct. La touche Échap ferme l’éditeur ; les touches
de saisie ne remontent pas aux raccourcis de déplacement du chasseur.

Le composant n’a aucun callback d’ordre. Après une sélection effective, le joueur
confirme avec « Reconnaître ici » ou « Patrouiller ici » dans `HuntScoutOrdersV1`.
Pendant `selecting: true`, le parent doit conserver la différence entre le point
prévisualisé et le point confirmé ; le clic canvas ne déclenche aucun ordre.

Ces gestes et le pas de 32 sont des choix d’interface originaux du jeu, sans
revendication de comportement canonique.

## Vérification

Le 8 décembre 2026, `tests/hunt-scout-target-v4.test.mjs` passe ses **12 tests** :
géométrie de la vue, marges du modèle, bornes, refus des entrées invalides,
immutabilité des ressources natives, maintien d’un point refusé par l’obstacle,
structure et libellés accessibles, callbacks des boutons, verrouillage et Échap.

Le contrôle du composant comprend rendu React côté serveur et invocation de ses
callbacks effectifs. Il ne prétend pas simuler une saisie tactile réelle ou un clic
dans le canvas natif ; ces parcours restent à vérifier dans l’intégration de scène.

```sh
node --max-old-space-size=1024 --experimental-strip-types --test --test-concurrency=1 tests/hunt-scout-target-v4.test.mjs
node --max-old-space-size=1024 node_modules/eslint/bin/eslint.js app/game/systems/huntScoutTargetV4.ts app/game/HuntScoutTargetV4.tsx
```
