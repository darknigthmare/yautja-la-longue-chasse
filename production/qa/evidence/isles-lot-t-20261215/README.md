# Recette du lot T — légendaires des quatorze îles, sols, façades et toits (15 décembre 2026)

Story : ISLES-LOT-T. Script : `scripts/qa-isles-lot-t-20261215.mjs` (IslesModeV1 réel, esbuild en mémoire via `tests/browser/isles-hud-aaa.fixture.tsx`, Chromium sans tête, SwiftShader, 960×540). Fichiers `/game` servis depuis le dépôt principal.

- `--phase avant` : lancé sur le commit `1cac56ef34`, sans la passe visuelle (et, pour Richou, Maple Hollow et Porto Solana, avec les trois fichiers visuels remis à leur état d'avant le temps de la capture).
- `--phase apres` : lancé sur la passe visuelle, puis rencontre forcée de six légendaires (crochet QA `forceLegendary`, 22 m devant le chasseur, conduite du lot C et routine du lot T en marche).
- Mesures brutes : `verification-avant.json`, `verification-apres.json`, `verification-*-4.11_2.4_11.1.json`.

## Vérifié

**Légendaires** (`legendaire-*.png`, `verification-apres.json` → `legendaries`) : six légendaires rencontrés en jeu, chacun noté dans sa mémoire (`met: 1`) et nommé au journal (« … t'a vu. Il ne l'oubliera pas. »).

| Légendaire | Île, heure | Départ (routine du lot T) | Phase après l'approche | Journal |
|---|---|---|---|---|
| Le Bouc de Basalte | Ember 3.1, 11 h | territoire, `crete` | `cogne` | ruses « fuit vers les crêtes », « toise depuis la crête » |
| Le Molosse de l'abattoir | Steelwater 5.3, 23 h | territoire, `aboie` | `mord` | ruse « aboie pour garder sa cour » |
| Dent-de-Corail | Halcyon Cay, 12 h | **hors de ses heures : gîte 8.4**, `gite` | `gite` | rencontre notée |
| Cendre | Grayhaven, 13 h | **hors de ses heures : gîte 1N.5**, `gite` | `gite` (chasseur à 12,7 m, réveil à 12 m) | rencontre notée |
| Le Seize-Cors | Highland 7.1, 7 h | territoire, `detale` | `detale` | ruse « détale de loin, à contre-vent » |
| Le Boucher de Calder | Calder 4.10, 23 h | personne nommée (gangster des docks, santé ×3) | règles de personne | rencontre notée dans la mémoire |

Les captures de nuit (Molosse, Boucher) sont sombres : le journal en haut à gauche porte la preuve.

**Passe visuelle** (paires `avant-<zone>.png` / `apres-<zone>.png`, même heure, temps clair) : sur les surfaces pavées et les chaussées (Gull Pier 6.4, Northwick 13.1, Ashgrove 1N.4) on voit les taches et les reprises ; la bordure poussiéreuse marque le passage entre l'herbe et la route (6.4 en bas à gauche, 4.11) ; sur le désert (1S.1) et la savane (14.1) la marbrure fine casse les aplats. Les couleurs des façades et des toits changent par bâtiment (relevé de pixels sur Maple Hollow 2.4 : toit plat 124,131,124 → 85,91,84 ; façade 55,66,63 → 106,113,98).

## Mesures (SwiftShader : comparaison relative seulement)

| Lieu | image moy. (ms) | p95 (ms) | appels de dessin | triangles rendus | tas JS (Mo) |
|---|---|---|---|---|---|
| 1N.4 | 86.2 → 92.2 | 150 → 166.7 | 97 → 97 | 174664 → 174664 | 215 → 230 |
| 1S.1 | 97.4 → 82.4 | 116.7 → 150 | 193 → 205 | 103552 → 103696 | 141 → 145 |
| 2.1 | 90.2 → 87 | 166.7 → 133.4 | 110 → 110 | 96864 → 96864 | 175 → 188 |
| 4.1 | 129.2 → 109.5 | 216.7 → 200 | 427 → 464 | 297618 → 298062 | 262 → 280 |
| 6.4 | 88.1 → 80.7 | 166.8 → 116.7 | 110 → 119 | 63944 → 64052 | 310 → 310 |
| 9.3 | 107.7 → 126 | 216.6 → 183.4 | 109 → 109 | 389734 → 389734 | 386 → 227 |
| 12.1 | 112.5 → 117.3 | 233.3 → 166.7 | 91 → 105 | 210384 → 210552 | 325 → 236 |
| 13.1 | 91.2 → 98.9 | 150 → 133.4 | 130 → 139 | 92262 → 92370 | 263 → 343 |
| 14.1 | 87.6 → 111.7 | 166.7 → 133.3 | 101 → 101 | 161768 → 161768 | 282 → 362 |
| 4.11 | 96.9 → 80.3 | 133.4 → 166.6 | 173 → 173 | 190490 → 190490 | 225 → 214 |
| 2.4 | 95.8 → 110.7 | 183.4 → 183.4 | 205 → 205 | 211707 → 211707 | 174 → 183 |
| 11.1 | 75.2 → 77.8 | 133.4 → 150 | 273 → 237 | 100008 → 132728 | 238 → 241 |
| **moyenne** | **96.5 → 97.9** | | | | |

Lecture : la passe n'ajoute ni géométrie, ni maillage, ni texture (le nombre de textures vivantes est identique dans chaque paire) ; les écarts d'appels de dessin et de triangles viennent des véhicules, des passants et de la faune qui ne sont pas au même endroit d'une prise à l'autre. Le temps d'image moyen bouge de +1,5 %, dans le bruit de SwiftShader (écarts de ±20 % d'un lieu à l'autre dans les deux sens). Le tas JS varie avec l'historique de la partie (les lieux sont visités à la suite).

## Partiel

- Le regroupement des cellules en bâtiments est fait au chargement d'une zone (parcours borné à 4096 cellules, mémorisé par surface) : son coût n'a pas été isolé du temps de construction des zones.
- Calder Downtown (4.1) : la caméra est dans une tour, la capture ne montre pas les façades (avant comme après).
- Cendre et Dent-de-Corail sont restés au gîte : l'approche scriptée s'arrête à 12,7 m, juste hors de leur distance de réveil. Le réveil du gîte vers la conduite est couvert par le test unitaire.
- Le Boucher : sa mémoire et sa rupture sont tenues par le lot T, mais il est mû par l'IA des personnes (gangster des docks), pas par les phases du lot C ; ses dégâts restent ceux de son type (seule la santé est multipliée).

## Non observable ici

- Performance joueur sur matériel réel (SwiftShader seulement).
- La sensation de la traque au gîte sur une vraie partie longue (routine heure par heure), les relocalisations après plusieurs fuites.
- Le rendu en première personne : la passe ne touche que la vue de dessus (`uIslesOverview`).
