# Qualification enfance V4 · 10 décembre 2026

## Résultat et périmètre

**Les douze sorties des six foyers passent dans Chromium, avec les vrais atlas natifs et le véritable composant `NurseryPrologueScreen`.** Le retour au guide et le compte rendu sont joués séparément. Chaque sortie reprend la même sauvegarde après trois fermetures puis réouvertures complètes du navigateur : après la première tâche, après le retour physique, après le compte rendu. Les rapports indiquent zéro erreur JavaScript de page et zéro échec de ressource.

Base : `main` à `c8345f74a01ef491f1145fd20d71f72c0cf04766`. Branche : `feature/life-paths-v4-20261210`. Node 24, `playwright-core`, Chromium local avec rendu Canvas logiciel. Les ressources d’images sont les fichiers du dépôt, dont les empreintes sont contrôlées par la recette avant le lancement.

L’hôte de test utilise les véritables reducers V2/V3, le composant, ses commandes et un checkpoint de recette dans `localStorage`. Il ne monte pas `GameClient`. Les parcours navigateur utilisent l’origine O1 ; les six origines et leurs 72 couples sortie/origine sont vérifiés par les tests de règles distincts.

## Parcours navigateur

| Foyer | Sorties terminées | Fenêtre | Contrôles supplémentaires |
| --- | --- | --- | --- |
| Canopée | `canopy-trail`, `canopy-partner` | 1024 × 768 | Clavier, refus d’écriture, pause des règles/positions/horloge/geste, axe de manette via fixture de l’API du navigateur |
| Désert | `arid-trail`, `arid-water` | 1024 × 768 | Observation avec visibilité, prise, attache, halte et restitution |
| Basalte | `basalt-frame`, `basalt-relay` | 1024 × 768 | Préférence `prefers-reduced-motion`, portage, halte et réponse du relais |
| Crêtes | `crags-relay`, `crags-partner` | 1024 × 768 | Réception du signal et retour du partenaire |
| Cavernes | `cavern-trail`, `cavern-rubbing` | 1024 × 768 | Observation spatiale, protection et retour de la plaque |
| Marais | `marsh-float`, `marsh-partner` | 390 × 844 | Commandes tactiles, cibles d’au moins 44 px, absence de débordement horizontal |

Toutes les lignes vérifient le fond réel du foyer, les actions spatiales, la reprise des trois checkpoints et les cinq images de la banque du foyer. Les ressources de duel et d’accueil adulte sont différées jusqu’à la fin des deux sorties ; la banque complète et la carte narrative suivante apparaissent ensuite. Les indicateurs `false` pour les contrôles supplémentaires dans le JSON signifient que ce contrôle précis n’est pas exécuté pour ce foyer, pas qu’il échoue.

Le test de manette remplace `navigator.getGamepads()` par une manette standard de recette et vérifie qu’un axe produit exactement un appui. Il ne prouve pas une connexion matérielle ni le comportement de tous les modèles. Le scénario mobile emploie les événements tactiles Playwright dans un viewport mobile ; il ne constitue pas une campagne sur un téléphone physique.

## Rapports et captures

- `report-all-12.json` : traversée complète des douze sorties.
- `report-signal-4.json` : reprise ciblée des quatre sorties canopée/crêtes, avec captures des signaux.
- `report-label-2.json` : reprise des deux sorties de canopée après la correction du libellé de réception.
- `manifest-sha256.json` : empreintes des fichiers source de la livraison et des preuves conservées dans ce dossier.

La traversée complète précède deux corrections de libellés, « Charge confiée » et « Halte avec la charge », et la fusion de « reçu » avec le nom du partenaire. Les reprises ciblées vérifient ces changements de présentation. Aucun reducer, contrat de sauvegarde ou mécanisme de sortie n’a été modifié entre ces traversées.

| Capture brute | Ce qu’elle permet de revoir |
| --- | --- |
| [canopy-trail-observe.png](canopy-trail-observe.png) | Jeune abaissé auprès de la trace ; cellule native à genoux et appui visible |
| [canopy-partner-signal.png](canopy-partner-signal.png) | Geste du joueur et réception du partenaire ; nom et réception sans superposition de deux libellés |
| [crags-relay-signal.png](crags-relay-signal.png) | Bras levé et réponse visible du relais, distincte du relevé de sa plaquette |
| [basalt-frame-rest.png](basalt-frame-rest.png) | Corps Super abaissé et cadre posé pendant la halte, en mouvements réduits |
| [marsh-partner-return.png](marsh-partner-return.png) | Deux jeunes revenus auprès du guide ; commandes tactiles dans une fenêtre étroite |

