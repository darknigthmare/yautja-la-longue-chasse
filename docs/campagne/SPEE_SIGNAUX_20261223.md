# SPEE · roches et signaux entre les mondes

Suite de `SPEE_VOL_20261222.md`, demande du 22 décembre 2026.

## Roches

Des essaims dérivent autour des astres, plus denses dans les ceintures. Une même place contient toujours les mêmes roches. **R** (ou le bouton « Tirer ») les brise et rend de l'énergie. Les grosses donnent aussi du métal noir, du cristal chantant ou de la résine fossile. La navette rebondit sur elles, le vaisseau-mère les broie.

Un repère sur la vitre donne la roche la plus proche à portée de tir et sa distance. Il laisse la place au signal tant que celui-ci attend une réponse, et ne sert jamais de destination.

## Signaux

**C** écoute autour du vaisseau. Un astre porte au plus un signal par jour de mission, à 16 à 42 ks. Hors de la vitre, une flèche indique où tourner. En hyperespace, un signal s'offre parfois quelques secondes : couper le moteur mène à lui.

| Signal | Sur place | Geste | Gain |
|---|---|---|---|
| Appel de détresse | Épave d'éclaireur, brisée en deux | **E** fouille, puis **R** la détruit | Parts et énergie |
| Balise faible | Capsule de chasse à la dérive | **E** la récupère | Parts et énergie |
| Vaisseau voilé | Vaisseau d'un autre clan, qui lève son voile | **E** répond au salut | Énergie |
| Écho minéral | Filon de cristal | **R** | Cristal et énergie |

Le livre de chasse compte les signaux suivis.

## Sources

- Le chasseur qui répond à un appel de détresse, fouille l'épave et efface les traces vient du film de 2007. L'épave ne peut être détruite qu'après la fouille.
- Capsules et éclaireurs reprennent les modèles de `SPEE_VAISSEAUX_20261222.md`.
- Un Banni n'attaque jamais par surprise : aucun signal n'est un piège.
- Roches, gains, filons, salut entre clans et fréquence des signaux sont des choix de jeu.

## Réglages

`app/game/spee/data/spaceFinds.json`. Carnet : clé `spee.star.finds`, 64 derniers signaux retenus.

## Limites

- Équilibrage non joué, sons repris des duels et non écoutés, aucune mesure sur vraie carte graphique.
- Épaves, capsules et vaisseaux croisés sont dessinés deux à trois fois plus grands que nature, comme en duel.
- Un signal en cours n'est pas sauvegardé : après un rechargement, il faut balayer de nouveau.
- Roches brisées oubliées au rechargement. Pas de roches dans le système solaire.
