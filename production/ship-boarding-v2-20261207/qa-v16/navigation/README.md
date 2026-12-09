# Preuves V16 — navigation entre les ponts

Rapport : [navigation physique V16](../../../../docs/ship-boarding-v16-navigation-20261208.md).

| Pièce | Contenu |
| --- | --- |
| [commands.json](commands.json) | Commandes réellement exécutées, codes de sortie et portée. |
| [validation.json](validation.json) | Résultats, configuration locale et empreintes SHA-256. |
| [node-tests-v16.log](node-tests-v16.log) | 12 nouveaux tests réussis, avec parcours physiques et checkpoint du Canvas. |
| [node-tests-neighbors.log](node-tests-neighbors.log) | 75 tests voisins réussis dans cinq fichiers. |
| [eslint.log](eslint.log) | Lint strict des cinq fichiers, code 0 ; journal vide. |
| [huntcanvas-companion-integration.txt](huntcanvas-companion-integration.txt) | Fonction exacte transmettant l'identité d'abordage aux acolytes natifs. |

Les tests parcourent une vraie barge générée, deux passerelles à même altitude, trois ponts reliés par des échelles partielles, une cloison, un corridor de hauteur limitée et une route impossible. Une archive native version 3 prise pendant l'escalade est restaurée puis comparée sur 420 images. Un retrait complet fait rejoindre le sas aux trois passagers par leurs déplacements réels, puis vérifie l'embarquement, la séparation et les reçus finaux.

Les positions initiales et celle du chasseur sont contrôlées. Les corps, collisions, dégâts, états de passagers, sérialiseur et décodeur proviennent du jeu. Aucun champ de navigation n'est ajouté aux archives.

Les journaux sont copiés sans transformation depuis les passes terminées. Le relevé de provenance est établi après ces passes. Les cinq fichiers du lot sont restés identiques entre leur dernière exécution pertinente et ce relevé. Le fichier complet `HuntCanvas.tsx` étant aussi modifié par le chantier graphique, son empreinte est explicitement une observation de documentation ; le raccord de navigation testé est conservé séparément.

Les ascenseurs et plateformes mobiles, le routage temporel parmi les dangers, les parcours navigateur et la performance graphique ne sont pas qualifiés par ce dossier. Le rapport V16 global et les résultats CI portent leurs propres preuves. Les dossiers V14 et V15 restent historiques.
