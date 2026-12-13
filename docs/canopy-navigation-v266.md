# Canopy V266 — contrôler le tracé avec le harnais porté

11 décembre 2026 · suite du [portage et de la préparation V265](canopy-carry-equipment-v265.md).

## Problème reproduit

V265 distingue les équipements dorsaux réels des références mémorisées et
invalide le guidage à la prise ou à la pose du Canopy. Son plan reste toutefois
piéton. Un itinéraire accepté pour le chasseur peut donc être refusé par le
corps déporté du harnais porté, tout en conservant une ligne présentée comme
praticable.

Le cas reproduit utilise le véritable `v237-foot-trail-storm-chain`, « Sentier
des crêtes · Chaîne des Orages ». La position de contrôle commence avec le
harnais dégagé. Le planificateur V265 accepte le tracé ; la simulation de
portage V262 s'arrête ensuite au tick 986 près de `(73056, 6238)`, tandis qu'un
piéton sans charge continue. Le premier balayage refusé par le diagnostic V266
se termine à environ quatre unités de ce point de refus physique.

Cette scène utilise une position de recette explicitement dédiée dans le
terrain réel. Elle ne constitue pas un trajet de campagne enregistré depuis
la capitale jusqu'à la Chaîne des Orages.

## Modification raccordée au jeu

`app/game/systems/homeworldCanopyNavigationV266.ts` contrôle les segments du
tracé et les changements de côté avec `canopyCarryClearanceV262`, l'autorité
déjà employée par le déplacement. Le déport et le rayon conservateur du
harnais restent ceux de V262. Le contrôle vérifie également le corps piéton
et les sols dangereux.

| Résultat | Comportement du guidage |
| --- | --- |
| Tracé contrôlé | La ligne reste visible, avec une indication propre au Canopy porté. |
| Passage ou changement de côté refusé | La ligne et la flèche ne présentent plus ce tracé comme praticable. Le message propose un passage plus large ou une pose dans un endroit dégagé. |
| Budget dépassé ou tracé invalide | Le contrôle est déclaré non vérifié. Le joueur peut choisir un repère intermédiaire ; aucune collision n'est inventée. |
| Arrivée à un seuil extérieur | L'indication nomme la pose du Canopy avant l'entrée. Après la pose réelle, le guidage piéton reprend sa commande d'interaction. |

Le diagnostic conserve la destination choisie. Il ne conduit pas le joueur,
ne pose pas l'appareil et ne recherche pas de nouvel itinéraire de contournement.
Le refus concerne le tracé proposé, pas tous les chemins possibles vers le lieu.

Les producteurs qui représentent une arrivée proche avec zéro ou un seul
point sont contrôlés de la position réelle vers la cible. Une arrivée vide
loin de la cible reste non vérifiée.

## Budget et suivi courant

Le plan complet est vérifié lors de sa création, puis conservé dans le cache.
Les appels natifs sont découpés à 128 unités, sous la limite de 180 unités
acceptée par V262. Le budget total est de 512 balayages et 2 048 points.

Le suivi de la flèche utilise un budget distinct de **huit balayages**. Quand
le joueur s'écarte, la flèche le ramène d'abord sur le segment contrôlé. Sur
le segment, elle indique un point situé à **128 unités au maximum**. Elle ne
l'invite donc pas à couper une longue diagonale jusqu'au prochain sommet du
graphe. Le rayon de déviation admis reste le couloir historique de 96 unités.

Un changement de côté du corps porté invalide immédiatement ce cache. Un
tracé refusé peut être recalculé après au moins 16 unités de déplacement et
30 ticks, ce qui permet de retrouver un dégagement sans reconstruire le plan
à chaque image. Les seuils de recalcul historiques restent employés hors de
cette extension.

Les deux passes ciblées mesurent 27,92 ms puis 57,97 ms pour 200 contrôles
courants, soit environ 0,14 à 0,29 ms par appel dans ces processus Node.
Ces mesures documentent ce petit scénario ; elles ne sont pas une mesure de
FPS, de jeu complet ou de performance garantie sur le poste du joueur.

## Compatibilité et propriété de l'état

L'extension est un sixième argument explicite `266` de
`advanceNavigationCacheV263`. Le composant de traversée l'utilise uniquement
lorsque le départ possède déjà la politique d'équipement V265 et que le
Canopy est porté. Les appels historiques à quatre ou cinq arguments gardent
leurs résultats, comparés dans les tests au véritable module publié dans
`d64af65411c8f13e2387e2b73c522072e3abfc6f`.

