# SPEE 11 · Le vaisseau-mère et ses deux postes de pilotage

## Lire le vaisseau

Le Clan Ship mesure **600 m d’envergure**. Une aile en croissant relie le corps central aux deux nacelles relevées. Depuis l’arrière, les six tuyères entourent les trois chevrons de la poupe. La longueur des jets varie avec la commande visuelle de poussée. La passerelle surélevée, ses lames de refroidissement et la quille plus courte permettent de distinguer le dessus du dessous.

Depuis la proue, le rectangle turquoise délimite la baie. Les deux rangées de chevrons s’animent vers son centre pendant l’approche. La navette rejoint le [berceau](cockpit.md) par l’ouverture réelle du modèle. La coque et les bras du hangar sont deux ensembles distincts. Les bras, le seuil et les rails réduisent le passage utilisable à l’intérieur.

La commande **V** alterne la vue de poursuite et le poste de pilotage du véhicule actif en vol libre. La passerelle du vaisseau-mère a une verrière large. La navette conserve son siège, ses poignées et son habitacle. Les deux consoles donnent l’altitude en kilomètres, le cap en degrés et la vitesse en mètres par seconde. La barre lumineuse indique l’intensité visuelle des moteurs. Elle ne sert pas de jauge de carburant.

## Échelle et orientation

| Mesure locale | Valeur |
| --- | --- |
| Centre du berceau | X = 0, Y = 0, Z = 0 m |
| Bâbord et tribord | X de −300 à +300 m |
| Hauteur du solide | Y d’environ −58 à +86,6 m |
| Seuil du hangar | Z = −12,55 m |
| Extrémité de la proue | Z = −12,52 m |
| Première cloison pleine derrière le berceau | Z = +23 m |
| Caméra de poursuite du vaisseau-mère au repos en paysage large | 650 m sur l’axe arrière et 130 m au-dessus du berceau |

[Carrier.ts](../../app/game/spee/Carrier.ts) construit un modèle original à partir de sections de coque, de plaques, de conduites et de couronnes de réacteurs. Les couleurs prolongent l’acier bleu, le bronze, l’ambre et le turquoise du hangar existant. Les trois chevrons reprennent le motif de sa cloison arrière. Cette variante est propre à SPEE. Les proportions internes hors du hangar et les travaux de maintenance à bord restent à définir.

La [carte solaire](systeme-solaire-3d.md) utilise le même extérieur. Dans le repère de la maquette, le haut du pont suit le rayon orbital et la proue regarde dans le sens du mouvement. La carte conserve son orbite circulaire de démonstration à 408 km. Pendant le vol piloté, les coordonnées du journal de bord déterminent la position du vaisseau.

## Continuité de la vue

[SpaceView.ts](../../app/game/spee/SpaceView.ts) réutilise le globe, les cartes terrestres et la date de mission. La caméra locale utilise l’est, la verticale et le sud comme axes positifs. Le cap zéro regarde vers le nord. Un quart de tour positif oriente la proue vers l’est. La caméra recule en portrait pour conserver les deux nacelles dans le champ.

Le globe, le vaisseau-mère et l’habitacle utilisent des plages de profondeur distinctes. Les rayons qui s’éloignent de la Terre ne rencontrent plus sa face opposée derrière la caméra. Au départ de la navette, la hauteur du bras de poursuite reprend la fin de la séquence de lancement. Au retour, le cadrage converge vers le début de la séquence d’amarrage. Le modèle extérieur du vaisseau-mère cesse d’être dessiné au-delà de 150 km de la caméra.

## Contrôles

Depuis la racine du dépôt, avec Node 24 et Chromium disponible localement, exécuter `SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test --test-isolation=none tests/spee-carrier.test.mjs tests/spee-solar-view.test.mjs`.

Les contrôles vérifient les dimensions, le passage par rayons à travers la coque extérieure, l’orientation en orbite, la réponse des moteurs et du balisage, le cadrage des deux véhicules et la libération des ressources. Le test WebGL contrôle aussi la présence d’un seul limbe terrestre et la survie des cartes partagées après fermeture de la vue spatiale.

La revue a utilisé Chromium 154 hors réseau avec les textures locales. Le banc de coque a cadré la proue, la poupe et le sas en 980 × 550. Le banc de vol a chargé le monde et la simulation à 43,72° N et 7,39° E, à 408 km, en 920 × 520 puis en 410 × 760. Les vues de la navette en approche reprennent la pose initiale d’amarrage. Ces contrôles figés ne mesurent ni la fluidité sur téléphone ni les collisions pendant la manœuvre. La coque seule regroupe les métaux, les feux fixes, le guidage et les six jets en quatre lots graphiques.
