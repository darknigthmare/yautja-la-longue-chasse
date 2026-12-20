# Hunter Speeder · Chaussée des Racines

Le véhicule de reconnaissance est disponible au départ des **Marais Luminescents**, sur la liaison entre la cité et la Veillée des Racines. Les conditions d’accès habituelles au village s’appliquent. La marche reste possible sur tout le trajet.

## Prise en main

1. Au premier départ, marche vers la droite jusqu’à la selle. Utilise **Interagir** (E par défaut) pour lire les consignes. Pour transporter le capteur de crue, charge-le avec **Sauter** (Espace par défaut) au quai, avant de monter.
2. Interagis à nouveau pour monter. Laisse les stabilisateurs s’allumer, accélère vers la droite et interagis quand le tableau de bord demande de freiner. Le premier arrêt contrôlé libère la pleine puissance. Si tu atteins la limite de la zone d’essai, repars vers la gauche et freine en mouvement.
3. Gauche et droite commandent la poussée sur la chaussée. Haut et bas décalent la machine. Passe en bas au gué proche de la cité, en haut à celui du village. Si une racine te bloque, décale la machine avant de réaccélérer.
4. Freine puis interagis à l’arrêt pour descendre sur la terre ferme. Le Speeder reste sur place. Aux extrémités, continue jusqu’à la butée automatique avant de descendre pour amarrer la machine.
5. Au quai du village, livre le capteur puis charge le relevé scellé. Le seuil du village se trouve encore quelques mètres plus loin, à pied. Au retour, remets le relevé au quai de la cité. Le convoi est facultatif et sa remise est unique par campagne.

Les touches affichées suivent les réglages. Sur manette, utilise le stick ou la croix, le bouton de confirmation pour interagir et le bouton 2 (index Gamepad) pour le colis. Sur écran tactile, les flèches peuvent être maintenues ensemble. La pause mémorise le véhicule, y compris en mouvement. À la sortie de la région, la sauvegarde transfère la machine stationnée à la campagne dans la même écriture que le retour en ville.

## Sources et part de conception

- Le [catalogue V33](v33-vehicles-production-manifest.json), entrée 6, décrit la traversée rapide des terrains ouverts et des eaux peu profondes. Les planches [V34](v34-vehicles-production-manifest.json) fournissent les deux côtés de la coque, l’activation antigravité et les inclinaisons. Les images d’origine restent intactes. Le pilote utilise la pose articulée du rig existant. L’enjambement ne dispose pas d’un clip dédié.
- La [bible cumulative V6](https://drive.google.com/file/d/1kBa26-IY91k3uKughLaanIzUa57ZYAU3/view), feuille « Véhicules et montures », colonnes H à K, décrit la formation, l’approche du point d’accès, le chargement, l’espace libre, le trajet relié et la sauvegarde. La fiche MOB-25 évoque aussi une transition entre sol et eau dans les marais.
- Le nom « Spee » et le Hunter Speeder n’ont pas de fiche nominative dans ce classeur. La machine conserve son identifiant du catalogue, distinct du skiff MOB-25. L’affectation aux Marais, le pilotage solo, les deux gués, les paramètres physiques, la formation au freinage et le convoi de mesures sont des choix de conception locaux. Ils ne donnent aucun rang, trophée ou crédit de contrat. La machine reste sur cette liaison.

## Vérification

Depuis la racine du dépôt, exécuter `node --test --test-isolation=none tests/hunter-speeder.test.mjs tests/homeworld-region-return-v68.test.mjs` sous Node 24, ou lancer les deux fichiers séparément avec Node. Les tests simulent l’approche, le freinage, le transport, le franchissement, les transferts de sauvegarde et la récupération après échec de confirmation. Une vérification visuelle complémentaire consiste à interrompre la traversée du premier gué, reprendre avec la soute pleine et vérifier les repères du second gué dans les deux sens.
