# Marques de coque liées à l’image du biomask — V5

Les marques de casse dessinées dans la chasse suivent désormais **la surface visible de la pièce réellement équipée, tenue ou déposée**. La version précédente traçait trois polylignes directement dans le décor et utilisait une petite boîte classique lorsque le placement couvrait une grande planche. Une fissure pouvait alors apparaître dans une marge transparente ou sur le corps derrière une ouverture du masque.

Le changement porte sur le dessin de ces marques. Il ne modifie ni l’intégrité sauvegardée, ni les dégâts, les collisions, les gestes, les repères sonores ou l’identité de la pièce. Les mêmes trois branches de fissure restent une adaptation graphique originale du jeu. Ce correctif n’est pas une certification artistique de casse fidèle aux films ni une simulation de fracture des matériaux.

## Source et placement

Le nouveau module [`biomaskDamageSurfaceV5.ts`](../../app/game/biomaskDamageSurfaceV5.ts) fournit une surface privée contenant seulement les marques. [`drawBiomaskDamageV1`](../../app/game/biomaskPresentationV1.ts) accepte cette source explicite :

```ts
drawBiomaskDamageV1(context, matrix, placement, condition, {
  image,
  crop: undefined,
  revision: undefined,
});
```

`image` est l’image native ou un canvas. `crop`, lorsqu’il existe, est un rectangle en pixels de cette source : il désigne exactement la région que le dessin principal étire sur l’ensemble de `placement`. Il ne s’agit pas d’une seconde opération d’ajustement. Les trois appels actuels de HuntCanvas dessinent l’image entière et n’ont donc pas de crop à fournir.

| Chemin de dessin | Source fournie aux marques |
| --- | --- |
| Masque enregistré, porté | `assets.hunterMask` |
| Masque modulaire, porté | `assets.hunterUserVariants[layer.part.id]` |
| Même pièce tenue ou au sol | La même source choisie par le dessin de cet objet, selon qu’elle est enregistrée ou modulaire |

La surface est dessinée avec la matrice et le placement de l’image, une seule fois. La position, le retournement, le réglage de gabarit et la rotation de l’objet ne sont pas inclus dans la clé du motif. Transporter ou déposer une même pièce conserve donc les mêmes branches ; le rendu ne lance aucun nouveau tirage aléatoire.

Un cinquième argument `null` signifie explicitement « source indisponible » et ne produit aucun trait. Une image absente, pas encore décodée, vide ou illisible ne fait pas réapparaître les marques géométriques anciennes. Le chemin avec quatre arguments reste disponible pour le preview d’atelier existant : celui-ci recadre déjà l’image sur une toile isolée et utilise `source-atop`. Cette compatibilité ne doit pas servir de repli aux appels de chasse.

## Alpha et optiques

La première lecture d’une source produit un raster dont le plus grand côté est limité à **512 pixels**. Les bornes de la partie visible sont mesurées à partir de son alpha, avec un seuil de 16 sur 255. Les trois branches existantes sont placées relativement à ces bornes. Aucun rectangle classique prédéfini ne remplace la silhouette d’une autre pièce.

La génération de pixels des traits utilise ensuite l’alpha réel de ce raster. Un pixel transparent reste vide et un pixel partiellement transparent ne peut pas recevoir une marque plus opaque que cet alpha. Le dessin ne crée pas une nouvelle découpe dans l’image du masque. Les couleurs, les yeux et les autres pixels de cette image restent inchangés.

Une lentille opaque ne peut pas être distinguée de la coque par son seul alpha. Pour les sources exactes déjà enregistrées dans [`hunterMaskEyes.ts`](../../app/game/hunterMaskEyes.ts), les contours mesurés existants protègent l’intérieur des optiques contre les marques de coque. Cette protection ne s’applique qu’à l’URL locale enregistrée, éventuellement absolue sur le même origin ; une URL d’un autre site, une transformation par paramètres ou une pièce inconnue ne reçoit pas des yeux supposés. Les contours sont ceux du registre existant, pas une nouvelle segmentation complète des matériaux. Le correctif ne prétend donc pas reconnaître toutes les optiques de toutes les pièces modulaires.

