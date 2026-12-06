# Portage des armes et transitions de chevauchée — 6 décembre 2026

Cette continuation part du commit publié `546674e9f411f32e9a6396a40d7faac8a036b705`, dans la PR #260. Elle termine les raccords de portage et de montée/descente qui restaient ouverts après la livraison des six gabarits équipés et des deux montures animées.

## Ce qui fonctionne

### Armes rangées sur le véritable personnage

Les armes à main équipées restent visibles pendant la chevauchée. Les armes longues suivent le torse, au dos ; les armes compactes suivent le bassin, à la hanche. Le rendu emploie le modèle d’arsenal effectivement choisi, avec son état replié ou enroulé quand cet état existe. Les **65 modèles d’armes à main du catalogue** sont couverts, ainsi que les trois sprites natifs de repli.

Le chargement conserve ses deux emplacements. Une arme n’est dessinée qu’une fois dans les plans du cavalier ; retirer une arme du chargement retire aussi son calque. Les mains restent attachées aux prises de selle. Les armes d’épaule, de poignet et les gadgets gardent leurs raccords existants. Les sélections de modèles et de pièces survivent à la sauvegarde/relecture.

La caméra reste fixe sur toute l’allure et la transition. Son enveloppe a été élargie côté cavalier après la détection d’un dépassement de **37,6008 pixels source** avec une lance double de Broken Tusk, le gabarit Heavy Cannon et le cavalier au sol. Les armes conservent leur échelle d’arsenal ; le correctif ne réduit pas leur silhouette pour la faire tenir.

### Montée et descente dans V156

Une nouvelle chevauchée commence au sol. **Reprendre la chevauchée** joue la montée pendant **1 100 ms** avant d’activer les déplacements. Une sortie restaurée ayant déjà avancé reprend en selle.

**Mettre pied à terre au sas** et **Descendre et ramener en main** jouent ensuite la descente, puis soumettent une seule transaction de fin. Pendant le geste, les ticks, les déplacements et la fatigue restent figés. Les entrées de déplacement reçues pendant la montée sont vidées ; le joueur reprend les commandes une fois en selle.

La pause, la perte de focus et la suspension arrêtent le geste. **Rester en selle** permet d’annuler une descente avant sa transaction. Si l’écriture finale échoue, la sortie reste active et le cavalier revient en selle, en pause ; un réessai explicite reste possible. Les révisions concurrentes et accusés incohérents bloquent toute nouvelle écriture automatique.

Ce mécanisme reste local au rendu. Aucun format de sauvegarde, coût, calcul de fatigue/blessure, BOND ou déblocage de monture n’a changé. Les montures sans habillage animé gardent leur sortie immédiate.

### Mouvement réduit

Dans l’atelier, la descente instantanée libère maintenant immédiatement le bouton de remontée. Activer le mouvement réduit au milieu d’un geste termine également son temps et son point de départ : réactiver les animations ne restaure pas une pose intermédiaire.

Dans V156, la pause reste prioritaire : activer cette préférence pendant une descente en pause n’envoie aucune transaction. Le bouton **Reprendre** termine ensuite le geste immédiatement.

## Vérification du lot assemblé

| Contrôle | Résultat | Preuve |
| --- | --- | --- |
| Tests ciblés combinés | **61/61**, aucun échec | `tests.log` |
| Navigateur Chromium, composants réels | **59 contrôles**, zéro erreur JavaScript, zéro ressource manquante | `production/mounted-carry-transitions-20261206/browser/report.json` |
| TypeScript | **8 racines modifiées**, aucun diagnostic sémantique ; syntaxe du graphe de **1 176 sources** | `typescript.json` |
| ESLint | **11 fichiers** vérifiés | `eslint.log` |
| Revue indépendante des captures | Constats et empreintes des fichiers examinés | `production/mounted-carry-transitions-20261206/visual-review.json` |

La recette navigateur contrôle les six corps natifs et les cavaliers associés aux deux montures, dans les deux directions ; les allures, les contacts, quatre paires d’armes, le changement de modèle, la suppression d’une arme et la persistance après rechargement. Elle utilise également une vraie sortie V156 : montée, marche, course, pause, descente suspendue et annulée, écriture refusée, réessai, retour au sas en mouvement réduit.

