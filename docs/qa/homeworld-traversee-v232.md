# Vérification — Traversée libre V232

Date : **4 décembre 2026**. Suite de la V231 `a784044`, sur la branche
d’intégration de la PR252. Cette recette sépare les tests du moteur, la
compilation complète, les actions jouées et la revue artistique.

## Résultats techniques

| Contrôle | Résultat | Portée |
| --- | --- | --- |
| Six suites ciblées | **37 réussites, 0 échec, 0 ignoré** | Terrain, accès, exploration, combat prioritaire, récompenses, ancien rejeu, chien et projection des rampes |
| ESLint | **Code 0, aucun diagnostic** | Les dix sources TypeScript/TSX de cette passe |
| Build de production Next | **Code 0**, compilation et TypeScript complets réussis | Commande de production existante, avec heap V8 de 8 Go dans cet environnement |
| Contrôle du CSS PIT compilé | Réussi | Gate existant exécuté par le script de production |
| Fichiers d’images | **30 empreintes vérifiées** | Dix originaux PNG, dix copies PNG identiques et dix WebP |
| Transparence des sources | **10/10**, zéro pixel opaque sur les bords | Alpha réel, contenu visible, limites inscrites dans le catalogue |
| Taille runtime ajoutée | **2 939 876 octets** | Dix WebP, grand côté limité à 1 024 pixels |
| Chargement dans le navigateur | **10 régions sur 10 : 1 station chargée, 0 manquante** | Premier secteur de chaque région ; les compteurs distinguent chargement et absence |
| Diff | `git diff --check` sans erreur | Modifications de cette passe |

Les journaux sont conservés dans [tests.log](homeworld-traversee-v232/tests.log)
et [build-production.log](homeworld-traversee-v232/build-production.log).
Le journal lisible normalise uniquement les retours de progression du terminal
et les espaces de fin de ligne ; sa sortie exacte est conservée dans
[build-production.raw.log.gz](homeworld-traversee-v232/build-production.raw.log.gz).
Le [reçu de vérification](homeworld-traversee-v232/verification-receipt.json)
contient les empreintes des sources applicatives testées. La compilation a eu
lieu dans le worktree avant son commit ; son badge conserve donc le HEAD parent.

Les gates réservés au chemin de construction Vercel natif se déclarent
explicitement non applicables dans ce checkout local. Ce résultat n’est pas une
preuve de déploiement public ni une recertification des anciennes recettes de
la PR252 sur le nouveau HEAD.

## Actions réellement jouées

Le navigateur utilisait **l’application Next complète compilée**, à la route
`/dev?lieu=dev-homeworld-open`, avec les composants, moteur et assets du dépôt.
Le serveur était piloté par `sites-preview`, avec l’entrée de production Next
existante. La commande vinext de développement rencontre dans cet environnement
une erreur `uv_interface_addresses` du runtime Cloudflare ; aucun script de jeu
n’a été changé pour la contourner.

Le registre de `/dev` reste temporaire et indépendant de la campagne.
Les observations brutes du DOM sont dans
[browser-checks.json](homeworld-traversee-v232/browser-checks.json).

- **Appui bref :** E maintenu 30 ms à la halte des Piliers des hautes branches
  produit une découverte, puis le carnet affiche **1/60**, **1/6** dans la région
  et le texte du lieu consigné. L’action a été vérifiée aussi en vue étendue.
- **Bouton d’interaction :** un clic à la halte des Terrasses de la première
  chasse produit également une découverte. Le maintien de l’action et les
  récompenses uniques sont couverts séparément par les tests moteur.
- **Carte :** le choix du site inconnu le plus proche pose le repère sur la
  Vigie de la Forêt des racines creuses. Coordonnées et compteur restent identiques
  avant/après sélection : `(32874.66985199131, 51406.26848492138)`, **501 pas**.
- **Pause :** une commande d’avancée maintenue pendant 1,2 seconde laisse le
  compteur à **791 pas**, la distance à zéro et les mêmes coordonnées.
- **Focus :** Maj+Tab depuis Reprendre atteint Rentrer à la capitale, puis Tab
  revient à Reprendre. En vue étendue, Maj+Tab depuis le Canvas atteint Interagir
  et Tab revient au terrain. Échap ferme la carte et ouvre la pause de traversée.
- **Chien :** la touche 2 active Pister ; le bouton Rappeler ramène l’ordre à
  `recall`. Rabattre est refusé avec « Fais d’abord pister une harde » lorsqu’aucune
  harde n’a été marquée. L’interface conserve donc les conditions du moteur.
- **Déplacement :** après rotation puis commande d’avancée, distance observée
  **273,20 unités** ; position `(32889.23969555652, 51676.7590657732)`.
- **Vue étendue :** le refus du plein écran natif déclenche la vue couvrant la
  fenêtre, mesurée à `(0,0)`, **1363 × 936 CSS pixels**. Réduire la vue conserve
  la découverte et la sortie. Le cadre `/dev` libère son contenant transformé.
