# Chasse V273 — sang, corps suspendu et trophée articulé

## Résultat et périmètre

Suite du lot V270–V272 dans la branche `feat/hunt-rituals-mimicry-medicomp-20261208`,
à partir de `aec566248dc19e4d3fb538967e6045af929f89c8`.
Cette passe corrige trois défauts visibles dans les rendus précédents : les
particules rondes qui ressemblaient à des perles, les avant-bras immobiles du
sprite humain suspendu et la colonne qui conservait toute l'inclinaison du crâne.

Les modifications de production se limitent à
`app/game/systems/huntBloodV270.ts` et
`app/game/systems/huntRitualPresentationV270.ts`.
Les appels existants de `HuntCanvas.tsx` utilisent directement ces améliorations.
Les textures enregistrées, les règles d'admission, les durées, l'inventaire,
les reçus et les propriétaires des sauvegardes restent ceux du jeu.

## Sang : silhouettes lisibles en mouvement

Les projections suivent maintenant la vitesse réelle de chaque particule avec
un contour effilé. La longueur de la traîne reste bornée. Les dépôts sont des
formes aplaties et irrégulières attachées à leur point d'impact, avec un petit
cœur humide. Leur variation provient du paramètre `spread` déjà déterminé à
l'émission ; dessiner une nouvelle image ne crée aucun hasard ni particule.

Le sang humain reste rouge, celui du Yautja vert et émissif, le fluide xénomorphe
jaune-vert sans émission et le synthétique clair. Le halo et le cœur lumineux
Yautja suivent le nouveau contour au lieu de dessiner une seconde bille.
Le profil végétal V272 et l'exclusion des machines restent actifs.

Les trajectoires, collisions avec les plateformes, déplacements des taches
avec leur support et durées ne changent pas. Les plafonds restent de 240
particules et 56 taches. L'alpha du contexte et celui de la vision sont
respectés ; chaque dessin restaure son état Canvas, même lors d'une erreur.
Le gore réduit garde de petits points et le mouvement réduit supprime les
longues traînes. Aucun objectif de FPS n'est déduit de ces plafonds.

Voir [le détail du sang V273](hunt-blood-presentation-v273.md).

## Suspension : avant-bras séparés du tronc

Le sprite humain écorché existant est découpé par masque en un corps et deux
avant-bras. Les coudes mesurés dans la texture servent de pivots ; chaque segment
conserve sa longueur. Les rotations sont bornées à 0,14 radian, avec un mouvement
amorti lié au temps de suspension. Le dessin original des avant-bras est masqué
pour éviter un doublon.

Le tronc, la tête, l'œillet et le câble gardent leurs points d'attache. Les
masques des bras n'empiètent pas sur la région supprimée après le prélèvement
du crâne. La fin du hissage et le premier instant suspendu partagent une pose
de repos, sans changement brutal de phase. Les corps posés au sol et le mode
mouvements réduits conservent le dessin entier en une passe.

Il s'agit d'une articulation de présentation de l'asset existant. Ce lot
n'ajoute pas une simulation physique complète du corps, et ne modifie pas
les collisions ni les masses admises par les supports.

Voir [les pivots et masques de suspension V273](hunt-suspension-motion-v273.md).

## Trophée : crâne rigide, colonne orientée dans la scène

Le point du cou est transformé dans les coordonnées de la scène avant le
calcul de la chaîne. Le crâne conserve sa transformation rigide dans la main,
tandis que l'inclinaison des vertèbres diminue vers l'extrémité de la colonne.
Le sens gauche/droite s'applique une seule fois au mouvement ; le miroir de la
texture est distinct du calcul des positions.

Les huit segments gardent leurs longueurs et leurs jonctions exactes. La pause
répète la même image et les mouvements réduits retirent les oscillations liées
au temps tout en conservant la pose du poignet. Le rig spécifique du Cryostalker
et les identités des trophées restent inchangés.

Voir [le détail du trophée V273](hunt-trophy-followthrough-v273.md).

