# Qualification UI native V277 — commit 8e239752

Statut : **13 contrôles réussis sur 16 attendus ; exécution CI échouée lors de la préparation du 14e scénario.** Les trois derniers contrôles restent à qualifier sur le prochain candidat.

- Commit : `8e2397522bcd9f96aafe65e4844813888b71323c`, PR #307.
- [Exécution 48414312957, job UI 148698085013](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48414312957/job/148698085013).
- Artefact `phg-native-ui-v277`, ID `16340211998`, ZIP de 689322 octets ; SHA-256 vérifié : `1d5b8fd12c04a489745da0374b46c81e6d5ae7b39639eb99b3cf2010987ce66a`.
- 213 ressources servies, aucune ressource manquante observée, aucune erreur navigateur collectée.

## Résultats acquis

Le rapport original `report.json` conserve les 13 contrôles et les empreintes exactes des sources testées. La préécoute a réellement démarré un reçu audio natif pendant la pause, puis s’est arrêtée au second appui et à la reprise. La navigation manette, les commandes tactiles de 44 pixels, la persistance avec écriture refusée/relecture perdue, la reprise après mort, les obstacles, la récupération d’une charge, la neutralisation sans remboursement, le rechargement et la nouvelle chasse sont passés.

## Cause et correction préparée

Le scénario du corps invoquait `damageEnemy` pendant que la chasse était encore en pause. Le contexte de rite était donc suspendu et `registerRitePreyV77` refusait correctement de conserver la preuve. La correction déplace le toucher du bouton **Reprendre** avant le contact létal natif. La fixture rejette désormais explicitement une admission en pause ou hors phase de combat. Aucune horloge n’est avancée artificiellement et aucun corps n’est inséré directement dans le registre.

La syntaxe du script et la transformation JSX de la fixture passent. Les sept tests existants de `tests/hunt-rites-v77.test.mjs` passent. La correction n’a pas été réexécutée dans un navigateur local : la prochaine CI doit terminer les contrôles du leurre fixé au corps, du capteur et des ressources de l’ensemble du parcours. Les empreintes de ces deux fichiers corrigés figurent dans `review.json`, séparées de celles du rapport CI original.

## Capture conservée

`management-mobile.png` montre le panneau natif à 390 pixels : la voix figée du dispositif, les actions de récupération/neutralisation et les boutons de pause sont lisibles. Les trois captures CI ont été examinées ; une seule est recopiée ici. Cette observation ne certifie pas la fidélité aux modèles de PHG ou aux films.
