# SPEE · Référence de non-régression du jeu historique

**20 décembre 2026 · A01 partiel · J01 et J02 ouverts.** Le jeu de référence donne **97 tests réussis sur 97** dans neuf fichiers du dépôt. Neuf contrôles complémentaires passent aussi sur des modules natifs. Cette mesure servira à détecter une régression lors de la première intégration. Elle ne valide ni le moteur SPEE ni l’intégralité du jeu.

Révision contrôlée de [La Longue Chasse](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/7cf808603b674328b0146d313f4cbb0ee981ba26) sur `main`, commit `7cf808603b674328b0146d313f4cbb0ee981ba26`. L’ancienne référence `d9d23e0e` reste celle des annexes historiques. Aucun écart entre ces deux versions n’est déduit des résultats.

## Mesures locales

| Exécution | Réussis | Échecs | Ignorés / annulés / à faire | Sortie | Durée Node |
|---|---:|---:|---:|---:|---:|
| [Tests du dépôt](qa/historique.tap) | 97 | 0 | 0 / 0 / 0 | 0 | 122,498 ms |
| [Contrôles du dossier](qa/controles.tap) | 9 | 0 | 0 / 0 / 0 | 0 | 15,913 ms |

Linux x64, Node 24.24.0 conforme à la branche 24.x demandée par [package.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/package.json). Les durées proviennent du rapport TAP et excluent la récupération des fichiers. Elles ne mesurent ni la fréquence d’images ni le chargement du jeu.

| Fichiers de tests sous `tests/` | Cas | Ce qui a été vérifié |
|---|---:|---|
| `isles-archipelago-v1.test.mjs` | 4 | Plan, contours, liaisons, cohérence des fiches de la Bible et dimensions du PNG |
| `isles-living-world-v1.test.mjs` | 8 | Relief, espèces, flore, lignes de transport, règles météo et cohérence des tableaux |
| `isles-qa-flash-yield-v277.test.mjs` | 4 | Déclenchement unique du mécanisme de test après livraison d’une impulsion de masque |
| `campaign-resume-priority-v94.test.mjs` | 30 | Priorités entre point de reprise, trajet régional et réserve, sans écriture sur une sauvegarde réelle |
| `held-direction-v94.test.mjs` | 11 | Maintien des touches, répétition, perte de focus et retour au neutre |
| `native-image-preload-v94.test.mjs` | 17 | Préchargement avec images et réponses réseau simulées, erreurs, délais et annulation |
| `phase-clock-v94.test.mjs` | 15 | Pause, reprise et rejet des anciens rappels de minuterie |
| `page-activity-v94.test.mjs` | 2 | Visibilité, focus et désabonnement simulés |
| `audit-wiring-v94.test.mjs` | 6 | Inspection du code source du mausolée et des chargeurs |

Les neuf fichiers ont été exécutés intégralement, sans sélection par nom de test. Les six fichiers V94 représentent une partie de `test:audit:v94`. Le septième, `production-pipeline-v94.test.mjs`, requiert entre autres Next.js et des processus de compilation. Les suites qui dépendent d’esbuild, de TypeScript ou de React n’ont pas été lancées localement. Les deux tests de données The Isles lisent les fiches Markdown et les registres JSON. Ils ne contrôlent pas le classeur Excel.

## Ce que les neuf contrôles complémentaires établissent

Le [script indépendant](qa/controles.mjs) appelle les modules natifs sans modifier les sources. Il utilise les données du dépôt pour The Isles et des entrées synthétiques pour l’horloge, l’orbite et le vaisseau. Une règle de résolution ajoute uniquement l’extension `.ts` à l’import de `planetaryClockV1` par `planetaryOrbitV1` pour Node.

