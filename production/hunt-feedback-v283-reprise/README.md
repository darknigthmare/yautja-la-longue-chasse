# V283 reprise — preuves de continuité du corps et du trophée

Reprise du **11 décembre 2026**, depuis le commit publié
`f8e21b0206c604a9e4165e7f98dea7a1080e1186` de la PR #317.
Le [chantier et ses décisions](../../docs/CHANTIER_GORE_V283_REPRISE.md)
décrit le comportement livré et les limites artistiques.

Les mesures de ce dossier portent sur les fichiers identifiés par leurs
empreintes dans [verification.json](verification.json). Le champ `commit`
des rapports générés désigne le parent publié, car les contrôles ont été
exécutés avant le commit de cette reprise. Les empreintes identifient le
code effectivement exécuté. Les anciens résultats V282 et les deux commits
locaux V283 non récupérés ne sont pas comptés dans cette validation.

## Résultats finaux

| Contrôle | Résultat et portée |
| --- | --- |
| Tests de régression | **154/154**, 20 fichiers, aucun échec ni test ignoré. [Sortie TAP](checks/tests.tap). |
| TypeScript avec la configuration du projet | **8 fichiers modifiés vérifiés**, 1 121 sources chargées, aucun diagnostic, aucune cible omise ou modifiée pendant le contrôle. [Détails](typecheck/typescript-details.json). |
| ESLint | **16 fichiers de code**, sortie 0 : 14 fichiers de production/tests/outils source puis les 2 fichiers de QA Chromium. |
| Découpe des pixels source | **8/8 pièces**, 4 172 pixels intérieurs identiques au PNG d'origine et absents de l'ancien emplacement du corps. [Rapport](source-raster.json). |
| Silhouettes de secours | Les tests comparent les **40 316 pixels alpha ≥ 24** des 5 cellules avec les **704 rectangles disjoints**, leurs empreintes et leurs garde-fous. |
| Rendu natif de suspension | **15 poses**, 5 sources vérifiées : repos, oscillation, puis retraits. [Rapport](suspension-native/report.json). |
| Chromium natif | **9 PNG, 54 vues**, 21 contrôles complémentaires, 58 textures vérifiées, 875 sources inchangées, aucune erreur navigateur ou de chargement. [Rapport](browser/report.json). |

Le contrôle TypeScript est ciblé sur les fichiers modifiés, avec les imports
du projet. Ce dossier ne déclare pas de réussite d'un `tsc` global, d'un
build Next de production, du workflow distant ni d'une campagne complète.

## Ce que les scènes Chromium vérifient

Le pilote appelle les fonctions de production du jeu. Il expose uniquement
des points d'observation et la banque du renderer dans un bundle temporaire ;
il ne remplace ni l'admission, ni les horloges, ni la résolution du squelette,
ni l'attribution des objets. Les dimensions du joueur et des cinq proies
restent celles du catalogue réellement chargé. Le décor de fond est omis
des images pour lire le geste ; la géométrie et les supports de la jungle
restent chargés.

Les huit chaînes de prélèvement suivent l'incision, la séparation, la pièce
tenue et la victoire acceptée. Une observation isolée de la pièce confirme
que les cas normaux dessinent la texture de leur propre proie. Le reçu reste
unique après des pas supplémentaires et une nouvelle demande du prélèvement
terminé est refusée.

La tête synthétique est prise **après une vraie opération de préparation**.
Les quatre suspensions utilisent `carcass-socket:j-tree-center`, avec admission
du portage et du hissage : marine brut, marine écorché, synthétique brut et
Hell-Hound brut. L'ajout d'un masque visuel de Hell-Hound ne lui donne aucun
droit supplémentaire de prélèvement de tête.

Le contrôle de coupe mesure la distance entre la main réellement résolue et
la surface : maximum **10,5484 unités**, dans la portée native de la lame
de **12,9 unités**. Il n'exige pas une égalité artificielle entre cette main
et une cible IK nominale contrainte. Après séparation, l'écart main/cible
reste inférieur à **9,4 × 10⁻¹³**. Les semelles sont contrôlées pendant le
travail, la victoire et le hissage.

La pause est examinée pendant la tenue et la victoire : après six appels à
la vraie boucle `stepGame`, le registre et les pixels restent identiques.
Le mode mouvements réduits conserve la même source, l'admission et le reçu.

Les neuf dernières vues comparent la source normale, son absence et une
texture d'une autre espèce. Elles couvrent une tête tenue, le corps décapité
au sol et le synthétique décapité suspendu. L'état et la pose restent
identiques, la texture étrangère n'est pas dessinée et la banque est
restaurée entre les lignes. Les bornes de la tête tenue restent **12 × 13
pixels** dans les trois cas.

