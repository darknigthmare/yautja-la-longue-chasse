# SPEE : la première sortie guidée (27/12/2026)

Story SPEE-PREMIERE-SORTIE. Système A34 de la version 2D (« Première chasse, entraînement ») ; le cercle d'entraînement était déjà fait avec la Fosse.

## Déroulé

Repris de `app/game/systems/firstHuntSoloV90.ts`, joué sur n'importe quel monde ouvert au lieu d'une galerie :

1. **Outil** : le vétéran demande de sortir une arme et de la garder en main.
2. **Lecture** : Vek demande de lire trois charges jusqu'au retrait. Une charge pendant laquelle on frappe ne compte pas.
3. **Frappe** : pendant le retrait. Le repli reste permis à tout moment.
4. **Retour** : Saar rappelle qu'une blessure ne disparaît pas.
5. **Rapport** à bord : résultat réel, charges lues, coups reçus.

Un repli ou une chute est dit tel quel, et la sortie reprend du début à la pose suivante. Prendre une proie avant les trois lectures ne bloque rien.

## Règles

- Seulement pour un chasseur sans trophée. « Je connais la chasse » l'arrête pour de bon.
- Ne donne ni honneur ni objet, comme en 2D où l'entraînement ne vaut pas le rite.
- Registre `spee.exo.first-outing` strict : un contenu inconnu est conservé, jamais écrasé.
- Muet dans la réserve, la Fosse, le monde natal et les galeries.

## Différences avec la 2D

- Saar et Vek marchent à côté du chasseur : voir [les compagnons](SPEE_COMPAGNONS_20261227.md). Une charge qu'ils brisent ne compte pas comme lue.
- La répartition des trois postes et la répétition commune ne sont donc pas reprises.
- Proie vivante du monde visité, au lieu du drone d'exercice.

## Contrôles

- `tests/spee-first-outing.test.mjs` : six tests.
- Recette `node scripts/qa-spee-exo-hunt.mjs premiere`, ordinateur et téléphone couché.
- Captures : `production/qa/evidence/spee-premiere-sortie-20261227/`.
- Corrigé au passage, téléphone couché : le bouton de vue et les messages ne recouvrent plus la troisième rangée de touches.
