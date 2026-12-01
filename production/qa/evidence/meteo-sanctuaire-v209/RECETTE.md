# Nivalis-K et Cinder-12

La fiche R2-M024.2 demande du givre sur les bords de l’écran. La fiche R2-M024.3 demande une onde à l’impulsion du sanctuaire et l’extinction des icônes des armes qui consomment de l’énergie. Les deux descriptions se trouvent aux lignes 2272 et 2303 de `docs/campagne/BIBLE_DE_CAMPAGNE.md`.

| Situation en jeu | Signal attendu |
| --- | --- |
| Nivalis, hors de la zone de whiteout, en accalmie ou pendant son avertissement | Les quatre coins restent dégagés. |
| Nivalis, chasseur au contact de la zone pendant sa phase active | Les cristaux occupent les quatre coins de la vue. Le réticule et le centre de la scène restent libres. La sortie de la zone les retire. |
| Nivalis avec contraste renforcé | Le givre occupe la même surface avec une opacité réduite. La préférence de mouvement réduit le rend immédiatement fixe. |
| Cinder, avant le duel | Le lanceur plasma et le disque conservent leur éclairage. |
| Cinder, première impulsion du sanctuaire | Une onde de 1,2 seconde part de la position du Paria à l’instant précis du signal. Les trois arcs et leur couronne se dilatent. La préférence de mouvement réduit maintient la couronne à rayon fixe. |
| Cinder, verrouillage maintenu | Le plasma et le lancement du Smart Disc sont éteints et marqués « Lancement brouillé ». Arc, combistick et lames gardent leur éclairage. Le joueur peut changer d’arme. Le rappel d’un disque déjà lancé reste disponible. |
| Cinder, fin du verrouillage | Les icônes retrouvent leur éclairage. Une reprise de checkpoint pendant le brouillage rétablit son état sans rejouer l’onde initiale. |

Les cinq pictogrammes reprennent les silhouettes des modèles livrés dans `public/game/assets/v2/actors/yautja/hunter/equipment/` (lames et canon) et `public/game/assets/v3/actors/yautja/hunter/weapons/` (combistick, disque et arc). Les exports WebP sont sans perte, avec transparence. Le givre possède une source SVG originale. L’onde utilise des arcs calculés à partir de l’horloge du combat.

Le contrôle Chromium appelle le constructeur d’état et les fonctions de simulation de la campagne, puis monte les contrôles React et dessine l’onde sur un fond uni pour isoler les effets. Les trois captures sont des vues de vérification. Les 21 assertions se trouvent dans `controle-climat.json`. Les suites de dangers environnementaux et de systèmes de chasse passent 26 tests.
