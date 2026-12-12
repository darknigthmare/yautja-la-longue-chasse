# Objets par type de lieu — 12 décembre 2026

Story : ISLES-PLACES-20261212. Captures prises avec `node scripts/perf-isles-archipelago-v1.mjs --review --sites … [--shift dx,dz]`
(Chromium sans écran, WebGL logiciel, 1280 × 720, midi, interface masquée).

| Fichier | Lieu | Ce qu'on y voit |
|---|---|---|
| `town-maple-hollow-2.4.png` | Maple Hollow (2.4), rue au sud-est du repère | trottoirs clairs, chaussée grise, feux aux angles, lampadaires, bancs, abribus, arbre de rue, borne à incendie, voiture |
| `school-2.5.png` | École (2.5) | cars scolaires, jeux, but, bancs, poubelles, abribus, lampadaires, voiture |
| `farm-2.7.png` | Ferme (2.7) | tracteurs, abreuvoirs, charrettes, tas de bois, botte de foin, épouvantail, clôture |
| `warehouses-5.1.png` | Entrepôts (5.1) | camion, chariot élévateur |
| `northwick-13.1.png` | Northwick (13.1) | pick-up, fourgon, un petit engin bleu (non identifié à l'image) |

## Vérifié

- Tests : `tests/isles-places-v1.test.mjs` 7/7, `tests/isles-archipelago-world-v1.test.mjs` 23/23, `tests/isles-render-resources-v270.test.mjs` 18/18 ;
  tous les `tests/isles-*.mjs` passent, sauf trois fichiers qui lisent des sources absentes de cette extraction partielle.
- Navigateur : les cinq lieux ci-dessus, vus un par un.

## Non vérifié

- Calder Midtown (4.3) et Downtown (4.6) : les tours cachent la rue dans la vue de dessus ; les trottoirs, passages et feux y sont
  couverts par les tests, pas par une capture lisible.
- Les passages piétons ne sont pas visibles sur la capture de Maple Hollow (hors cadre ou cachés par les toits).
- Les 43 autres types de lieux (port, marina, aéroport, mine, zoo…) n'ont pas été regardés un par un.
- Aucune mesure de performance après ce lot.

## Défauts vus et laissés

- En ville, la vue de dessus est presque toute occupée par les toits : la rue se lit mal.
- Les ombres des immeubles assombrissent la chaussée au point de la confondre avec l'asphalte.

## Seconde passe : 17 espèces et 18 métiers (même jour)

- Tests : tous les `tests/isles-*.mjs` passent, sauf les trois fichiers absents de cette extraction.
- Navigateur : le jeu charge avec les nouvelles données à Harvest Flats (2.7) et à l'autel de Verdant (9.1), sans erreur de page.
- **Non vu à l'écran** : aucune des 17 espèces ni aucun des 18 métiers n'a été identifié sur une capture. La recette a cherché
  une vache et un gnou près de ces deux lieux et n'en a trouvé aucun.

## Troisième passe : places pavées (foire, port, quai, parking)

Avant, le sol pavé d'une foire ou d'un port était traité comme une rue : seuls quelques véhicules y étaient posés
(la foire 6.3 ne montrait qu'un fourgon). Une tuile de route sans marque dans un lieu est maintenant sa place pavée
et reçoit les objets du lieu.

| Fichier | Lieu | Ce qu'on y voit |
|---|---|---|
| `fair-6.3.png` | Fête foraine (6.3) | étals, tentes, kiosque, parasol, mât et drapeau, bancs, poubelles, lampadaires |
| `port-5.2.png` | Port (5.2) | camions, conteneurs, touret de câble, chariot élévateur, piles de caisses |
| `beach-4.13.png` | Plage (4.13) | parasol, transats, cabines, bancs, poubelles, lampadaires, voiture, palmiers |

Défaut vu et laissé : la cour du centre commercial (6.1) reste vide sur la capture ; l'aéroport (4.16), la marina (4.12),
l'église (7.3) et le ranch (14.3) ont été capturés mais pas regardés.

## Quatrième passe : espacement des objets

Vu à l'aéroport (4.16) et au ranch (14.3) : un car posé sur une voiture et deux fourgons, une charrette dans une voiture
(un objet par tuile de 2 m, mais un car fait 10 m). Règle ajoutée dans `islesPropsV1.ts` : jamais deux objets tirés sur
des tuiles voisines, rien à moins de deux tuiles d'un objet long (car, camion, conteneur, barque…).

| Fichier | Ce qu'on y voit |
|---|---|
| `airport-4.16-spaced.png` | même cadrage après la règle : plus aucun chevauchement ; moins d'objets qu'avant |
| `ranch-14.3-spaced.png` | même cadrage après la règle : plus aucun chevauchement |

Test : `tests/isles-places-v1.test.mjs`, « two drawn props never stand on neighbouring tiles » (cinq lieux).
Les captures des passes précédentes datent d'avant cette règle : les lieux y sont un peu plus chargés qu'ils ne le sont maintenant.
Lampadaires et feux gardent leur pas fixe et peuvent encore toucher un objet voisin (non corrigé).