## Planches à relire

| Planche | Contenu |
| --- | --- |
| [01 — Marine](browser/01-marine-cut-held-victory.png) | Tête et avant-bras : coupe, tenue, victoire. |
| [02 — Synthétique](browser/02-synthetic-cut-held-victory.png) | Tête après préparation et main brute. |
| [03 — Drone](browser/03-drone-cut-held-victory.png) | Tête et segment caudal terminal. |
| [04 — Bad Blood](browser/04-badblood-cut-held-victory.png) | Tête et main anatomique, sans prendre les lames du poignet. |
| [05 — Marine suspendu](browser/05-marine-raw-flayed-suspension.png) | Corps brut et corps écorché ; sol, hissage, suspension. |
| [06 — Synthétique et Hell-Hound suspendus](browser/06-synthetic-hellhound-suspension.png) | Deux anatomies source attachées au véritable support. |
| [07 — Mouvements réduits](browser/07-reduced-motion-native.png) | Avant-bras, méthode soignée, chaîne complète. |
| [08 — Pause](browser/08-pause-native-loop-stability.png) | Tenue et victoire avant/après les appels à la boucle en pause. |
| [09 — Texture absente ou refusée](browser/09-missing-rejected-source-fallback.png) | Même silhouette et même pose au sol, en main et suspendues. |
| [Suspension native ×2](suspension-native/source-carcasses.png) | 15 poses isolées, destinées à examiner les découpes et oscillations. |

## Sauvegarde et vrai parcours

Les tests V283 passent par la sérialisation, le décodage et la porte de
restauration du jeu. Huit combinaisons de quatre actions et deux méthodes
sont reprises avant/après séparation et après le reçu. Les identités,
techniques, qualités et absences partielles sont comparées.

La recette de terrain conserve les plateformes, portes, collisions et
supports issus de `makeGameState`. Elle dirige le contrôleur jusqu'au tronc
central, reprend pendant le portage, le hissage et la suspension, puis
revient au sol avec un seul corps. Le donneur et le point de départ sont
contrôlés ; les dimensions du donneur de ce test de logique sont réduites
pour isoler la reprise. Les scènes Chromium séparées utilisent les vraies
dimensions du catalogue.

Aucun défaut de persistance n'a été reproduit sur ces cas. La modification
de terrain corrige la suppression des troncs physiques par la composition
du parcours pilote, sans réintroduire ses anciennes plateformes ou lianes.

## Reproduction

Les commandes exactes et les listes de fichiers sont dans
[verification.json](verification.json). Elles utilisent les dépendances
déjà présentes : Node 24, esbuild, ESLint et TypeScript issus du projet.
Le pilote raster utilise une installation existante de `@napi-rs/canvas` ;
le pilote de suspension utilise `skia-canvas`. Aucun de ces outils natifs
optionnels n'a été ajouté aux dépendances du jeu.

```bash
node scripts/qa-hunt-source-raster-v283.mjs /tmp/gore-raster-new.json
HUNT_SUSPENDED_V283_OUTPUT=/tmp/gore-suspension-new node --experimental-strip-types scripts/qa-hunt-suspended-source-v283.mjs
HUNT_SOURCE_QA_OUTPUT=/tmp/gore-browser-new CHROMIUM_PATH=/tmp/chromium node scripts/qa-hunt-source-continuity-v283.mjs
```

Choisir un nouveau répertoire pour Chromium : le pilote refuse d'écraser
un rapport existant. Les PNG servis sont comparés aux blobs de `HEAD` et les
sources du bundle sont vérifiées avant/après exécution. esbuild s'arrête
avant l'ouverture de Chromium ; les captures utilisent le Canvas natif avec
`--disable-accelerated-2d-canvas`.

## Limites conservées

Les cinq corps sont des images aplaties du dépôt. Les masques ne dessinent
pas le torse caché derrière un membre ni une vue absente. La pose repliée du
synthétique reste celle de sa cellule source, tournée autour de ses points
d'attache. Les autres espèces et les petites absences non mesurées demandent
encore des images et masques individuels.

Cette livraison ne contient pas de nouvelle planche de personnage générée,
de validation artistique 1:1, d'écoute Web Audio ni de campagne parcourue
dans son ensemble. Les tests de logique, les preuves pixel et les scènes
contrôlées se complètent ; leurs nombres ne s'additionnent pas en un total
de parties jouées.

La passe de diagnostic a permis de corriger deux hypothèses du pilote QA :
le contact avant séparation dépend de la portée de la lame, et la
composition faciale peut remplacer le dessin d'une partie de tête sans
retirer cet asset de la banque. Les preuves finales de ce dossier utilisent
les contrats natifs corrigés.
