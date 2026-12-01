# Manuel de l’Adjutant · T-UI-09 et T-UI-14

Le registre des contrats terrestres donne accès au manuel depuis les rangs Adjutant, Elite et Elder. Cette archive de formation présente les quatre gestes du pack et trois relevés de ruche. Les pictogrammes associés aux ordres et la jauge composite proviennent de V210.

| Fiche | Source | Illustrations |
| --- | --- | --- |
| T-UI-09 | Terre · Production §10 T-ANI-27 et §11.5 T-IA-27, Gameplay §17.4 | Suivre, attendre, encercler et se cacher. La peau et la manchette s’appuient sur le visuel Jungle Hunter du jeu. La bible donne les ordres et le principe du geste, leurs poses précises sont une interprétation graphique originale. |
| T-UI-14 | Terrain de chasse §18.2, Production T-IA-26, T-PRP-21 et T-SC-13, Fiches missions T-SC-13 | Premier cocon sous une bâche, jeune reine au milieu des œufs, résine atteignant le site voisin. La jauge pleine illustre l’issue prévue à son maximum. |

Les relevés montrent des situations attestées par les textes. La propagation au site voisin est une issue possible. La bible ne fixe aucun pourcentage intermédiaire entre le premier cocon et la découverte du nid. Les systèmes T-IA-26 et T-IA-27 restent à implémenter dans les missions terrestres.

## Fichiers et vérifications

- Deux planches maîtresses dans `art-source/v211/terre-protocoles/`. Les références sont `public/game/assets/v23/pit/fighters/jungle-hunter-key-art.webp`, `public/game/sprites/v7/enemies/flora-other/xeno-drone-sheet.png` et `public/game/assets/v16/franchise-trophies/franchise-comic-big-mama-xeno-queen-skull.webp`.
- Sept WebP dans `public/game/interface/v211/terre-protocoles/`. Les quatre gestes mesurent 256 × 256 pixels et les trois scènes de ruche 320 × 572 pixels.
- `node --test tests/earth-field-manual-v211.test.mjs` vérifie les quatre rangs depuis le registre, la liste des images et l’existence des fichiers.
- Chromium a ouvert et refermé le manuel au clavier dans le registre en 390 × 844 et 1 440 × 1 000. Pour chaque largeur, les sept nouvelles illustrations et les cinq éléments d’interface V210 affichés comme images ont été décodés. La jauge V210 utilise également son cadre CSS. Les captures montrent le rendu visible de chaque section.
