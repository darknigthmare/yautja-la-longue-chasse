# Réserve V4 — preuves du déploiement chargé et du retour individuel

Source publiée : [`c1895947d6bd14afdb6126fe999bf6544f574d1d`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/c1895947d6bd14afdb6126fe999bf6544f574d1d). Arbre local et distant comparé exactement : `4f51333bcf76fe66bb507e2951f3b046846d4a7e`.

Ce commit intègre la branche principale `47e43fe3`, y compris l’exercice Réserve isolé de la PR #313. Le conflit du bilan a été résolu en conservant à la fois la présentation figée et le contrat `temporary` de cet exercice.

## Résultats locaux

| Vérification | Résultat et portée |
|---|---|
| Tests Node | **162 réussis, 0 échec, 0 ignoré**, 15 fichiers, Node **22.24.0**, concurrence 1. |
| Recette navigateur V4 | **38 contrôles réussis**, quatre scénarios, Chromium **158.0.8127.0**. |
| Ressources navigateur | **808 sources hachées**, **93 ressources natives servies et hachées**, aucune source modifiée pendant la recette. |
| Erreurs navigateur | Aucune erreur de page, aucune réponse de ressource manquante. |
| Captures | Sept vues, issues de l’exécution complète réussie. |
| ESLint | **13 fichiers**, code de sortie 0, journal vide. |
| Préparation statique | Les **15 tests** du compactage et des limites du nettoyage sont inclus dans les 162 tests Node. |

Les suites du lot V3 restent documentées séparément. Les 799 tests Node de son exécution distante et ses recettes navigateur ne sont pas ajoutés au décompte local V4. Le typage global et les contrôles distants du nouveau commit doivent être lus dans les exécutions liées à ce commit ; une réussite d’un ancien head ne les remplace pas.

## Parcours navigateur réellement effectués

1. **Groupe sur ordinateur, 1440 × 900.** Acquisition du vaisseau et capture/admission d’une prise par les aides de campagne réelles, puis deux achats du convoi fini. Les rangs antérieurs, deux acolytes recrutés et le chien possédé sont des prérequis déclarés. Le joueur engage le départ dans la console de production. La recette vérifie trois proies, deux acolytes, un chien et la caisse ; la priorité du sujet focal, les rectangles de noms, les zones du HUD, le masque local d’une voile étrangère, la pause, le rechargement et la passation au terrain.
2. **Même groupe en format mobile, 390 × 844, mouvements réduits.** Même console et mêmes règles. Les noms affichés gardent une taille lisible et ne recouvrent ni les autres noms ni l’interface. Les noms omis faute d’espace restent dans la liste accessible ; le readout conserve le sujet focal. La recette ne prétend pas séparer physiquement tous les corps.
3. **Retour avec un acolyte laissé à terre.** Le checkpoint résulte d’une blessure, d’une capture puis d’un trajet à la navette obtenus par les entrées de simulation et le writer réels. La pause et le panneau d’embarquement nomment Ka’rhek. Un maintien court puis un relâchement laisse la chasse ouverte. Le départ suivant produit le vrai rapport `missing`, la même disponibilité dans le roster et le bilan correspondant. Le bilan conserve le rig et le paquetage engagés. Un rechargement n’ajoute pas de rapport. Un refus de stockage lors de l’archivage conserve les octets durables ; la nouvelle tentative réutilise exactement le même ordre.
4. **Secours tactile et retour sur mobile.** Un pointeur tactile émulé maintient le bouton de secours de production. La stabilisation est enregistrée, le compagnon rejoint la navette par la simulation, puis le chasseur revient par des touches réellement transmises au navigateur. Les commandes restent dans le viewport avec le dossier de retour affiché. Le bilan indique « Secouru · rapatrié », le terrain est `extracted`, le roster est `recovering` et le rapport ne contient aucun allié manquant.

La fixture monte `ReserveHuntCommandV1` et `ReserveHuntFieldV2` avec les réducteurs et le writer de production. Le pilote lit une copie de l’état affiché et propose des touches ; il n’écrit pas de position ni d’issue dans le terrain. Le refus de stockage est une faute de recette explicitement injectée. Son retour `retryable` suit le contrat de `GameClient.orderReserveHunt`.

## Captures

