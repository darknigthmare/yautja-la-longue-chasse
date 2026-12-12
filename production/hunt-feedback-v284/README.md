# V284 — registre de livraison et de vérification

**11 décembre 2026 — continuation de « Améliorer les animations gore 7-Old ».**

Base vérifiée : `7f7c6b76bdf4554be04779d9360c9ca4f11fd86d`.
Branche : `feat/hunt-anatomy-victory-v282-20261210`.
Publication dans la [PR #317](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/317).
Le [chapitre V284 de la bible](../../docs/CHANTIER_GORE_V284.md) décrit le
comportement, les correspondances anatomiques et les besoins encore ouverts.

## Livré dans cette passe

Huit PNG originaux du générateur, quatre contacts source mesurés, raccordement
aux prises en main et victoires natives, raccordement à l'atelier, secours de
chargement et correction de l'avant-bras humain préparé. Les nouvelles images
ne changent ni les autorisations de prélèvement ni les reçus de la simulation.

| PNG réel | Correspondance exacte | États servis |
| --- | --- | --- |
| [raw-badblood-left-mandible.png](../../public/game/assets/v284/hunt-trophy-art/raw-badblood-left-mandible.png) | Bad Blood / mandibule | Brut |
| [raw-xeno-drone-inner-jaw.png](../../public/game/assets/v284/hunt-trophy-art/raw-xeno-drone-inner-jaw.png) | Drone / mâchoire interne | Brut |
| [raw-weyland-synth-optic.png](../../public/game/assets/v284/hunt-trophy-art/raw-weyland-synth-optic.png) | Synthétique Weyland / optique | Brut |
| [raw-weyland-synth-secondary-coupler.png](../../public/game/assets/v284/hunt-trophy-art/raw-weyland-synth-secondary-coupler.png) | Synthétique Weyland / coupleur secondaire | Brut |
| [cleaned-weyland-synth-head.png](../../public/game/assets/v284/hunt-trophy-art/cleaned-weyland-synth-head.png) | Synthétique Weyland / tête | Nettoyé, traité, séché, monté |
| [cleaned-hell-hound-lower-jaw.png](../../public/game/assets/v284/hunt-trophy-art/cleaned-hell-hound-lower-jaw.png) | Hell Hound / mâchoire inférieure | Nettoyé, traité, séché, monté |
| [cleaned-badblood-left-mandible.png](../../public/game/assets/v284/hunt-trophy-art/cleaned-badblood-left-mandible.png) | Bad Blood / mandibule | Nettoyé, traité, séché, monté |
| [cleaned-xeno-drone-inner-jaw.png](../../public/game/assets/v284/hunt-trophy-art/cleaned-xeno-drone-inner-jaw.png) | Drone / mâchoire interne | Nettoyé, traité, séché, monté |

**Décompte : 8 fichiers, 8 657 072 octets.** Chaque base nettoyée est partagée
par ses quatre états. Aucun des fichiers n'a été retouché par un script.
Les mesures portent sur les octets originaux et leurs canaux alpha. Les pivots
et les points d'axe retenus se trouvent tous sur des pixels d'alpha au moins 244.
Les huit objets ont de vraies marges transparentes ; aucun pixel d'alpha ≥24
ne touche un bord du canevas.

Les [prompts bruts](art/raw-prompts.json), [mesures brutes](art/raw-asset-measurements.json),
[prompts de préparation](art/cleaned-prompts.json) et [provenance des bases nettoyées](art/cleaned-provenance.json)
conservent le détail. Les mentions « en attente d'intégration » dans les
mesures initiales décrivent le moment de la génération. Le
[registre d'intégration](art/integration.json) et les contrôles ci-dessous
décrivent les fichiers effectivement raccordés et testés ensuite.

## Résultats réellement exécutés

| Contrôle | Résultat et périmètre | Preuve |
| --- | --- | --- |
| Tests Node | **154/154**, 22 fichiers ; aucune annulation ni omission | [Sortie TAP](checks/tests.tap) |
| TypeScript strict ciblé | **6 fichiers modifiés**, 1 125 sources chargées, 0 diagnostic, 0 fichier modifié pendant le contrôle | [Rapport TypeScript](typecheck/typescript-details.json) |
| ESLint | **12 fichiers**, sortie 0 avec `--max-warnings=0` | [Résultat et empreintes](checks/eslint-result.json) |
| PNG réels | Les 8 identités, SHA-256, dimensions, bornes alpha et marges concordent avec le registre | [Tests V284](../../tests/hunt-trophy-sprite-art-v284.test.mjs) |
| Points de travail | 4 contacts, sources épinglées, coordonnées au sol et suspendues, refus des alias et entrées invalides | [Tests de contacts](../../tests/hunt-corpse-source-work-points-v284.test.mjs) |
| Chromium | **30 échantillons Canvas + 36 états d'atelier**, 9 captures, 10 contrôles nommés réussis | [Rapport final](browser/attempt03/report.json) |

Ces 154 tests sont le résultat de la commande V284 ci-dessous, pas une reprise
du total V283. Le périmètre inclut les régressions de corps source, suspension,
portage, stock, reçus, sauvegarde, victoire, préparation et affichage anatomique.
Il n'est pas présenté comme la suite globale du dépôt.

Le contrôle TypeScript charge le graphe de dépendances pour vérifier strictement
les six fichiers modifiés. Les 1 125 sources chargées ne signifient pas que
chacune a reçu un diagnostic sémantique complet. Aucun succès de build Next
global n'est déduit de ce contrôle ciblé.

## Ce que les scènes Chromium démontrent

Les quatre prises brutes passent par l'admission réelle, puis `stepGame`, le rig
et le rendu natifs. Le temps avance réellement jusqu'à la coupe, la prise en
main et la victoire. Le test observe les appels `drawImage` pour vérifier que
la pièce utilise bien son PNG propre et son pivot de main. Un reçu unique est
conservé pour chaque prélèvement. Le rendu ne modifie ni monde ni inventaire.

Le choix d'une position initiale, d'un donneur et d'une graine est contrôlé.
Cette recette ne prétend pas simuler une campagne entière ni tester l'écoute
du rugissement. Les petites pièces gardent leur échelle de terrain : l'optique
occupe environ 6,88 unités et la mandibule 9,98 unités à la référence de 62.
Leur détail se lit donc surtout dans l'atelier, sans agrandissement artificiel
pendant la chasse.

La banque native charge quatre PNG bruts, aucune base préparée et aucun nouveau
PNG lorsque le gore réduit est actif. Les variantes sans image utilisent le
secours anatomique. La vraie boucle de pause conserve les pixels et le registre
de la simulation. Les écarts mesurés entre le pivot dessiné et la main restent
au maximum à 0,0000305176 pixel, sous la tolérance de 0,001 pixel employée pour
la quantification de `DOMMatrix` dans Chromium.

L'atelier monte le vrai composant `ConservationSpecimenV271` dans 36 états :

- 20 présentations couvrant les quatre bruts et les quatre stades de chacune
  des quatre bases préparées ;
- 6 parents ayant déjà perdu une sous-pièce, qui doivent revenir à la géométrie
  de leurs absences ;
- 8 présentations en gore réduit ;
- 1 chargement PNG en erreur HTTP 404 volontaire ;
- 1 changement d'identité après cette erreur, qui charge correctement une
  autre image dans le même composant.

Les stades d'atelier sont des entrées contrôlées de présentation. Cette capture
ne démontre pas qu'un joueur a réalisé les quatre travaux de conservation.
Le défaut de l'avant-bras humain est couvert séparément pour les 34 identités
humaines admises : le brut garde son crop et les quatre stades préparés le quittent.

Les huit PNG sont vérifiés contre leur registre indépendant avant et après
la recette. Les autres textures sont comparées aux blobs de la base Git.
**880 fichiers source et les 8 PNG sont inchangés pendant la recette ; 64
textures servies sont identifiées.** Le serveur HTTP désactive le cache.
L'erreur HTTP injectée est isolée ; aucune erreur imprévue n'a été observée.

### Captures finales

| Capture | Contenu |
| --- | --- |
| [01 — Bad Blood et Drone](browser/attempt03/01-raw-badblood-drone-native.png) | Coupe, tenue et victoire natives |
| [02 — Pièces synthétiques](browser/attempt03/02-raw-synthetic-native.png) | Optique et coupleur dans les mêmes phases |
| [03 — Absence d'art et gore réduit](browser/attempt03/03-missing-art-reduced-gore-native.png) | Retours aux présentations de secours |
| [04 — Pause](browser/attempt03/04-paused-native-loop.png) | Boucle native et pixels stables |
| [05 — Image indisponible](browser/attempt03/05-workshop-missing-image.png) | Tracé de secours conservé |
| [06 — Identité suivante](browser/attempt03/06-workshop-identity-after-failure.png) | Rechargement après l'échec précédent |
| [07 — Huit bases et états](browser/attempt03/07-workshop-eight-bases-all-stages.png) | Présentation des 20 états avec PNG |
| [08 — Sous-pièces absentes](browser/attempt03/08-workshop-missing-children.png) | Dessin intact désactivé |
| [09 — Gore réduit](browser/attempt03/09-workshop-reduced-gore.png) | Présentations sobres |

Les rapports `attempt01` et `attempt02` sont conservés comme diagnostics, pas
comme preuves de réussite. La première tentative a rejeté une position de
départ trop éloignée du contact Bad Blood. La deuxième a rencontré un écart
de quantification Canvas supérieur au seuil initial de 0,00001 pixel. Seuls
le placement contrôlé et la tolérance numérique de la recette ont été ajustés.
Les règles d'admission, l'horloge, le rig et le code de jeu n'ont pas été changés
pour contourner ces contrôles. `attempt03` est la recette finale réussie.

## Reproduire les contrôles

Environnement exécuté : Node 24.24.0, TypeScript 5.9.3, esbuild 0.28.1,
ESLint 9.39.4, Chromium 158.0.8127.0. Le fichier
[verification.json](verification.json) contient les commandes exactes et les
empreintes des entrées et sorties.

```bash
GOMAXPROCS=2 node --test --test-reporter=tap --test-concurrency=1 \
  tests/hunt-trophy-sprite-art-v284.test.mjs \
  tests/hunt-corpse-source-work-points-v284.test.mjs \
  tests/hunt-anatomy-ui-v282.test.mjs \
  tests/trophy-conservation-presentation-v271.test.mjs \
  tests/hunt-corpse-source-masks-v282.test.mjs \
  tests/hunt-corpse-source-fragments-v283.test.mjs \
  tests/hunt-corpse-source-fallback-v283.test.mjs \
  tests/hunt-suspended-source-v283.test.mjs \
  tests/hunt-rite-checkpoint-v283.test.mjs \
  tests/hunt-fieldwork-presentation-v281.test.mjs \
  tests/hunt-fieldwork-presentation-v282.test.mjs \
  tests/hunt-anatomy-native-v282.test.mjs \
  tests/hunt-shared-anatomy-stock-v282.test.mjs \
  tests/hunt-trophy-floor-v282.test.mjs \
  tests/hunt-ritual-visibility-v277.test.mjs \
  tests/hunt-suspension-presentation-v271.test.mjs \
  tests/hunt-suspension-motion-v273.test.mjs \
  tests/hunt-suspension-timing-v279.test.mjs \
  tests/hunt-carcass-carry-native-v278.test.mjs \
  tests/hunt-carcass-carry-presentation-v278.test.mjs \
  tests/hunt-trophy-cue-v279.test.mjs \
  tests/hunt-rite-methods-v281.test.mjs

YAUTJA_FEEDBACK_BASE_REF=7f7c6b76bdf4554be04779d9360c9ca4f11fd86d \
YAUTJA_FEEDBACK_CHECKS_OUTPUT=tmp/qa-v284-types \
node --max-old-space-size=3072 scripts/check-hunt-feedback-v270.mjs

GOMAXPROCS=2 HUNT_TROPHY_ART_QA_OUTPUT=tmp/qa-v284-browser-new \
node scripts/qa-hunt-trophy-art-v284.mjs
```

Choisir un nouveau répertoire de sortie navigateur : le pilote refuse de
remplacer un rapport existant. Les empreintes de l'ensemble des sources,
des PNG et des captures permettent de distinguer chaque exécution.

L'étape V284 de `gameplay-cloud-v94.yml` exécute les deux nouveaux tests et
inclut le dossier exact des PNG dans son checkout restreint. Les deux tests
d'interface concernés étaient déjà exécutés dans son étape V282. Le filtre
de PR couvre maintenant une modification limitée à ces PNG. Cette adaptation
du workflow ne constitue pas un résultat d'exécution de GitHub Actions.

## Limites de cette livraison

Les huit images sont des **adaptations des références du projet**, marquées
`generated-review-draft`. Elles n'ont pas de validation artistique humaine
ni de certification canonique 1:1. Les petites pièces occultées dans les
cellules de corps n'ont pas reçu de faux masques de suppression. Les images
de corps après retrait, les autres espèces, les bases préparées de l'optique
et du coupleur et les états de conservation distincts restent à compléter.

Le statut local PASS ci-dessus ne vaut ni validation de tous les workflows
distants, ni fusion dans `main`, ni déploiement manuel en production. La PR
conserve ses preuves historiques et ses limites séparées de cette passe.
