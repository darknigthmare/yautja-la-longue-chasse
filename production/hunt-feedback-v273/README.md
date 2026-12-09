# Preuves de chasse V273

Base : `aec566248dc19e4d3fb538967e6045af929f89c8` ; branche
`feat/hunt-rituals-mimicry-medicomp-20261208`.

Voir [le rapport de livraison](../../docs/hunt-feedback-v273.md) pour les
changements, les commandes, les contrats et les limites de vérification.

| Fichier | Contenu |
| --- | --- |
| [verification.json](verification.json) | Résumé, empreintes et contrôle de cohérence des preuves. |
| [checks/node-test-command.json](checks/node-test-command.json) | Commande exacte, 30 fichiers de tests. |
| [checks/node-tests.txt](checks/node-tests.txt) | 310 tests réussis, aucune omission. |
| [checks/typescript-details.json](checks/typescript-details.json) | 3 cibles strictes et 863 sources résolues ; zéro diagnostic. |
| [checks/eslint.json](checks/eslint.json) | 7 fichiers ; zéro erreur et avertissement. |
| [qa/verification.json](qa/verification.json) | 25 contrôles Chromium, 620 sources et 115 assets avec leurs empreintes. |
| [qa/native-ritual-motion.mp4](qa/native-ritual-motion.mp4) | Capture native muette de 15 secondes : dépeçage, prélèvement, hissage et suspension. |
| [qa/species-blood.png](qa/species-blood.png) | Projections effilées de quatre fluides, émission Yautja. |
| [qa/species-blood-settled.png](qa/species-blood-settled.png) | Dépôts sur les surfaces d'impact. |
| [qa/suspension-forearms.png](qa/suspension-forearms.png) | Trois temps d'articulation des avant-bras sur le vrai sprite. |
| [qa/suspension-forearms-reduced.png](qa/suspension-forearms-reduced.png) | Même sprite, poses stables en mouvements réduits. |
| [qa/trophy-gravity.png](qa/trophy-gravity.png) | Cou exact et chaîne orientée vers le bas pour les deux sens et deux inclinaisons du poignet. |
| [qa/trophy-gravity-reduced.png](qa/trophy-gravity-reduced.png) | Pose du trophée sans oscillation temporelle. |
| [qa/fieldwork-contact-and-release.png](qa/fieldwork-contact-and-release.png) | Contacts et levée dans le rendu du chasseur natif, avec les nouveaux fluides. |

Les autres planches du dossier `qa` sont les régressions natives du médicomp,
du hissage, du camouflage pendant la traction, des anatomies personnalisées,
des trophées et des préférences d'accessibilité. Ce sont des rendus de scène
contrôlée, sans revendication de campagne complète ni de mesure des FPS.