| Vue | Fichier |
|---|---|
| Déploiement chargé sur ordinateur | [group-desktop-group-parachutes.jpg](browser/group-desktop-group-parachutes.jpg) |
| Déploiement chargé sur mobile | [group-mobile-group-parachutes.jpg](browser/group-mobile-group-parachutes.jpg) |
| Avertissement nominatif à la navette | [return-missing-desktop-shuttle-warning.jpg](browser/return-missing-desktop-shuttle-warning.jpg) |
| Bilan avec acolyte manquant | [return-missing-desktop-individual-debrief.jpg](browser/return-missing-desktop-individual-debrief.jpg) |
| Secours accompli avant le retour | [return-rescued-mobile-rescued-before-return.jpg](browser/return-rescued-mobile-rescued-before-return.jpg) |
| Navette et commandes après secours | [return-rescued-mobile-shuttle-after-rescue.jpg](browser/return-rescued-mobile-shuttle-after-rescue.jpg) |
| Bilan de rapatriement et convalescence | [return-rescued-mobile-rescued-debrief.jpg](browser/return-rescued-mobile-rescued-debrief.jpg) |

## Reproduction

Avec les dépendances verrouillées du dépôt :

```bash
node --experimental-strip-types --test --test-reporter=spec --test-concurrency=1 \
  tests/reserve-hunt-deployment-renderer-v1.test.mjs \
  tests/reserve-hunt-deployment-audio-v1.test.mjs \
  tests/reserve-hunt-rescue-campaign-v1.test.mjs \
  tests/reserve-hunt-renderer-v1.test.mjs \
  tests/reserve-hunt-presentation-v1.test.mjs \
  tests/reserve-hunt-deployment-v1.test.mjs \
  tests/reserve-hunt-return-readout-v1.test.mjs \
  tests/reserve-hunt-campaign-v1.test.mjs \
  tests/reserve-hunt-simulation-v2.test.mjs \
  tests/reserve-hunt-rescue-v1.test.mjs \
  tests/reserve-hunt-deployment-composition-v2.test.mjs \
  tests/reserve-hunt-campaign-v2.test.mjs \
  tests/reserve-hunt-renderer-v2.test.mjs \
  tests/vercel-static-compaction-v87.test.mjs \
  tests/dev-travel-recent-additions-20261210.test.mjs
```

```bash
RESERVE_RETURN_QA_OUTPUT=outputs/reserve-return-v4 \
  node scripts/qa-reserve-return-browser-v4.mjs
```

Le navigateur local a été explicitement choisi par `RESERVE_QA_CHROMIUM=/tmp/chromium` ; le lanceur local utilise Node 24.22.3. La CI conserve Node 22 et le Chromium correspondant à `playwright-core` verrouillé. Aucun paquet du projet n’a été remplacé pour cette adaptation locale. La recette complète réussie a été exécutée seule : un essai simultané avec la suite Node avait provoqué un crash de la cible Chromium. Cet essai interrompu n’est pas compté dans les 38 contrôles publiés.

## Limites de preuve

Ces parcours ne montent pas le GameClient complet et ne retraversent pas toute la campagne. Les prérequis de rang, de recrutement et de possession sont déclarés dans le worker ; les blessures, captures, déplacements et retours ultérieurs utilisent les commandes canoniques. Le pointeur tactile est émulé dans un navigateur de bureau. Aucune mesure de performance sur téléphone physique, certification artistique de toutes les espèces ou écoute humaine de nouveaux sons n’est revendiquée par ce lot.

Les tests de capacité statique contrôlent la politique de suppression et de remesure dans des fixtures privées. Seul le journal du déploiement Vercel correspondant établit la capacité réellement récupérée et la réussite de la copie finale.

## Fichiers de preuve

- [verification.json](verification.json) : identités, compteurs et empreintes des fichiers joints.
- [browser/report.json](browser/report.json) : source exacte, mesures, 38 contrôles, erreurs, ressources, empreintes et durée.
- [browser/played-traces.json](browser/played-traces.json) : prérequis, commandes réellement jouées et sauvegardes observées.
- [node22.log](node22.log), [browser.log](browser.log), [eslint.log](eslint.log) : journaux des exécutions.

Les preuves d’admission de l’inventaire courant sont conservées dans `docs/qa/current-integration-20261208/`. Leur source, leur artefact officiel et leurs revues ont leurs propres identités ; elles ne transforment pas les recettes historiques en exécutions de ce nouveau lot.

Le [point de reprise de l’admission V4](inventory-review/README.md) conserve les précontrôles indépendants, l’observation des jobs en attente et les scripts de revue. Il ne constitue pas une admission du nouveau candidat. Ces preuves sont publiées sur une branche documentaire distincte pour conserver le head du producteur officiel déjà en attente.