- **Retour :** Rentrer à la capitale ferme correctement la scène des Ruines et
  affiche un relevé natif de **3 segments**, **1 région** et **1 découverte**.
- **Console consultée :** les 30 entrées retournées provenaient de l’extension
  du navigateur (« Error sending browser metadata to extension »), aucune de
  l’application dans cet échantillon. Cela ne constitue pas un audit exhaustif
  de tout l’historique de console.

## Dix stations et atmosphères contrôlées

| Région | Station chargée / manquante | Atmosphère | Particules observées |
| --- | --- | --- | ---: |
| Couronne Froide | 1 / 0 | Neige | 48 |
| Chaîne des Orages | 1 / 0 | Pluie | 64 |
| Côte des Léviathans | 1 / 0 | Embruns | 30 |
| Réserve Interdite | 1 / 0 | Pollen | 22 |
| Marais Luminescents | 1 / 0 | Spores | 30 |
| Jungle des Piliers | 1 / 0 | Pluie sous la canopée | 38 |
| Désert de Verre | 1 / 0 | Sable | 44 |
| Grottes Thermiques | 1 / 0 | Vapeur | 8 |
| Marches de Cendre | 1 / 0 | Cendres | 40 |
| Ruines de la Première Cité | 1 / 0 | Poussière | 20 |

Ces valeurs attestent le budget d’effets observé, pas une fréquence d’images.
Les dix scènes ont été capturées ; l’inspection visuelle détaillée dans cette
recette couvre Jungle, Côte, Réserve, Cendre, Couronne et Ruines. Les dix sources
graphiques ont aussi été inspectées individuellement et sur leur planche.

![Halte et relief dans la Jungle](homeworld-traversee-v232/jungle-station.jpg)

![Carnet après une découverte jouée](homeworld-traversee-v232/carnet-jungle.jpg)

![Atlas et sites](homeworld-traversee-v232/atlas-sites.jpg)

## Raccords de rampes

Les trois rampes traversées par une route utilisent une projection à 25 points,
avec conservation des marges de l’image. Les 52 triangles sont composés une fois,
puis chaque frame dessine un seul raster. Cache : quatre images au plus, chacune
bornée à 1024², soit environ 16 Mio de pixels RGBA au maximum.

La comparaison porte sur **63 × 63 points intérieurs par rampe** :

| Région, secteur 1 | Écart maximal avant | Écart maximal après | Écart après à un viewport de 1600 px |
| --- | ---: | ---: | ---: |
| Côte des Léviathans | 86,625 u | 10,005 u | ≈ 6,67 px |
| Réserve Interdite | 44,893 u | 7,427 u | ≈ 4,95 px |
| Marches de Cendre | 38,414 u | 14,330 u | ≈ 9,55 px |

Il s’agit d’une approximation visuelle mesurée sur cet échantillon, pas d’une
conformité continue parfaite. Les 57 autres rampes, les PNG et les collisions
restent inchangés. Le test de réutilisation du raster utilise un Canvas simulé ;
les trois scènes correspondantes ont ensuite été affichées dans le navigateur.

## Commandes reproductibles

```bash
node --experimental-strip-types --test --test-reporter=spec --test-concurrency=1 \
  tests/homeworld-exploration-v232.test.mjs \
  tests/homeworld-ramp-projection-v232.test.mjs \
  tests/homeworld-traversal-v231.test.mjs \
  tests/homeworld-wilds-v229.test.mjs \
  tests/open-world-life-v227.test.mjs \
  tests/homeworld-open-world-v225.test.mjs

NODE_OPTIONS=--max-old-space-size=8192 node scripts/build-production-v94.mjs
node tools/build-homeworld-traversal-art-v232.mjs
git diff --check
```

## Limites de la livraison

Les soixante accès et interactions sont contrôlés automatiquement ; le parcours
manuel exhaustif de chacun des soixante secteurs n’est pas revendiqué. La boucle
de campagne et son règlement sont couverts par les tests ciblés, mais cette
recette navigateur joue dans le registre temporaire de `/dev`. Aucun appareil
mobile physique, benchmark FPS ni campagne complète n’est certifié.

Les nouvelles stations sont dix images indépendantes en pose fixe, une par
région, réutilisées sur les sites régionaux. Les originaux font environ 1,57 Mpx ;
ils ne sont pas déclarés 4K. Leur statut reste généré et vérifié techniquement,
en attente de revue artistique humaine, sans certification canonique 1:1.

La sortie conserve la limite de trente minutes actives et de vingt mille segments.
La fermeture de page ne sauvegarde pas une sortie en cours. Les modèles et espèces
encore sans sprite natif dédié conservent leurs indicateurs existants ; les deux
transports V231 restent des silhouettes fixes. La PR252 garde son gate indépendant
d’inventaire officiel avant fusion et publication de production.
