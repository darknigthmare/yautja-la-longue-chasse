# Le marquage du biomask terrestre

L’écran Analyse utilise les sept couleurs et les règles du §8.2 de la [bible de gameplay Terre](../../campagne/TERRE_GAMEPLAY_MISSIONS_20261121.md). Les trois pointes et les arcs proviennent du [réticule V210](../../../art-source/v210/earth-interface/cible.svg). Chaque centre possède aussi une découpe identifiable sans la couleur. Les [sept maîtres SVG](../../../art-source/v212/earth-target-marks) et les [sept sprites WebP transparents du jeu](../../../public/game/interface/v212/earth-target-marks) mesurent 128 × 128 pixels.

| Couleur | Lecture dans le jeu | Rencontre |
| --- | --- | --- |
| Rouge | Proie armée et digne | Patrouille du Congo, abatteurs de Bornéo |
| Or | Proie principale du contrat | Dray, Ilić, Carver avant la reddition |
| Blanc | Non-combattant | Porteurs du Congo, Hanne Lund, Carver après la reddition |
| Jaune | Contact incertain | Lecture à deux, trois ou quatre cases d’une signature |
| Bleu | Équipe spécialisée | Relève d’ARGOS à Norilsk |
| Vert | Faune apex | Léopard du Congo, loup du Gobi |
| Gris barré | Espèce protégée | Ours du Gobi, observable depuis le bord de son territoire |

La distance est mesurée en déplacements horizontaux ou verticaux sur la grille. Pour identifier une signature jaune, approcher à une case ou moins puis scanner de nouveau. Le changement de visée conserve la marque du contact identifié. Au changement d’objectif, le terrain passe à l’acteur de la nouvelle scène. Les scans sont facultatifs et le journal des commandes les reconstruit au chargement. Les portées sont un réglage du jeu. La bible donne les catégories et leurs significations, sans fournir de réticules de référence des films.

## Parcours vérifié

Dans le composant de terrain de production, le contrat T-CT-13A commence à quatre cases de l’ours. Le premier scan affiche une signature jaune et garde l’identité inconnue. Deux déplacements à droite puis un vers le bas suffisent pour identifier l’ours à une case, avec l’alerte à zéro. Le retour en vue normale conserve le signe gris barré sur la grille. Les sept images du code des marques ont été décodées dans Chromium et le parcours a été exercé à chaque largeur.

[Vue mobile à 390 pixels](analyse-390.png) · [Vue à 1 280 pixels](analyse-1280.png) · [Tests de classification, de relecture et de portée](../../../tests/earth-biomask-analysis.test.mjs)
