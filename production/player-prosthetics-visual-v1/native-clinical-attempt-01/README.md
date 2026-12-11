# Parcours clinique natif — tentative 01

**15 contrôles fonctionnels réussis, aucune exception navigateur.** La
reconstruction du bras droit apparaît dans le panneau médical réel, puis sur
le personnage jouable après rechargement. **113 ressources périphériques sont
absentes de ce checkout pendant le passage** : cette tentative ne constitue
donc pas une preuve d'environnement visuel complet.

## Exécution et périmètre

Le script original `scripts/qa-player-prosthetics-hunt-return-v1.mjs` a été
exécuté sans changement de helper, de rendu ou de système clinique, avec
Chromium disponible dans `/tmp/chromium`. Le début du passage est enregistré
à `2026-12-10T08:34:59.788Z`.

```bash
GIT_NO_LAZY_FETCH=1 CHROMIUM_EXECUTABLE=/tmp/chromium \
  YAUTJA_PROSTHETICS_HUNT_QA_OUTPUT=outputs/qa-player-prosthetics-visual-v1/native-clinical-attempt-01 \
  node scripts/qa-player-prosthetics-hunt-return-v1.mjs
```

L'initialisation déclarée fournit une campagne autorisant cette rencontre
tardive, le mode de risque sévère, huit points de vie, un medicomp, zéro marque
et le checkpoint précédant le contact du Guardian. Elle ne contient aucune
blessure anatomique. Après cette initialisation, les actions passent par le
GameClient, les entrées et les transactions de production : aucun état médical
ni résultat n'est injecté dans le navigateur.

Le [rapport brut](report.json) conserve `workingTreeAtStart`. Le commit
`c8345f74a01ef491f1145fd20d71f72c0cf04766` est sa base de travail, **pas une
révision qualifiée par cette tentative**. Le [source-binding](source-binding.json)
contient les empreintes des 2 598 entrées `app/` et `content/` effectivement
compilées ; son SHA-256 est
`81aea61b147edf231ffb524e59331242133d2f00fa4243b954dc45a4230eeaf0`.
Le bundle temporaire de 47 Mo reste dans `outputs/` et n'est pas joint à cette
preuve.

## Résultats observés

| Étape jouée | Résultat consigné |
| --- | --- |
| Admission du checkpoint intact | Session réattribuée par GameClient, aucune blessure préalable. |
| Coup réel du Guardian | Second Wind consommé, medicomp dépensé, perte du bras droit enregistrée. |
| Abandon et retour natif | Une tentative et une blessure soldées, sidecar effacé. |
| Marche et portes à bord | Le chasseur blessé atteint physiquement la baie médicale. |
| Pose médicale à zéro marque | La perte anatomique demeure, une prothèse fonctionnelle est installée ; honneur, rang, marques et position traditionaliste sont conservés. |
| Panneau médical réel | Les trois images du bras droit sont chargées, ont une surface visible et remplacent les parties biologiques correspondantes ; le bras opposé reste biologique. |
| Rechargement complet | La blessure et le reçu gratuit sont conservés ; les trois pièces restent visibles sur l'acteur jouable. |
| Propriétaire du rendu | Un seul `data-prosthesis-owner` dans la scène du vaisseau, correspondant à la sauvegarde du joueur. |
| Reprise du déplacement | Le personnage avance avec la commande clavier après rechargement. |

Les trois pièces observées sont `upper-arm-back`, `forearm-back` et
`hand-back` de `ref12-crowned-cyber-hunter`. Leur statut reste
`generated-unvalidated` ; les contrôles ne prononcent aucune validation
artistique ni fidélité 1:1.

## Captures et réserve visuelle

- [Blessure jouée puis pause](01-played-injury-paused.png).
- [Retour natif](02-native-return.png).
- [Reconstruction au poste physique](03-reconstructed-at-physical-station.png).
- [Reconstruction visible après rechargement](04-visible-reconstruction-after-reload.png).

Les deux dernières captures ont été inspectées. Le bras mécanique se voit
dans les deux hôtes. La capture après rechargement montre aussi des icônes
d'images cassées d'équipement, cohérentes avec la
[liste exacte des ressources absentes](missing-assets.txt). Les pièces de la
prothèse, elles, sont présentes et chargées. La liste a été transmise pour
hydratation des blobs originaux avant un nouveau passage séparé.

Le host utilise React de production, le GameClient original et le CSS
PostCSS original dans un bundle esbuild. Il ne qualifie ni le routage ou
l'hydratation Next, ni une campagne entière, ni une chasse complète au-delà
de la rencontre déclarée.
