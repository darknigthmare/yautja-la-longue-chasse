# SPEE — duel entre vaisseaux (22/12/2026)

Portée : vol libre dans les systèmes lointains. La prospection autour de la Terre ne change pas.

## Principe
Des chasseurs bannis se cachent près de certains astres, au moins un par système, jamais près d'une station. Leur place et leur force viennent du catalogue et ne changent pas.
Un banni n'attaque jamais le premier : le joueur le défie (F, croix bas), ou passe son chemin.

## Rythme du duel
1. **Voilé** : l'adversaire tourne autour du joueur. Seule une ombre reste visible. Le scanner (L) perce le voile six secondes.
2. **Il vous vise** : une alerte visuelle et sonore précède chaque salve. Deux coups au but pendant l'alerte rompent l'attaque.
3. **Tir** : il vise la trajectoire du moment. Une poussée de côté évite la plupart des tirs.
4. **Blindage baissé** : ses plaques s'ouvrent pour refroidir. Chaque coup compte alors 3,75 fois plus.

Commandes : R ou gâchette haute droite pour tirer, ZQSD, Espace et C pour esquiver, B pour rompre.

## Issue
- **Victoire** : le banni ne revient pas. L'épave donne du métal et du cristal pour la forge. Aucun honneur : il vient seulement des trophées.
- **Défaite** : l'adversaire laisse le joueur dériver, énergie à 20 % au plus. L'expédition n'est jamais perdue.
- **Rupture** : aucune perte.

Le duel en cours n'est pas sauvegardé. Les victoires sont dans un registre séparé, `spee.star.duels` version 1. Réglages : `app/game/spee/data/starDuel.json`. Les noms et les vaisseaux sont des créations du jeu.

## Reste ouvert
- Équilibrage par de vraies parties ; les durées ne sont vérifiées que par des pilotes simulés.
- Plusieurs adversaires, abordage, vaisseaux d'autres espèces.
- Visée au doigt : elle passe par le glissement sur l'écran, sans aide supplémentaire.
- Coût sur une vraie carte graphique.

## Preuves
`tests/spee-star-duel.test.mjs` ; scènes `duel` et `dueltactile` de `scripts/qa-spee-exo-hunt.mjs` ; captures dans `production/qa/evidence/duel-spee-20261222/`.
