# SPEE • Suivre une piste sur Terre

Sur Verdant et dans les secteurs terrestres sans carte OSM, tu peux suivre trois indices avant d’observer la faune. Le pistage reste facultatif. En ville, la mission porte sur la balise. Sur les autres mondes, elle porte sur les prélèvements.

## Première sortie sur Verdant

1. Pose le vaisseau sur l’aire de départ et descends par la rampe. Avec le masque en place, appuie sur **P** ou choisis **Pisteur**. Sur manette, utilise le bouton Retour.
2. Tourne vers la droite en suivant la flèche. Avance avec **Z** ou **W**. Le premier indice se trouve avant le tronc, près de son extrémité ouest. Tu peux contourner le tronc de ce côté sans sauter.
3. Regarde le sol. Le losange du masque contient un, deux ou trois traits. L’anneau ambre se stabilise et devient turquoise quand la lecture est possible. À environ **4 à 5 m**, appuie sur **E** pour analyser l’empreinte.
4. Suis les tiges couchées, puis la piste fraîche. Chaque analyse donne une interprétation du passage. À la troisième, le pisteur s’éteint. Relève les yeux et tourne vers la clairière.
5. Observe séparément l’animal avec **E** à moins de 23 m. Rejoins la rampe, remonte, décolle et dépose le rapport au hangar. La mention « Piste complète et faune observée » distingue ce parcours.

Tu peux interrompre la recherche avec **P**. Le retrait du masque, le mode thermique et l’épuisement de la charge coupent aussi le pisteur. Les indices déjà analysés restent acquis pendant cette sortie, y compris après rechargement. Un retour sans observation reste un retrait. Une observation sans les trois analyses produit un rapport ordinaire.

## Ce que simule le jeu

Le terrain fournit la position initiale et le cap du brouteur. Le jeu reconstitue à rebours soixante foulées antérieures à sa ronde. La graine du site module les pas et la courbure. Le trajet longe le tronc par l’ouest et chaque appui est vérifié sur le relief. Trois contacts conservés dans l’ordre du passage alimentent les marques au sol et le masque. Les couleurs des empreintes et les indices végétaux dépendent du milieu.

La détection du masque porte sur **13 à 19 m** selon l’ancienneté relative du passage, le temps de jeu, les précipitations et la poussière. La lecture exige un appui stable et une distance **strictement inférieure à 7 m depuis les yeux**. Le calcul vérifie la direction du regard, son inclinaison et les obstacles du terrain, y compris en vue externe. La flèche indique le cap à suivre même quand le masque ne distingue encore aucune marque.

La reconstitution est propre à ce prototype non létal. La ronde actuelle de l’animal continue indépendamment des trois indices. Ceux-ci ne datent pas précisément le passage et ne permettent pas d’identifier une espèce native. Ils restent analysables pendant la sortie. Le jeu ne simule ni effacement complet sous la pluie, ni fuite persistante, ni attribution de trophée.

## Vérification hors ligne

- `node tests/spee-tracking.test.mjs` vérifie les sites terrestres du catalogue, les exclusions, la visibilité, les intempéries et la libération des ressources graphiques. Une sortie complète à 60 Hz reproduit les commandes de marche et de rotation, recharge chaque analyse et vérifie le dépôt unique du rapport.
- `node tests/spee-flight.test.mjs` conserve le parcours direct de Verdant.
- `node tests/spee-terrain.test.mjs` contrôle les collisions, la ligne de vue, les zones OSM et le relief.

Références de conception en [V7.5](../spee/SPEE_Pistage_Chasse_V75.md) et [V9.1](../spee/SPEE_Biomask_Visions_V91.md).
