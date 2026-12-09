# Captures finales de la suite V270

Ces planches sont produites par le moteur et les ressources du jeu dans une scène contrôlée. Elles emploient les vrais états de simulation, les opérations de prélèvement et de soin, ainsi que les calques des personnages. Elles ne représentent ni une partie complète de campagne ni une certification de fidélité au film.

Le rapport [`verification.json`](verification.json) conserve les douze contrôles réussis, les empreintes des 616 sources compilées et des 114 textures chargées, les mesures et les sommes des planches. Aucun média requis n'est absent et aucune erreur JavaScript n'est relevée sur la dernière exécution.

## Extraction et anatomies

[`human-skull-extraction.png`](human-skull-extraction.png) montre les moments 31 %, 62 % et 86 % de l'action réelle, puis le même corps suspendu avant et après le reçu unique. La tête et la colonne sont visibles devant le genou dès la phase intermédiaire ; la main est redessinée au premier plan. Les vertèbres qui n'ont pas encore quitté le corps sont masquées sous le plan du sol.

[`custom-anatomy-fieldwork.png`](custom-anatomy-fieldwork.png) charge les 60 véritables pièces des variantes au bouclier et au trophée porté. Chaque ligne présente le repos, l'incision, le détachement à 62 %, puis une interruption réelle. Le bouclier ou le trophée cosmétique disparaît pendant le travail et revient après interruption, sans octroi d'une nouvelle prise. Les appuis restent fixes pendant les gestes.

## Autres contrôles

- [`medicomp-native-sequence.png`](medicomp-native-sequence.png) : ouverture, pince, application, contraction et cri unique, reprise du souffle, rangement. [`medicomp-reduced.png`](medicomp-reduced.png) suit la même simulation avec effets réduits.
- [`suspended-body-and-reduced.png`](suspended-body-and-reduced.png) et [`suspension-reduced-motion.png`](suspension-reduced-motion.png) : ancrage, câble, mouvement amorti et présentation réduite.
- [`articulated-trophies.png`](articulated-trophies.png) et [`trophies-reduced-motion.png`](trophies-reduced-motion.png) : articulations et identité des ressources.
- [`species-blood.png`](species-blood.png), [`species-blood-settled.png`](species-blood-settled.png) et [`species-blood-reduced.png`](species-blood-reduced.png) : familles de fluides, fluorescence Yautja, dépôt sur les vrais supports et modes réduits.

Commande de reproduction :

```sh
HUNT_FEEDBACK_QA_OUTPUT=production/hunt-feedback-v270/followthrough/qa CHROMIUM_PATH=/tmp/chromium node scripts/qa-hunt-feedback-v270.mjs
```

Le chemin Chromium doit désigner un navigateur disponible dans l'environnement de reproduction. La fixture expose son API après le chargement des ressources ; chaque planche est ensuite déclenchée explicitement par le contrôle. Aucun rendu préalable redondant n'est lancé pendant l'évaluation du module.
