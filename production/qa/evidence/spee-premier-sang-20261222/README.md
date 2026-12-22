# SPEE « Premier sang » à l'écran : preuves du 22 décembre 2026

Recette : `scripts/qa-spee-exo-hunt.mjs`, onze scènes, aucune erreur console.

- 01 à 24 : rencontres mises en scène avec les vrais écran, règles et sauvegarde.
- 25 et 26 : vrai voyage depuis l'orbite, puis faune générée par le monde.
- `rapport.json` : durées de la recette et temps par image.

Le rendu est logiciel, sans carte graphique : environ 106 ms par image au calme et
112 ms en combat (médianes). Seul l'écart entre les deux est instructif ; il ne dit
rien de la fluidité sur une vraie machine. Le temps du jeu avance d'au plus 50 ms
par image.

Non vérifié : ressenti, équilibrage, manette réelle, carte graphique réelle.
