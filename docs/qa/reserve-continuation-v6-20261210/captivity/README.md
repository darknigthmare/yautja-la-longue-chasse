# Réserve V6 — lisibilité des captures vivantes

## Résultat

La recette finale passe **146/146 contrôles** sur Chromium 158.0.8127.0, en vue
ordinateur (1440 × 1000) et mobile émulé (390 × 844). Elle compare le même
exemplaire DOM, au même emplacement, avec puis sans indice de captivité. Les
deux Canvas de comparaison dessinent le même corps et le même fond natif.

Les **47/47 tests Node ciblés** et le lint des six fichiers concernés passent.
Le rapport contient les empreintes des **49 sources et 4 images servies** :
aucune n'a changé pendant la recette ni lors du contrôle après copie des preuves.
Il n'y a aucune exception navigateur, ressource manquante ou requête échouée.

La recette navigateur a été rejouée après l'ajustement du pivot idle/fallback
des six faunes originales. Le rapport et les 38 captures ci-joints proviennent
de cette nouvelle passe : leurs pixels et leurs mesures sont identiques à la
passe précédente, avec les empreintes du resolver, du helper des faunes et du
manifeste actualisées. Les journaux Node et lint conservent la validation ciblée
du sous-lot de lisibilité ; les tests intégrés du pivot sont suivis séparément.

## Changement de présentation

- Un indice fixe de rayon 1,25 px suit l'alpha du corps décodé, uniquement pour
  les poses `restrained` et `stasis`.
- Le DOM filtre une couche alpha distincte derrière le sprite original. Cela
  évite de rééchantillonner le corps opaque, y compris sur mobile. Le portrait
  SVG garde une seule image source ; sa copie alpha est clippée sur la cellule
  native avant le flou, pour ne pas lire une cellule voisine.
- Le Canvas utilise son ombre native dans le même `save`/`restore` que le corps,
  avec alpha, clip, composition et ordre de rendu hérités. Sa largeur suit la
  transformation de l'appelant.
- Le helper accepte `captivityCue=false` pour un contact détecté seulement par
  contour. Le callsite du terrain transmet `contact.visibility === 'visible'`.
- Aucun fichier image, cadrage, pivot, pose, horloge, état de capture ou mécanisme
  de perception n'est modifié par cette couche de présentation.

## Mesures

Valeurs identiques dans les deux tailles de viewport. Le gain est la différence
moyenne pondérée des canaux sRGB 0–255 dans un anneau transparent de trois pixels
autour de l'alpha visible. Il s'agit d'une mesure comparative, pas d'un ratio de
contraste WCAG ou d'une mesure photométrique.

| Cas | Canvas | DOM | Pixels opaques modifiés | Pixels modifiés au-delà de 8 px |
| --- | ---: | ---: | ---: | ---: |
| Traqueur ambre immobilisé | +4,162 | +4,161 | 0 / 0 | 0 / 0 |
| Traqueur ambre sécurisé | +4,205 | +4,204 | 0 / 0 | 0 / 0 |
| Xeno en stase | +7,989 | +9,324 | 0 / 0* | 0 / 0 |
| Traqueur partiellement occulté, bord visible | +4,018 | +4,019 | 0 / 0 | 0 / 0 |

\* La projection Xeno ne contient aucun pixel d'alpha 255 dans ce cadrage : le
contrôle opaque est effectif sur le traqueur natif (1 770 pixels opaques), et les
empreintes des sources garantissent séparément l'intégrité de tous les assets.

Les témoins actif, mort, contour de capteur, masqué et alpha nul restent
**strictement identiques pixel par pixel** avant/après dans les deux rendus.
Le demi-plan occulté ne change d'aucun pixel. La pause et le mouvement réduit
conservent le même corps et le même indice, sans pulsation.

## Relecture visuelle

Captures finales inspectées directement :

- `desktop-amber-comparison.png` : les mains et les épaules du traqueur se
  détachent davantage des feuilles ; le corps et ses proportions restent les
  mêmes dans les quatre panneaux DOM/Canvas.
- `desktop-xeno-stasis-before.png` et `desktop-xeno-stasis-after.png` : léger
  liseré derrière la silhouette, sans autre espèce ou pose substituée.
- `mobile-amber-restrained-before.png` et `mobile-amber-restrained-after.png` :
  amélioration localisée, sans effacement de la texture ni décalage du corps.
- `mobile-amber-clipped-after.png` : l'indice s'arrête avec le découpage du corps.

Les états sont préparés dans une fixture de présentation. Cette recette ne
prouve ni une traversée de campagne, ni l'utilisation réelle d'un filet, ni un
reçu de capture. Les tests intégrés du terrain et de la capture restent des
preuves complémentaires distinctes. Les nouveaux arts ne reçoivent aucune
validation humaine ou canonique par ce contrôle technique.

## Échecs de développement conservés

Les sorties `reserve-captive-readability-v6-development*` restent séparées :

1. Une hauteur fractionnaire de ligne faisait capturer 191 px pour un cadre de
   190 px. Les dimensions de mise en page sont maintenant entières.
2. Des sprites à des positions différentes donnaient de petits écarts de
   rasterisation dans Chromium. Le comparatif mesure maintenant le même
   exemplaire DOM avant/après, sans tolérance sur les témoins négatifs.
3. La moyenne du cas occulté incluait des pixels qui devaient rester invisibles.
   Elle porte maintenant sur le bord exposé ; les pixels masqués sont contrôlés
   séparément et restent strictement inchangés.
4. Le filtre appliqué au corps entier modifiait 70 pixels opaques sur mobile.
   La couche alpha séparée corrige cette cause dans le runtime. L'assertion de
   conservation des pixels opaques est maintenue à zéro.

## Reproduction

```bash
TMPDIR=/tmp RESERVE_CAPTIVE_QA_OUTPUT=/tmp/reserve-captive-readability-v6-final \
RESERVE_QA_CHROMIUM=/tmp/chromium \
/workspace/scratch/7ed369999505/qa-node22/node_modules/node/bin/node \
scripts/qa-reserve-captive-readability-v6.mjs
```

Les fichiers `report.json`, `browser.log`, `unit.log` et `eslint.json` contiennent
les résultats complets. Les 38 PNG sont des captures navigateur non retouchées.
