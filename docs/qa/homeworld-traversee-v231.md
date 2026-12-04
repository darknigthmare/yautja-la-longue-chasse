# Vérification — Traversée libre V231

Date : **4 décembre 2026**. Base d’intégration : `15c78e760604a2af57b90310f29e41d69f6d9ea1`.

## Résultats

| Vérification | Résultat observé | Portée |
| --- | --- | --- |
| Suites moteur et intégration ciblée | **26 réussites, 0 échec, 0 ignoré** en 19,485 s | 14 tests historiques, 8 nouveaux tests de terrain/version et 4 régressions Garage/relevés |
| TypeScript complet | **Code de sortie 0**, aucun diagnostic | `tsc --noEmit` avec une limite mémoire V8 de 8 Go |
| Bundle navigateur du composant réel | Réussi, environ 2,2 Mo de JavaScript et 11,5 Ko de CSS non minifiés | React, composant de production, moteur et assets réels ; harnais de sélection des départs uniquement |
| Inventaire d’images | **22 sprites + 10 matériaux**, tous présents | 32 PNG et 32 WebP ; dimensions, provenance et empreintes vérifiées |
| Transparence | **22/22 sprites** avec alpha réel et contenu visible | Les dix textures de sol sont des surfaces opaques |
| Taille des formats de rendu | **9 490 054 octets** pour les 32 WebP | Grand côté limité à 1 024 pixels ; chargement à la demande |
| Vérification des modifications | `git diff --check` sans erreur | Espaces et marqueurs de conflit |

Le journal complet des tests est dans [tests.log](homeworld-traversee-v231/tests.log). Le catalogue des fichiers réellement présents est dans [catalogue.json](../../art-source/homeworld-traversal-v231/catalogue.json).

## Commandes reproductibles

```bash
node --test --test-concurrency=1 \
  tests/homeworld-open-world-v225.test.mjs \
  tests/open-world-life-v227.test.mjs \
  tests/homeworld-wilds-v229.test.mjs \
  tests/homeworld-traversal-v231.test.mjs

node --max-old-space-size=8192 node_modules/typescript/bin/tsc --noEmit

node tools/build-homeworld-traversal-art-v231.mjs

git diff --check
```

## Ce que les tests établissent

Les dix régions conservent leurs identités, les soixante centres de secteurs sont dans leur région et les formes de terrain restent dans le rectangle jouable. Les cent itinéraires et approches sont échantillonnés dans les deux sens, avec un rayon physique de joueur. Les soixante rampes sont parcourues en montée et en descente, avec une altitude continue ; les soixante ponts principaux ont un passage libre. Des contrôles distincts portent sur les falaises, ravins, dégâts de lave et voies dégagées.

Le détail d’une cellule est identique après éviction puis reconstruction du cache. Les requêtes locales retournent une partie bornée du terrain. Le relevé historique sans version reproduit un état de référence capturé depuis la base V225 ; un relevé V231 sérialisé en JSON reproduit sa simulation.

Les quatre régressions d’intégration vérifient l’absence de règlement à une porte refusée, les valeurs de départ d’une monture fatiguée/blessée, la conservation de la dernière commande à trente minutes et l’arrêt avant un 20 001e segment. Les tests Garage exécutent les expressions réellement raccordées au composant ; ils ne sont pas décrits comme des interactions navigateur.

## Observations dans le navigateur

La scène isolée utilisait le **vrai `HomeworldOpenWorldV225`**, le moteur V231 et les fichiers publics du dépôt, assemblés pour ce contrôle. Son bandeau de vérification choisissait un départ en mémoire. Aucun registre de campagne ni compte utilisateur n’a été modifié.

- **Jungle des Piliers, à pied :** après rotation puis maintien de la commande d’avancée, 692,15 unités parcourues et altitude affichée à **88 unités**. La montée, le déplacement de caméra et le passage sur la terrasse ont été observés.
- **Pause :** le compteur est resté à **1 833 pas** avant et après une commande d’avancée maintenue pendant 1,2 seconde. Les commandes de déplacement étaient désactivées.
- **Carte :** les dix destinations sont présentes. Le choix de la Couronne Froide a activé le repère sans déplacer le chasseur : coordonnées `(32689.064620333545, 52148.62209329775)` et compteur `1833` inchangés pendant la carte.
- **Raccourcis :** `M` ouvre la carte ; `Échap` la ferme et rend le focus au Canvas.
- **Couronne Froide :** texture de givre, crevasses, rampe, pont et silhouette du Kha’Rha affichés.
- **Marches de Cendre :** texture de basalte, matière de lave continue, pont et silhouette du Sand Skimmer affichés.
- **Console consultée :** aucune erreur portant sur la scène de traversée observée. Le navigateur remontait des erreurs de métadonnées provenant de son extension, distinctes de l’application.

### Captures du composant exécuté

![Jungle : relief et arbres piliers](homeworld-traversee-v231/jungle-relief.jpg)

![Carte des dix régions](homeworld-traversee-v231/carte-des-regions.jpg)

![Couronne Froide et Kha’Rha](homeworld-traversee-v231/couronne-froide-kha-rha.jpg)

![Marches de Cendre et Sand Skimmer](homeworld-traversee-v231/marches-cendre-skimmer.jpg)

## Limites de cette validation

Le démarrage complet par la commande de développement du dépôt a été bloqué dans ce checkout partiel par des assets PREY non matérialisés, attendus par `dlc/prey-2022/tools/prepare-runtime.mjs` sous `dlc/prey-2022/v0.6.0/assets/icons`. Aucun script de préparation de production n’a été modifié pour contourner cette précondition. La vérification navigateur s’est donc faite sur le composant réel assemblé séparément. **Un build complet de production et un déploiement ne sont pas attestés par ce compte rendu.**

La géographie est vérifiée automatiquement à l’échelle des 60 secteurs, mais les captures ne représentent que trois régions. Aucun chiffre de fréquence d’images, essai sur appareil mobile physique ou parcours manuel exhaustif n’est revendiqué. La revue des images n’est pas une approbation artistique humaine et ne certifie pas une fidélité canonique 1:1.

Les deux nouveaux transports sont des silhouettes fixes sans cavalier. Les sept faunes réutilisées emploient leurs poses natives disponibles. Les autres modèles et espèces sans représentation correspondante gardent un indicateur. Les changements d’ordre du chien avec les touches 1–4 restent une limitation historique du relevé compressé.

La durée de sortie reste bornée à trente minutes actives, avec avertissement et retour préventif. Cette borne est conservée car le règlement rejoue encore les commandes de façon synchrone ; l’étendre à plusieurs heures augmenterait sensiblement le temps de ce traitement.
