# Tribunal — recette du correctif culturel du 5 décembre 2026

## Résultat

Six scénarios ont réussi le **5 décembre 2026 à 11 h 01 (Europe/Paris)** dans
Chromium **153.0.8010.0**, sur les formats
**1 200 × 900** et **390 × 844**. Les dix captures, les empreintes des sources
compilées et les résultats détaillés sont référencés dans
[`verification.json`](verification.json).

La fixture monte le vrai `HonorTribunalPanelV147` avec ses styles de production,
les réducteurs du tribunal, `applyTribunalActionToSaveV147`, la sérialisation et
`writeSaveWithStatus` / `loadSave` sur le stockage local du navigateur.
Les états d'entrée sont préparés et identifiés ci-dessous. Aucun parcours
complet de campagne ou combat de Vey n'est déclaré joué par cette recette.

| État de départ préparé | Actions réellement exécutées dans le navigateur | Résultat contrôlé |
| --- | --- | --- |
| Dossier avec une trace de contrainte, aucune pièce à charge | Comparaître, entendre l'accusation, clore les preuves, clore les témoins, entendre le verdict, recharger | Acquittement sans perte d'honneur ni gel ; verdict conservé après rechargement. |
| Jugement avec réparation en attente, aucun reçu | Lire le panneau puis recharger | Présentation désactivée et attente du résultat d'une nouvelle chasse. |
| Jugement suivi d'un départ préparé avec `createPlanetArrival` et `bindTribunalReparationDepartureV147`, puis d'un rapport moderne accepté par `applyMissionResult` et réglé avec sa session par `settleTribunalReparationHuntV147` | Présenter le retour, lire le résultat puis recharger | Gel levé et réparation clôturée, sans honneur supplémentaire ; verdict historique conservé et aucune seconde présentation possible. |

Les trois scénarios sont exercés séparément dans chacun des deux formats.
Le rapport préparé de Vey conserve le type `scan` de l'analyse du boss ; les
autres engagements utilisent leurs événements `objective`. Le départ et le
combat de la fixture ne sont pas actionnés dans le navigateur : leur connexion
au vrai `GameClient` et leur règlement sont vérifiés séparément.
Le retour utilise le schéma publié **v2**, avec la date de la peine et sa chasse
liée. L'interface distingue le bonus facultatif de connaissance de la proie des
consignes obligatoires. L'absence d'un bonus facultatif, ou son événement de
bonus manqué à pénalité nulle, ne constitue pas à elle seule une faute.
Aucune exception JavaScript, erreur de ressource HTTP ou largeur débordante
du document ou du panneau n'a été observée.

## Revue des captures

Les captures mobiles d'attente, d'acquittement et de retour prêt ainsi que la
capture du retour prêt à 1 200 px ont été ouvertes et examinées. Les textes,
les étapes, le statut du bouton et la distinction entre la pièce enregistrée
et le jugement sont lisibles. Le panneau se prolonge verticalement à 390 px,
sans défilement horizontal. Cette revue concerne cette interface ; elle ne
certifie aucune animation ni fidélité artistique de l'ensemble du jeu.

## Reproduction

Depuis la racine du dépôt, avec les dépendances verrouillées et un exécutable
Chromium disponible :

```sh
CHROMIUM_EXECUTABLE=/chemin/vers/chromium node scripts/qa-culture-tribunal-20261205.mjs
```

L'exécution qualifiée a utilisé `/tmp/chromium`. Le premier essai avec le
wrapper `/usr/bin/chromium` s'était arrêté avant tout scénario, car son
exécutable `/usr/lib/chromium/chromium` était absent. Aucun résultat de ce
premier démarrage n'est compté comme réussite.

La compilation et le serveur de fixture sont temporaires. La recette ferme
le navigateur, le serveur et son dossier de compilation à la fin. La fixture
n'ajoute aucune route ni commande au jeu livré.

La vérification Node après intégration du schéma v2 couvre ces quatre fichiers :

| Fichier | Tests réussis | Portée pertinente |
| --- | ---: | --- |
| `tests/honor-tribunal-v147.test.mjs` | 24 | Règles, migration, propriétaire, dates, condamnations établies, acquittements et nouvelle peine. |
| `tests/tribunal-reparation-hunt-v147.test.mjs` | 16 | Départ et session réels, obligations et bonus facultatifs, échec, repli, reprise et archives v2. |
| `tests/tribunal-reparation-save.test.mjs` | 21 | Transactions, écritures anciennes, protection du retour et des sanctions, jugement rejoué à l'identique. |
| `tests/game-client-ship-flow.test.mjs` | 59 | Parcours existants du vaisseau, dont trois cas de départ, retour et panne d'écriture du tribunal via les vrais callbacks. |

Ces **120 tests** ont réussi par fichier. L'exécution groupée a été complétée
par une relance des 24 tests du tribunal après correction d'un horodatage de
fixture : celle-ci présentait artificiellement le retour avant sa réalisation.
Les trois cas de callbacks du tribunal ont été fusionnés avec leurs équivalents
distants ; ils ne sont pas comptés deux fois. Ces tests Node restent distincts
des six scénarios navigateur.

Tout nouveau verdict d'une écriture de campagne doit correspondre à l'action
de jugement du dossier déjà en délibération dans la sauvegarde durable, avec
les mêmes effets sur l'honneur, la déclaration et les sanctions.

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/honor-tribunal-v147.test.mjs \
  tests/tribunal-reparation-hunt-v147.test.mjs \
  tests/tribunal-reparation-save.test.mjs \
  tests/game-client-ship-flow.test.mjs
```