1. **Échelle.** Les 102 centres de zones ont des identifiants distincts, îlots compris. Le plan de 12 × 12,3 unités, multiplié une fois par 4 000 m par unité, donne une emprise de 48 000 × 49 200 m, soit 24 000 × 24 600 tuiles de 2 m. Le centre de l’autel de Verdant `9.1` vaut x = 32 052 m et z = 43 216 m. Ce sont des coordonnées locales. L’ancrage terrestre reste à valider.
2. **Contours.** Les polygones principaux des 14 entrées conservent leurs deux axes et leur échelle dans les 22 entités de terrain. Le trait de côte détaillé du générateur peut encore varier avec le bruit.
3. **Souterrains.** La graine `20261128` reproduit exactement **33 réseaux de 8 types**, 297 nœuds et 269 arêtes dans [islesSouterrainsV2.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/7cf808603b674328b0146d313f4cbb0ee981ba26/app/game/isles/islesSouterrainsV2.ts). Les anciennes mentions de « huit réseaux » doivent être lues comme huit types V2. Verdant possède `verdant-karst-1` avec 11 nœuds et 10 arêtes. Calder en a sept, Ember un et Shallows zéro dans ce générateur. Les lieux souterrains V1 relèvent d’un registre distinct.
4. **Accessibilité.** Tous les nœuds de chaque graphe sont reliés à sec. Les accès restent à hauteur d’eau nulle pour les météos du registre. La traversée physique des galeries reste à jouer.
5. **Météo.** Pour chacun des 12 climats, 24 prévisions consécutives concordent avec les observations calculées au début de chaque bloc de trois heures. Les six effets numériques restent finis.
6. **Temps actif.** La perte de visibilité et une longue interruption ne créditent aucun temps hors jeu dans le cas testé. Le propriétaire étranger et la durée négative sont rejetés.
7. **Orbites.** La projection absolue reste stable après un nouvel échantillonnage. Le satellite suit son parent et partage sa saison. Les parents absents, doublons et cycles sont rejetés. Les unités de carte restent distinctes des mètres terrestres.
8. **Retour au vaisseau.** Le transfert de mission filtre les portes et les champs étrangers, conserve les jauges et applique le verrouillage du scénario de sabotage.
9. **Camouflage.** Le maintien du bouton déclenche une seule activation. Le sprint accélère la décharge, puis la cellule se recharge. Le contrôle porte sur l’évacuation V14.

## Reproduction et intégrité

Les 33 entrées du [manifeste SHA-256](qa/sources.sha256) ont été extraites de la révision indiquée dans un répertoire de travail isolé. Pour chacune, `git hash-object` a été comparé à l’identifiant du blob fourni par GitHub. Les tests ont été lus avant exécution. Aucun paquet installé, aucun appel réseau par les tests, aucune écriture du jeu. Node fonctionne avec un environnement restreint et un accès limité à la lecture. Les journaux sont produits par redirection du shell.

Depuis la racine d’une copie propre de cette révision, sous Linux avec Node 24 et `sha256sum`, remplacer le chemin d’exemple par celui du script du dossier extrait.

```sh
sh /chemin/du/dossier/qa/rejouer.sh
```

[rejouer.sh](qa/rejouer.sh) contient les commandes exactes, contrôle les empreintes avant et après et affiche deux rapports TAP. La commande a été vérifiée sur l’extraction isolée. Le second passage a donné les mêmes résultats. Pour comparer une branche modifiée, établir d’abord cette référence en lecture seule et consigner tout écart du manifeste. Sur la branche, rejouer séparément les deux commandes Node du script pour que les modifications attendues du code ne bloquent pas la mesure.

## Vérification indépendante sur GitHub

Le [workflow GitHub Actions n° 231](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/50520998121) du 19 décembre 2026, déclenché par `push` sur ce SHA, indique trois tâches terminées avec succès. Les étapes sont celles déclarées par GitHub. Les captures n’ont pas été évaluées dans cette mesure locale.

| Tâche native | Étapes déclarées réussies | Identifiant d’archive |
|---|---|---:|
| [Badlands Prime](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/50520998121/job/155886357281) | Visuel PIT et nouvelle tentative, trois campagnes et neuf identités sur disque, expédition sur ordinateur et à 390 px | 17322564128 |
| [Amengi A01](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/50520998121/job/155886357305) | Parcours natif, compte rendu persistant et contrôle des fichiers suivis | 17322987938 |
| [Amengi P01](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/50520998121/job/155886357102) | Parcours natif, compte rendu persistant et contrôle des fichiers suivis | 17323012888 |

Les trois archives portent le même SHA et leur expiration annoncée est le 18 janvier 2027. Le statut combiné du commit signale aussi Vercel en succès. Le parcours Amengi A01 est indépendant du ticket de préparation SPEE A01. Une largeur de 390 pixels ne certifie pas un essai sur téléphone physique.

## Décision pour la suite

Conserver cette référence avec le dossier. Avant de solder A01, exécuter dans une copie jetable complète les suites déclarées `qa:release`, `qa:production`, `qa:desktop`, `qa:pit:v34`, `qa:menu-controls:v94`, `test:space:v14` et `test:space-map:v14`, puis documenter les résultats et les défauts préexistants. Prévoir un environnement séparé par suite si elle régénère des ressources.

Tous les critères QA87-01 à QA87-15 restent ouverts pour SPEE. De A02 à J02, les branches devront démontrer le démarrage historique par défaut, l’intégrité des sauvegardes avant et après, la stabilité des vingt alternances et la continuité du parcours jusqu’à Verdant. Les captures réelles, les mesures GPU, les commandes tactiles et la fidélité visuelle exigent une exécution dédiée.