La panne visible dans le HUD reste le mécanisme distinct `drawBiomaskOpticDamageV1`. La protection des lentilles dans ce module n’ajuste ni leur animation, ni leur luminosité, ni l’état électronique du masque.

## Cache et état de rendu

Le cache associe l’identité de l’objet image à son `currentSrc` — ou son `src` de repli —, ses dimensions décodées, son crop et sa révision. La disponibilité de l’image est vérifiée à chaque utilisation. Changer de source sur le même élément image ne permet pas de réutiliser la silhouette précédente.

Un canvas est mutable : il est refusé sans une chaîne `revision` non vide. Le producteur doit changer cette révision après chaque modification de ses pixels. Le cache ne relit pas un canvas pour deviner une modification cachée sous une révision inchangée. Une révision explicite est également disponible pour un producteur qui recharge un contenu différent sous une même URL et sur le même élément image.

Il existe trois surfaces possibles par source, correspondant aux seuils géométriques déjà utilisés : intégrité inférieure à 75, à 45 et à 15. L’opacité continue est appliquée au moment du dessin ; une variation de 40 à 39 points, par exemple, ne demande pas une nouvelle lecture de l’image. Une tentative illisible est mémorisée pour cette identité, puis une nouvelle source ou révision permet de réessayer.

Deux limites bornent ce cache : **32 entrées** et **8 388 608 emplacements de pixels**, comptant de façon conservatrice le raster alpha et chaque surface de marques. Les éléments les moins récemment utilisés sont évincés. Une surface terminée est déclarée immuable au moteur de vision ; elle n’est ni vidée, ni redimensionnée, ni réutilisée après son éviction. Les copies et le cache spectral peuvent ainsi conserver son identité sans recevoir des pixels modifiés plus tard.

Le dessin conserve la signature de coque métallique froide existante. Il utilise le contexte de vision fourni par l’appelant et équilibre `save` / `restore`, y compris si le dessin échoue. Il respecte l’opacité, le mode de composition et le filtre du contexte. Il ne force pas `source-atop` sur le décor final : une surface déjà opaque derrière le masque ne constitue pas un clip de la coque. Il n’avance aucune horloge de simulation ou de visage et ne lit pas l’heure réelle pour choisir le motif.

## Vérification ciblée

La suite [`biomask-damage-surface-v5.test.mjs`](../../tests/biomask-damage-surface-v5.test.mjs) utilise la **même fonction pure de génération de pixels** que le rendu. Elle vérifie les marges, trous et alpha partiel, les contours exclus sans modification de la source, les branches cumulatives et déterministes, les seuils et les entrées invalides. Un adaptateur Canvas limité vérifie séparément le contrat de lecture, les révisions, les crops, les deux limites du cache, l’immuabilité après éviction et l’équilibre du contexte aux trois placements. Cet adaptateur n’est pas présenté comme une preuve du compositing ou de l’anticrénelage d’un navigateur.

Les onze tests de [`biomask-presentation-v1.test.mjs`](../../tests/biomask-presentation-v1.test.mjs) gardent leur contrat antérieur, notamment les profils de gestes et le preview à quatre arguments.

```sh
node --max-old-space-size=384 --experimental-strip-types --test --test-concurrency=1 tests/biomask-damage-surface-v5.test.mjs tests/biomask-presentation-v1.test.mjs
```

La preuve navigateur et ses captures sont rapportées séparément dans le dossier de vérification V5. Le plafonnement à 512 pixels borne le travail de lecture et la mémoire ; il n’établit pas à lui seul un budget de temps d’image sur toutes les machines. Les contours très fins restent soumis au rééchantillonnage de l’alpha. Aucun nouvel élément graphique de film, son ou gabarit de masque n’est créé par cette tranche.

Méthode : conservation de la géométrie et du moteur d’après [custom-engines](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/router/references/custom-engines.md) et séparation de l’état du jeu et de ses retours visuels d’après [game-feel](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/game-feel/SKILL.md), aux révisions épinglées par le guide du dépôt.
