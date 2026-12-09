# Preuves de chasse V274

Base : `11092e71109653d6bb04b65b05f2df04771b05cc` ; branche
`feat/hunt-rituals-mimicry-medicomp-20261208`.

Voir [le rapport de livraison](../../docs/hunt-feedback-v274.md) pour les
changements, les commandes, les contrats et les limites de vérification.

| Fichier | Contenu |
| --- | --- |
| [verification.json](verification.json) | Résumé et empreintes des sources, ressources et preuves. |
| [checks/node-test-command.json](checks/node-test-command.json) | Commande exacte des 32 fichiers. |
| [checks/node-tests.txt](checks/node-tests.txt) | 318 tests réussis, aucune omission. |
| [checks/typescript-details.json](checks/typescript-details.json) | 5 cibles strictes, 863 sources résolues, zéro diagnostic. |
| [checks/eslint.json](checks/eslint.json) | 9 fichiers, zéro erreur et avertissement. |
| [qa/verification.json](qa/verification.json) | 29 contrôles Chromium, 620 empreintes de sources et 115 assets. |
| [qa/medicomp-palm-and-fingers.png](qa/medicomp-palm-and-fingers.png) | Six temps natifs : paume sur le boîtier et doigts devant les objets. |
| [qa/medicomp-custom-left.png](qa/medicomp-custom-left.png) | Anatomie personnalisée à gauche, avec retour du bouclier après soin. |
| [qa/medicomp-grip-reduced.png](qa/medicomp-grip-reduced.png) | Prises conservées avec les mouvements réduits. |
| [qa/suspended-skull-drip.png](qa/suspended-skull-drip.png) | Origine de gouttes natives : tête, cou pendant le geste, cou après validation. |
| [biomask/report.json](biomask/report.json) | 3 reprises audio réelles, 20 empreintes de sources et 9 assets. |
| [biomask/01-retry-real-playback.png](biomask/01-retry-real-playback.png) | Restitution rétablie après erreur réseau. |
| [biomask/02-final-queue-recovery.png](biomask/02-final-queue-recovery.png) | Dernier extrait de la fréquence B de nouveau jouable. |
| [biomask/03-source-switch-paused.png](biomask/03-source-switch-paused.png) | Trace de B figée en pause après changement de source. |
| [qa/native-ritual-motion.mp4](qa/native-ritual-motion.mp4) | Régression native muette de 15 secondes, identique à V273, régénérée sur les sources V274. |

Les autres planches sont les régressions natives du hissage, du sang par
espèce, des trophées, des avant-bras suspendus et de l'accessibilité. Le cercle
sur la planche des gouttes indique leur origine observée ; leur vol n'est pas
intégré sur cette planche de mesure. Les preuves historiques V270–V273 ne sont
pas réécrites. Ces scènes contrôlées ne constituent pas une campagne complète
ni une mesure de performance.
