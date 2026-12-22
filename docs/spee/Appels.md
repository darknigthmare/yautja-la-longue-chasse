# SPEE · Appels du clan

À bord, le livre de chasse porte un onglet Appels. Trois appels y attendent ; le
chasseur en accepte un, le tient au loin, puis revient en rendre compte.

## Ce que fait le joueur

1. Au hangar, « Chasses lointaines » ouvre le livre. Sans trophée, il s'ouvre sur les appels.
2. Un seul appel à la fois. Seul ce qui est accompli après l'acceptation compte.
3. Pendant la chasse, une ligne du panneau donne l'avancée ; le livre (L) la rappelle.
4. Une fois l'appel tenu, il faut rentrer à bord et rendre compte.
5. Un appel tenu laisse une marque et regarnit les soins. Six rangs, de « Sans
   marque » à « Mémoire du bord », de 0 à 16 marques.

On peut abandonner un appel sans rien perdre. L'honneur ne vient que des trophées :
un appel n'en donne jamais. Aucun appel ne demande de tuer une bête sans défense ;
« La main juste » exige le contraire, et deux appels se tiennent sans tuer.

## Règles techniques

- `exoCalls.ts` : règles pures. L'avancée se calcule sur les registres existants
  (trophées, relevés, vestiges) depuis le point de départ noté à l'acceptation.
- Sauvegarde `spee.exo.calls`, lecture stricte ; un registre inconnu n'est jamais réécrit.
- Appels, rangs et textes : `data/exoCalls.json`.
- `ClanCalls.tsx` : ce nom évite la confusion avec `exoCalls.ts` sous Windows.
- Sur téléphone, la ligne d'avancée est dans le panneau « Faune » replié.

## Contrôles

- `tests/spee-exo-calls.test.mjs` (5 tests).
- `scripts/qa-spee-exo-hunt.mjs appels appelstactile`.
- Captures : `production/qa/evidence/spee-appels-20261222/`.