Le diagnostic appartient au cache de présentation. Aucun champ n'est ajouté
à la physique, au checkpoint, aux commandes ou au propriétaire du Canopy.
Une reprise recalcule ce diagnostic à partir du même état physique et de la
même destination. Les ressources et la possession de l'appareil ne changent
pas pendant ce calcul.

La physique et les versions de vol/portage restent inchangées. Aucun dos,
contour 3D, collision issue d'image, sprite ou validation artistique n'est ajouté.

## Vérification

Commande ciblée réellement exécutée :

```sh
node --test --test-reporter=tap --test-concurrency=1 tests/canopy-navigation-v266.test.mjs
```

**Treize tests réussissent.** Le journal final est conservé dans
`production/freeroam-continuation-v266/canopy/unit-tests/attempt-02.tap`.
La première passe à treize succès reste archivée. La seconde renforce le cas
du raccord courant : elle appelle le véritable calcul historique de progression
piétonne avant de contrôler le harnais, au lieu de construire son résultat équivalent.
Les contrôles couvrent le passage libre, le refus sur le sentier réel,
l'arrêt de la simulation native, un changement de côté près d'un bâtiment,
les limites de calcul, les arrivées particulières, le raccord local, le cache
et la comparaison avec V265.

Un autre parcours part du vrai départ, rejoint le point de prise, porte le
Canopy, marche puis le pose. Les 238 ticks surveillés après la prise conservent
un propriétaire unique. Les 142 segments enregistrés jusqu'au tick 672
retrouvent exactement l'état physique, y compris avec l'ancien setup sans
marqueur d'équipement V265. Aucun diagnostic n'est sérialisé.

La recette de navigateur emploie le véritable `HomeworldOpenWorldV225`, avec
deux départs issus de checkpoints valides et la scène géométrique séparée.
Ses résultats, les captures et les empreintes exactes des sources sont
consignés dans `production/freeroam-continuation-v266/canopy/browser/`.
La passe finale du 11 décembre 2026 à 08:37:39 UTC réussit **six contrôles**,
produit **quatre captures** et sert **43 assets**, tous avec une réponse 200,
sans erreur de navigateur. Les 860 entrées du graphe de sources sont relues
en fin de recette sans divergence. La reprise utilise un nouveau contexte
de navigateur ; le diagnostic est recalculé sans être enregistré dans le
checkpoint. La pose au seuil est réellement déclenchée et rétablit ensuite
la consigne d'entrée piétonne.

La première tentative reste archivée comme échec : elle avait terminé les
six contrôles, mais sa relecture finale a constaté l'absence du manifeste V15,
retiré pendant une modification concurrente du checkout sparse. Le manifeste
exact du commit de base a été rétabli, puis toute la recette a été rejouée.
Le contrôle des sources n'a pas été assoupli. Le résultat final fait autorité
dans `canopy/browser/latest-report.json` et `canopy/summary.json`.

Les quatre JPEG finaux ont été relus. Le passage refusé conserve seulement
le repère de destination, sans flèche de prochain passage. La capture du
seuil présente une superposition locale des libellés de repère et de bâtiment
au centre ; la consigne « Poser le Canopy » reste lisible dans le panneau
de guidage et sur le bouton d'action. Cette limite de présentation est
consignée dans `canopy/visual-review.json`.

## Limites conservées

- L'empreinte V262 est conservatrice et demeure une adaptation 2D ; la profondeur
  et la vue arrière du Canopy ne sont pas produites par ce lot.
- Le diagnostic vérifie un tracé existant ; il ne promet ni itinéraire optimal,
  ni contournement automatique de tous les passages refusés.
- Les changements de côté sont évalués à l'arrêt au sommet de chaque segment.
  Un virage plus large pourrait permettre un autre parcours, qui n'est pas certifié ici.
- Les seuils exigent toujours la vraie pose extérieure. Leur franchissement,
  les actions en vol et les autorisations de territoire ne sont pas modifiés.
- Les tests et les scènes de recette ne remplacent pas une validation complète
  de la campagne ou une revue artistique humaine.

## Références de méthode

Le sous-lot suit le guide local `docs/GAMEDEV_AGENT_GUIDE.md` et les références
épinglées `custom-engines`, `level-design` et `game-ai` du manifeste
`docs/gamedev-skill-sources.json` : employer les métriques du contrôleur,
séparer le guidage de la simulation et conserver un calcul de route borné.
La directive client de Next 16.3.5 a été relue dans les dépendances verrouillées
avant de raccorder le message au composant existant.
