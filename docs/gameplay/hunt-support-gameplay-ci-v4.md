# Soutiens V4 dans la CI de gameplay

Le workflow `.github/workflows/modular-weapons-gameplay.yml` exécute désormais les
cinq nouveaux fichiers de tests V4 et neuf régressions directes des éclaireurs,
molosses, gadgets et soutiens natifs. Cette étape utilise le même processus Node,
le rapporteur existant et `--test-concurrency=1`.

Les 14 fichiers ajoutés couvrent :

- le point choisi, les ordres et le budget de retour des éclaireurs ;
- le pistage, les poses, la chaîne et les ordres historiques des molosses ;
- les gadgets de terrain et leur raccordement à la scène ;
- l'intégration native et les sauvegardes des soutiens V1/V4.

Les tests d'arsenal et de sauvegarde déjà présents ne sont pas répétés : les deux
étapes déclarent au total 28 fichiers distincts. Les cinq nouveaux fichiers V4 sont
tous inclus explicitement. Les changements de leurs sources, tests, styles,
métadonnées et images concernées déclenchent le workflow sur les pull requests.
Le lancement manuel existant reste disponible.

Le checkout partiel inclut maintenant `public/assets/hunt-support-v1/`, les sprites
Falconer de `public/game/sprites/v58/pit/falconer/` et tous les JSON de `public/`.
Ces derniers comprennent les métadonnées importées dont le nom n'est pas
`manifest.json`. Aucun répertoire racine `lib/` ou `components/` n'existe dans la
base inspectée ; les imports locaux examinés sont déjà couverts par `app/` et les
JSON de `public/` ou `content/`.

Les révisions épinglées des actions, Node 24, `npm ci` sur le verrou existant, les
permissions en lecture seule, l'absence de persistance des identifiants Git, les
options mémoire et le délai de 15 minutes sont conservés. Aucun navigateur,
générateur d'images ou mécanisme d'installation supplémentaire n'a été ajouté.

## Vérification de configuration

Le reçu `hunt-support-gameplay-ci-v4-verification.json` enregistre :

- l'analyse YAML avec le parseur `js-yaml` déjà installé et la syntaxe des six
  commandes shell avec `bash -n` ;
- la présence dans le dépôt des 78 entrées examinées, dont les 25 images référencées
  par le manifeste des soutiens ;
- la couverture des entrées par les règles de checkout et de déclenchement,
  vérifiée avec le moteur de correspondance de Git, y compris les exclusions ;
- la conservation des actions, options et étapes préexistantes, sans doublon de test.

Cette vérification est locale. Elle ne constitue pas un résultat d'exécution de
GitHub Actions. Aucune suite de gameplay ni session navigateur supplémentaire n'a
été lancée pour ce changement de configuration.
