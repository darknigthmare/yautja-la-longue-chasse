# FPS fixe et mobile · De la corniche au couvain

[Les six occasions dans la bible](../../docs/MODE_FPS_YAUTJA.md#25-traques-affûts-et-duels) · [Fouets en mouvement](hosts/fouets-paysage.png) · [Les cinq bras articulés](#depuis-lépaule) · [Mains et intempéries](#mains-et-intempéries)

Sur la corniche, les deux membres de la patrouille se détachent derrière le couvert. Le biomask indique 11,2 m. La boucle du fouet de Wolf reste à droite du viseur.

![Approche de la patrouille pendant la première mission AME-P-M01, en FPS mobile](hosts/native-wolf-mobile-patrol.png)

## Captures de jeu

Dans **AME-P-M01**, mettre la chasse en pause pendant la patrouille. Choisir **Suivre en FPS mobile**, reprendre, puis avancer jusqu’à la corniche. **Quitter la rencontre** dans la pause restitue la vue d’origine. Pour le convoi de **AME-P-M04**, ouvrir la voie jusqu’au prochain relais. S’arrêter à proximité et choisir **Prendre le poste fixe**. Le jeu rend la mobilité quand l’escorte repart ou quand un adversaire déborde le poste.

### Wolf et Oni

Les colonnes montrent le repos, le déploiement, puis le retour ou la fin du geste. Chaque ligne provient d’une même session. Comparer les maillons contre la pierre claire et l’extrémité au niveau du triangle rouge. Le contact d’Oni reste simulé pendant l’animation.

![Fouet enroulé et déployé de Wolf et sortie de la chaîne d’Oni dans les deux hôtes](hosts/fouets-paysage.png)

[Voir la prise tactile de Wolf en portrait](hosts/fouets-portrait.png) · [Oni au poste fixe](hosts/native-oni-fixed-peak.png) · [Oni dans les Îles](hosts/isles-oni-mobile-peak.png)

### Depuis l’épaule

Suivre le bord gauche, entre la dernière graduation rouge et les doigts. La plaque du support reste attachée au bord de l’écran durant la rotation. Les proportions et les raccords dépendent de la pièce équipée.

![Jungle, Wolf, Celtic et Chopper au repos et en position haute](hosts/supports-paysage.png)

[Scar en portrait et au toucher](hosts/supports-portrait.png) · [Wolf dans les Îles](hosts/isles-arm-wolf-mobile-peak.png)

## Études contrôlées

Les vues suivantes placent volontairement trois membres du même groupe dans la jungle. Le moteur de campagne dessine les images. Les positions, la lumière, les orientations et les effets sur les mains ont été choisis pour comparer les rendus. Cette formation et cette météo ne décrivent aucune mission précise.

### Neuf adversaires

Au centre, le corps fait face au chasseur. À gauche, il se tourne vers l’axe. À droite, il s’éloigne. Le contrôle automatique parcourt les trois états de chacune des trois orientations. Les illustrations dérivent des sources du dépôt. Les poses de dos ou de trois quarts absentes des dessins initiaux ont été interprétées pour le jeu.

![Trois prétoriens dans la scène de contrôle](studies/xeno-praetorian.webp)

| Groupe | Ouvrir les vues |
| --- | --- |
| Corniche | [Éclaireur des cendres](studies/AME-P01.webp) · [Sentinelle des failles](studies/AME-P02.webp) |
| Chemin de halage | [Récupérateur de reliques](studies/AME-P03.webp) · [Guetteur voilé](studies/AME-P06.webp) |
| Descente de la Reine | [Drone](studies/xeno-drone.webp) · [Prétorien](studies/xeno-praetorian.webp) |
| Faune et patrouille | [Drone errant](studies/common--wandering-xeno-drone.webp) · [Tique à spores](studies/common--spore-tick.webp) · [Patrouille coloniale](studies/common--colonial-patrol.webp) |

### Mains et intempéries

Le même éclairage et la même prise permettent de distinguer les gouttes, les traces et l’usure. Les deux vues sous la pluie utilisent la même santé. La seconde applique le réglage de réduction du sang.

| Pluie et contact | Pluie et réduction du sang |
| --- | --- |
| [![Pluie avec projections](studies/mains-pluie.webp)](studies/mains-pluie.webp) | [![Usure seule sous la pluie](studies/mains-filtre.webp)](studies/mains-filtre.webp) |

[Neige](studies/mains-neige.webp) · [Sable](studies/mains-sable.webp) · [Cendres](studies/mains-cendres.webp) · [Brume](studies/mains-brume.webp)

## Emporter la galerie

Le fichier autonome rassemble 23 vues. On peut passer d’une pose à l’autre au clavier ou au toucher. Les images y sont intégrées avec leurs octets d’origine. Un navigateur récent suffit pour consulter la galerie hors ligne.

```sh
node production/fps-trails-20261212/gallery.mjs apercus-fps.html
```

[Voir les commandes tactiles après le changement de modèle](hosts/isles-wolf-fixed-controls.png)

## Reproduire les contrôles

Les [captures interactives](hosts/report.json) utilisent les composants de jeu de campagne et des Îles pilotés dans Chromium, avec des profils préparés par les mécanismes de sélection du jeu. La patrouille a été suivie jusqu’au contact puis quittée depuis la pause. Les autres occasions ont été exercées par [les tests de scénario](../../tests/fps-hunt-encounters-v1.test.mjs). Le portrait utilise la simulation tactile du navigateur. Les contrôles ne couvrent ni un téléphone physique, ni une campagne terminée, ni un paquet PC installé.

Les [études de poses](studies/report.json) détaillent les cellules effectivement dessinées. Le [registre des planches](../../app/game/data/fpsEnemyFacingV1.json) conserve les sources et leurs empreintes. Dans les Îles, les rôles en uniforme sans modèle propre partagent une planche et n’exposent que le repos et la marche. Les boss et les actions scénarisées gardent leurs propres images. Certains noms longs du biomask sont abrégés selon la largeur disponible.

Depuis la racine du dépôt, avec les dépendances verrouillées et Chromium installé, lancer les commandes suivantes. Pour les essais graphiques, définir `CHROMIUM_PATH` si nécessaire. Le script de jeu écrit dans un répertoire temporaire par défaut.

```sh
node scripts/measure-fps-facing-20261212.mjs
node scripts/qa-fps-hand-surface-v1.mjs
node scripts/qa-fps-trails-poses-20261212.mjs /tmp/fps-trails-studies
node scripts/qa-fps-trails-20261212.mjs
bash production/fps-trails-20261212/regressions-command.txt
node production/fps-trails-20261212/verify.mjs
```

[Résultats et périmètre de la compilation](checks.json) · [Galerie de la passe précédente](../fps-hunt-20261212/README.md)
