# Trois portraits existants raccordés aux lecteurs

Le codex de **Predator 2 V0.3** affiche désormais le City Hunter masqué issu de la sélection NECA V44 courante. La galerie de **Killer of Killers V0.5** affiche les illustrations fixes d’Oni et du Warlord déjà présentes dans les film-plates V5.

Ce raccord ajoute **trois fiches de consultation**, réemploie trois PNG sans changer leurs octets et ne produit aucune nouvelle image. Ces fichiers existaient avant la reprise au commit `55814456bd4751b6a36c6f98aca3b09566f3b978` ; ils ne sont pas comptés comme de nouveaux originaux retrouvés dans les archives.

## Sélection et provenance

| Sujet | Source actuelle | Qualification affichée |
| --- | --- | --- |
| City Hunter | `public/game/sprites/v44/user-hunters/12136078fe2a5ba66cf19f90f31b58423d3c0eb5b309f1b12c400fa188d2d66d.png` | City Hunter masqué · adaptation NECA |
| Oni | `public/game/sprites/v5/film-plates/kok-oni.png` | Oni · adaptation KOK / PHG |
| Warlord | `public/game/sprites/v5/film-plates/kok-warlord.png` | Warlord · illustration du projet |

Le [manifeste de réemploi](portrait-reuse.json) conserve les dimensions, empreintes SHA256, blobs Git, chemins et références. City Hunter correspond à la sélection native toujours active du [rapprochement NECA](../neca-original61-reconciliation.json). Les sources Oni et Warlord correspondent au [manifeste des film-plates V5](../../../public/game/sprites/v5/film-plates/manifest.json).

Chaque fiche comporte l’image entière, un lien vers son PNG source, sa provenance figée au commit de départ et sa référence déclarée. La source PHG d’Oni est explicitée ; le raccord ne transforme pas cette adaptation en modèle du film certifié. Aucun champ `validated` ou `humanApproval` n’est créé ou modifié. La fidélité artistique 1:1 reste non certifiée.

## Comportement des lecteurs

L’ajout passe par `appendFilmStaticPortraits`, appelé exclusivement depuis le codex P2 et la galerie KOK dans `scripts/lib/archive-film-visuals-20261204.mjs`. Le panneau est reconstruit avec sa page et reste unique lors des réouvertures.

Les 46 dessins historiques consultables de P2 et les 56 fichiers récupérés de KOK restent présents. Les 68 études du codex AVP restent également accessibles. L’introduction P2 précise désormais que le terme « schématiques » désigne ses dessins historiques.

Les banques de combat, les strips à six ou quatre cases, les acteurs génériques, les états blessés/démasqués et les sauvegardes conservent leur fonctionnement. Les portraits KOK n’ajoutent aucun déblocage de récompense à la galerie. Grendel reste exclu de ce lot de portraits dans l’attente de sa comparaison morphologique.

## Vérification

- **20/20 tests ciblés** : pont des lecteurs, adaptateurs P2/KOK et codex AVP, identité des PNG, conservation des animations et des sources historiques.
- **22/22 contrôles navigateur** sur les vrais lecteurs préparés, sous la CSP desktop : démarrage, déplacement, cartes d’équipement, boss et décors KOK, cryostase, galeries, pause et séparation des sauvegardes par propriétaire.
- Pour les trois portraits : chargement visible, dimensions natives et SHA256 de la réponse HTTP vérifiés ; réouverture sans doublon et provenance consultable.
- **393 empreintes d’entrées** : 15 fichiers du dépôt et 378 fichiers de lecteurs préparés, distingués dans le rapport. Les lecteurs peuvent être préparés dans un répertoire temporaire, leurs chemins de rapport restant les routes publiques logiques.
- ESLint ciblé passé. Relecture indépendante sans blocage, avec 10 tests de l’adaptateur film exécutés séparément. Captures des deux nouveaux panneaux inspectées.

Preuves : [résultat consolidé](portrait-reuse-validation.json), [sortie des tests](portrait-reuse-tests.txt), [rapport navigateur](browser-static-portraits-20261204/report.json), [codex P2](browser-static-portraits-20261204/predator-2-1990-existing-static-portraits.png) et [galerie KOK](browser-static-portraits-20261204/killer-of-killers-existing-static-portraits.png).

Les salles KOK tardives sont atteintes par les fixtures QA existantes : ces contrôles ne constituent pas une partie complète des campagnes. Ce lot ne revendique ni nouveau build de production, ni déploiement, ni validation artistique humaine supplémentaire. Les anciennes preuves du chantier restent inchangées.