Le test de cadrage parcourt les **52 anatomies**, les deux montures et les deux directions, avec les modèles disponibles, leurs deux positions de chargement et cinq poses représentatives : repos, course, choc, mi-descente et au sol. Il contrôle les coins des limites opaques des armes. Ce contrôle géométrique n’est pas une inspection artistique de toutes les combinaisons ni de toutes les frames.

Les chiffres des suites individuelles ne s’ajoutent pas aux 61 tests. Le navigateur crée **58 captures PNG de contrôle**, dont les douze images utilisées par **deux GIF** de marche du composant réel. Ces captures ne sont pas de nouveaux sprites raster livrés au jeu.

Les empreintes des sources sont enregistrées dans les rapports. Dans ce checkout partiel, les ressources historiques manquantes sur disque ont été servies depuis les blobs immuables du `HEAD` de départ, après priorité aux fichiers du travail courant. Le rapport navigateur liste ces ressources et leur SHA-256 ; aucune substitution provenant d’une autre branche n’est utilisée pendant les essais.

## Aperçus

- [Rhinocéros et cavalier avec les armes rangées](../../../production/mounted-carry-transitions-20261206/browser/series02-rhino-rider-mounted-walk.gif).
- [Monture biomécanique et cavalier équipé](../../../production/mounted-carry-transitions-20261206/browser/series02-biomech-rider-mounted-walk.gif).
- [Montée en cours, mise en pause dans V156](../../../production/mounted-carry-transitions-20261206/browser/live-v156-mounting-paused.png).
- [Descente en cours dans V156](../../../production/mounted-carry-transitions-20261206/browser/live-v156-dismounting.png).
- [Portage de l’arc et du fouet](../../../production/mounted-carry-transitions-20261206/browser/series02-rhino-rider-carry-bow-whip.png).
- [Deux armes longues](../../../production/mounted-carry-transitions-20261206/browser/series02-biomech-rider-carry-rifles.png).

## Reproduire

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/mounted-hunter-carry.test.mjs \
  tests/mounted-hunter-animations.test.mjs \
  tests/mount-ride-transition-v156.test.mjs \
  tests/mount-riding-v156.test.mjs \
  tests/mounts-v153.test.mjs \
  tests/produced-arsenal-render.test.mjs

NODE_OPTIONS=--max-old-space-size=4096 \
  node docs/qa/mounted-carry-transitions-20261206/typecheck.cjs

USER_VARIANTS_CHROMIUM_PATH=/chemin/vers/chromium \
  MOUNT_QA_RECORD_GIF=1 node scripts/qa-mounted-hunter-animations.mjs
```

`USER_VARIANTS_BROWSER_PROVIDER` peut désigner un module fournisseur de Chromium exposant `executablePath()` et `args`. `MOUNT_QA_REPORT_DIR` choisit un dossier de sortie distinct. Le dossier des preuves de la base `546674e` reste intact.

## Portée artistique et limites

Le statut reste **`generated-unvalidated`**. Cette continuation raccorde les sprites déjà produits ; elle ne modifie ni les six anatomies d’origine, ni leurs 96 armures ajustées, ni les 36 poses raster des montures. Les positions de rangement, les prises non documentées et les gestes du squelette restent des interprétations des références fixes.

La montée/descente et le portage ne constituent pas de nouvelles planches d’attaque, de saut, d’atterrissage ou de défaite. Les animations spécifiques de combat des montures et le corps modulaire Radiant demeurent ouverts dans le suivi de production. La modularité universelle des accessoires de référence directement sur les six corps natifs n’est pas ajoutée ici.

Les essais couvrent les composants de production et une séquence réelle V156, pas une campagne complète. Le contrôle TypeScript est ciblé, avec les options strictes du projet ; aucun build global ni déploiement de production n’est revendiqué. Les guides locaux et la documentation Next installée ont été consultés ; les deux références externes épinglées étaient indisponibles.