## Preuves de cette révision

Les rapports et médias sont dans
[`production/hunt-feedback-v273`](../production/hunt-feedback-v273/README.md).
Les preuves V270–V272 restent historiques et ne sont pas réécrites.

| Vérification exécutée | Résultat et limite |
| --- | --- |
| Tests Node ciblés | 310 réussis dans 30 fichiers ; aucun échec, abandon ou test ignoré. Comprend 14 nouveaux tests V273 et les régressions du médicomp, du mimicry, du terrain, des trophées et de la vision. |
| TypeScript strict | 3 fichiers TypeScript modifiés vérifiés avec leurs vraies dépendances ; 863 sources résolues, zéro diagnostic, zéro cible omise ou modifiée pendant le contrôle. Ce n'est pas le `tsc` complet du dépôt. |
| ESLint ciblé | 7 fichiers, zéro erreur et zéro avertissement. |
| Chromium natif | 25 contrôles ; 115 assets servis, 620 empreintes de sources, zéro ressource manquante et zéro erreur navigateur. |
| Capture animée | 300 images, 20 images/s, 15 secondes, 1000 × 620, sans piste sonore. Dépeçage → prélèvement → hissage → suspension ; un reçu par opération, maximum observé de 38 particules dans cette séquence. |
| Inspection visuelle | Projections et dépôts par espèce, avant-bras aux deux options de mouvement, quatre inclinaisons/orientations de trophée, extraction native et images échantillonnées de la vidéo. Aucune validation artistique humaine d'atlas n'est attribuée. |

Les mesures des matrices du vrai Canvas utilisent une tolérance de 0,001 pixel :
Chromium arrondit ses translations. L'écart maximal mesuré au cou est inférieur
à 0,000028 pixel, et celui des jonctions inférieur à 0,000054 pixel. Les tests
du solveur en JavaScript conservent leur tolérance de `1e-8`.

La vidéo est une capture des fonctions natives dans une scène contrôlée. Les
opérations sont admises et avancées par les règles du jeu ; la fixture expose
leurs fonctions uniquement dans le bundle de QA. Elle ne constitue pas un
parcours complet de campagne. La cadence d'encodage de 20 images/s n'est pas une
mesure de performance du jeu.

### Reproduction

La liste exacte des 30 fichiers de tests se trouve dans
[`checks/node-test-command.json`](../production/hunt-feedback-v273/checks/node-test-command.json).

```bash
YAUTJA_FEEDBACK_BASE_REF=aec566248dc19e4d3fb538967e6045af929f89c8 \
YAUTJA_FEEDBACK_CHECKS_OUTPUT=/tmp/hunt-v273-checks \
node --max-old-space-size=3072 scripts/check-hunt-feedback-v270.mjs

HUNT_FEEDBACK_QA_OUTPUT=production/hunt-feedback-v273/qa \
HUNT_FEEDBACK_QA_VIDEO=1 node scripts/qa-hunt-feedback-v270.mjs
```

La capture animée optionnelle utilise FFmpeg installé localement, avec
`libx264`. Le runner ordinaire reste utilisable sans `HUNT_FEEDBACK_QA_VIDEO`.
Les dépendances verrouillées du projet ne sont pas modifiées.

## Intégration et limites

La livraison poursuit la PR [#290](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/290).
Au contrôle précédant la publication, la PR était ouverte en brouillon sur
`main`, avec un conflit de fusion toujours signalé. Ce lot ne change pas sa
base et ne constitue pas une fusion ni un déploiement.

Le médicomp et le HUD de capture sonore restent ceux des passes précédentes,
avec les tests de régression correspondants. Aucun nouveau parcours audio DOM
n'est annoncé pour V273. Aucun build complet, parcours complet de campagne,
profilage de performances ou certification de fidélité plan par plan au film
n'a été exécuté dans cette passe. Les références externes indisponibles lors
des passes précédentes n'ont pas servi à inventer des timings supplémentaires.
