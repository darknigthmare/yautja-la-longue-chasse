# Passage du guide

Dans le registre de mobilité des Forges, ouvre la fiche du Burrow Wyrm recruté et choisis **Monter · Passage du guide**. Il faut le seuil de monte BOND 50 et une monture en état de partir. Le banc `/dev?lieu=dev-mount-terrain` applique les mêmes commandes de chevauchée dans une session de test.

1. Immobilise la monture auprès du guide, à l’entrée de la veine.
2. Interagis pour fouir et chevauche sous terre jusqu’à la poche de sortie. La carte signale la veine à suivre.
3. Émerge dans la poche. Immobilise la monture près de l’ouverture, relâche Interagir et appuie de nouveau pour donner le signal.
4. Observe le guide traverser, puis reviens en surface et arrête la monture au refuge.

L’ouverture dure douze secondes de simulation et le guide met quatre secondes à traverser. Si elle se referme pendant son passage, le guide revient à l’entrée. Il faut reprendre la veine depuis l’entrée pour la rouvrir. La position du guide découle des pas de simulation enregistrés et les délais sont suspendus en pause. Le crédit V156 compte une séance après la traversée et le retour. Une récupération sans passage complet ne donne aucun BOND.

Les Galeries du puits fossile gardent leur parcours de découverte de la cavité. Le Passage du guide couvre le franchissement d’un allié dans ce circuit. Les raccords aux biomes de chasse et aux îles suspendues, ainsi que le combat aérien, gardent leurs critères.

La recette automatisée `tests/mount-terrain-xviii.test.mjs` couvre le signal, la fermeture, le nouveau creusement, l’import pendant la traversée et le règlement. Le cas Chromium `monture-escorte-sous-terre` utilise les commandes du banc.