Les captures sont copiées sans retouche depuis le navigateur. La capture de basalte appartient au premier passage et conserve l’ancien libellé « Charge portée » ; le code final affiche « Halte avec la charge » pendant ce geste. Les autres preuves ne valent pas une inspection exhaustive de chaque pixel de chaque état. Les cellules sources du bras levé, des mains ouvertes et de la pose à genoux ont été ouvertes et inspectées ; les nouvelles prises utilisent les ancres existantes validées par V214.

## Ressources mesurées

| Recette | Images du foyer | Images de la suite complète | Octets RGBA du foyer | Octets RGBA de la suite complète |
| --- | ---: | ---: | ---: | ---: |
| `classic-balanced` | 5 | 19 | 31 451 712 | 119 541 120 |
| `feral-balanced` | 5 | 19 | 31 451 712 | 119 541 120 |
| `super-balanced` | 5 | 19 | 31 451 712 | 119 541 120 |

Ces valeurs représentent une copie RGBA calculée à partir des dimensions des fichiers, hors fond courant. Elles établissent un budget de sources et le report effectif des requêtes ; elles ne sont pas une mesure de mémoire résidente, de fréquence d’images ou de copies GPU. Aucun lien causal avec le crash navigateur V3 n’est revendiqué. La qualification V4 a révélé puis corrigé une exception distincte : pendant `loading` → `prompt`, le renderer historique pouvait recevoir la banque partielle du foyer. Le garde de périmètre empêche maintenant cette transmission.

## Tests exécutés

| Commande ou ensemble | Résultat |
| --- | --- |
| `childhood-chapters-v3`, `birth-clans-v2`, `birth-origins-v1` | 20 tests réussis |
| `childhood-presentation-v4` | 6 tests réussis |
| `nursery-presentation-v47`, `nursery-victory-composition-v71`, `nursery-continuity-v72` | 30 tests réussis |
| `training-prologue-v214` | 4 tests réussis |
| ESLint ciblé sur les cinq fichiers source, le test et la recette V4 | Réussi |
| `git diff --check` sur les changements enfance | Réussi |

Total du périmètre : **60 tests réussis**. Le test V214 a d’abord été bloqué au chargement par un module absent du checkout partiel, puis a réussi après restauration de ce module et des huit atlas de corpulences extrêmes. L’échec environnemental initial n’est pas compté comme une exécution réussie. Le contrôle TypeScript global appartient à la qualification d’intégration de la branche.

## Reproduire

Depuis la racine du dépôt, après `npm ci` et avec les images réelles du dépôt disponibles :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/childhood-presentation-v4.test.mjs \
  tests/childhood-chapters-v3.test.mjs \
  tests/birth-clans-v2.test.mjs \
  tests/birth-origins-v1.test.mjs

node --experimental-strip-types --test --test-concurrency=1 \
  tests/nursery-presentation-v47.test.mjs \
  tests/nursery-victory-composition-v71.test.mjs \
  tests/nursery-continuity-v72.test.mjs \
  tests/training-prologue-v214.test.mjs

node scripts/qa-childhood-chapters-v4.mjs
```

La recette utilise Chromium Playwright par défaut. `CHILDHOOD_QA_BROWSER` peut fournir le chemin absolu d’un binaire ; cette exécution utilisait `/tmp/chromium`. Le répertoire par défaut est `work/life-paths-v4/childhood`. `CHILDHOOD_QA_OUTPUT` permet de conserver un passage séparé ; `CHILDHOOD_QA_CLANS=canopy,crags` limite les scénarios explicitement, sans présenter ce sous-ensemble comme douze sorties. `CHILDHOOD_QA_DIAGNOSTICS=1` conserve le bundle lisible pour un diagnostic d’exception.

Les tests exigent les ressources de `public/game/prologue/v47`, `public/game/prologue/v72`, les atlas des recettes V214 utilisées et les fonds `public/game/childhood/v2` et `v3`. V214 utilise aussi `art-source/v214/training/motion/png.mjs` et les atlas `young-lean` et `super-colossal`. Les images manquantes doivent être restaurées depuis le dépôt ; la recette ne les remplace pas par des silhouettes ou des images de substitution.

## Limites

La qualification valide la composante enfance dans son hôte réel, les reprises de recette, les commandes observées et les contrats de sauvegarde couverts par les tests. Elle ne certifie pas une nouvelle partie complète dans `GameClient`, l’ensemble des appareils, un rendu GPU de production, de nouveaux sprites individuels ni une validation artistique humaine 1:1. Les animations restent des séquences de cellules natives existantes ; une animation corporelle plus détaillée demeure un travail artistique séparé.
