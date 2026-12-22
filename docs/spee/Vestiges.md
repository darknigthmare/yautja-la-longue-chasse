# SPEE · Vestiges

Des pierres très anciennes attendent sur les mondes lointains. Personne ne sait
qui les a dressées, et le jeu le dit : le masque lit des signes, il n'attribue
jamais un site à une espèce. Lot issu de `SPEE_Archeologie_V45.md`.

## Ce que fait le joueur

1. À pied, le masque sent un site à moins de 900 m. En survol bas, jusqu'à 2,7 km.
2. Trois plans : cercle et obélisque, sanctuaire à gradins, porte et allée de piliers.
   Chacun porte quatre stèles, lisibles dans n'importe quel ordre (E).
3. Une inscription apparaît en signes. Quelques-uns sont compris dès le départ ;
   chaque stèle nouvelle en apprend deux. Dix lectures suffisent pour tout comprendre.
4. Un site lu en entier s'éclaire et indique le suivant jusqu'à 9 km sur ce monde.
5. Le registre (L, onglet Vestiges) garde les chroniques. Les anciennes lignes
   s'éclaircissent quand de nouveaux signes sont compris.

Aucun honneur, aucun objet à prendre, aucun combat imposé. On ne fore pas, on ne
perce pas et on ne se pose pas sur un site.

## Règles techniques

- `exoRuins.ts` : au plus un site par cellule d'un cube de 1 400 m, donc ni pôle ni
  couture. Le site dépend du monde seul ; il est refusé si le relief naturel varie de
  plus de 5,5 m. Un forage ne le déplace pas. Réglages : `data/exoRuins.json`.
- `exoRuinSession.ts` : stèle à portée, texte ouvert, repère, sauvegarde
  `spee.exo.ruins`. Lecture stricte ; un registre inconnu n'est jamais réécrit.
- `ExoRuinView.ts` : pierres d'un site réunies en un seul maillage, construites une
  fois dans leur repère. Le même plan sert aux collisions et au dessin.
- Les bêtes ne contournent pas encore les pierres.

## Contrôles

- `tests/spee-exo-ruins.test.mjs` (9 tests).
- `scripts/qa-spee-exo-hunt.mjs vestiges sanctuaire porte steletactile`.
- Captures : `production/qa/evidence/spee-vestiges-20261222/`.
