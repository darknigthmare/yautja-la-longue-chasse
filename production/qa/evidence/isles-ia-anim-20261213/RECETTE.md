# Recette navigateur — The Isles, IA et animations (ISLES-IA-ANIM, 13 décembre 2026)

Script : `node scripts/qa-isles-ia-anim-v1.mjs` (bundle esbuild autonome, serveur http
node, Chromium Playwright `/opt/pw-browsers/chromium`, SwiftShader, 960×540,
deviceScaleFactor 1). Rendu réel : `createIslesSceneV1` et three 0.186.1 verrouillé,
sur une prairie synthétique de 400 m avec un muret de 1,6 m. Le jeu complet (interface,
monde streamé, modèles GLB) n'est pas chargé.

## Captures

| Fichier | Contenu observé |
|---|---|
| `humains.png` | Poses des personnes, de gauche à droite : marche, fuite, recroquevillé (bras sur la tête), recul effrayé, sursaut, à couvert (accroupi), coup d'œil arme levée avec recul de tir, tir, esquive (Bad Blood), fouille tête tournée, chute en cours, à terre. |
| `faune.png` | Loup au trot, à l'affût (bas), en bond, ours en menace, puma qui mord, cerf en fuite, cerf qui sursaute, sanglier mort ; Kost qui titube après un coup lourd, Hale bras levés au rugissement de phase. |
| `simulation.png` | Pas réel de `stepIslesPeopleV1` avec les réactions : le chasseur camouflé sort du camouflage au bout du muret (marqueur bleu). Les civils et le lycéen fuient (haut à droite), l'agent frappé à 3 s se met à couvert au bout du muret puis alterne caché / coup d'œil, le vigile qui a entendu le cri fouille. |

Journal de la simulation (`verification.json`) : à 3 s civils `flee`, agent `alert`,
vigile `search` ; à 4 s agent `combat` + `cover` ; 5 s `hide` ; 6 s `peek`. Le mineur
(`eleve`) fuit, n'est ni blessé ni mort.

## Résultat

- Aucune erreur de page ni requête en échec (`verification.json`, `errors: []`).
- Temps d'image médians mesurés sous SwiftShader (rendu logiciel) : ils ne
  représentent pas les performances d'un joueur et ne valent pas mesure de performance.

## Limites

- Corps en volumes simples : les modèles GLB ne reçoivent que la pose du corps entier
  et le rythme du clip.
- Les animaux sans silhouette dédiée sont des pavés : l'affût, le bond et la menace se
  lisent par la hauteur et l'inclinaison, pas par une anatomie.
- Le chasseur joueur (atterrissage, mêlée, esquive) passe par le peintre natif, non
  chargé ici : vérifié par tests unitaires seulement.
- Revue artistique non faite : ces captures sont une preuve de fonctionnement, pas une
  validation de direction artistique.
