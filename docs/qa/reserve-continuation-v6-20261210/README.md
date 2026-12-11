# Réserve V6 — preuves de la continuation du 10 décembre 2026

## Résultat final

La continuation ajoute le chasseur modulaire de campagne aux rencontres Endgame, un liseré de captivité qui préserve les pixels opaques et six planches originales de marche/contention/stase. Le [document de gameplay](../../gameplay/RESERVE_CONTINUATION_V6_2026-12-10.md) explique le comportement et les limites artistiques.

Les preuves finales ci-dessous portent sur les fichiers de travail issus du parent V5 `08ac600fe0c50058381ec134e019a19f912e2fc9`. Le SHA du parent indiqué par les recettes n’est pas présenté comme celui des modifications V6 : leurs **empreintes de sources et d’images** identifient les octets réellement testés avant le commit.

| Contrôle | Résultat | Portée et preuve |
|---|---:|---|
| Tests Node intégrés | **84/84** | 8 fichiers de tests : chasseur, liseré, faunes, présentation/Canvas V5, art Endgame, renderer terrain et culture Endgame. [Journal](local/node-tests.log). |
| TypeScript strict ciblé | **12/12 cibles, 0 diagnostic** | Options réelles du dépôt, 1 627 fichiers résolus, aucune source/configuration changée pendant le contrôle. [Rapport](local/types.json). Les dépendances résolues ne sont pas toutes des cibles diagnostiquées. |
| ESLint local | **19 fichiers, 0 erreur/avertissement** | Empreintes avant/après identiques. [Résultat](local/eslint-result.json), [diagnostics](local/eslint.json). |
| Chasseur Endgame en navigateur | **139/139** | 940 sources, 291 ressources et 18 captures. [Rapport](hunter/report.json), [méthode](hunter/README.md). |
| Lisibilité des captifs | **146/146** | 49 sources, 4 images et 38 captures, sur ordinateur/mobile. [Rapport](captivity/report.json), [méthode](captivity/README.md). |
| Six faunes, rendu DOM et Canvas | **549/549** | 44 sources, 12 images, 6 captures et appuis réels mesurés. [Rapport](fauna/report.json), [journal](fauna/run.log). |

Les trois recettes totalisent **834 assertions et 62 captures**. Elles n’ont produit aucune exception navigateur ni ressource manquante imprévue. La recette faune provoque volontairement six réponses 404 sur les atlas optionnels pour vérifier le repli ; ces réponses sont enregistrées séparément.

Le grand `GameClient.tsx` n’est pas inclus dans le lint local final : le premier groupe qui le contenait a dépassé le heap de 3 072 Mio, sans diagnostic de source. Son ajout de deux lignes au callsite Endgame a été relu, et un contrôle strict ciblé comprenant ce fichier avait réussi au début du lot. Le lint complet et le typage global restent présents dans la CI ; ce dossier ne revendique pas leur réussite distante sur V6.

## Ce que les recettes jouent réellement

### Chasseur Endgame

La recette monte le véritable `EndgamePanelV213`, son réducteur et ses images. Elle fournit des prérequis déclarés de campagne et garde l’état dans React : il ne s’agit pas d’un parcours complet de `GameClient` depuis une sauvegarde personnelle.

Elle charge six corps natifs, le profil Assassin existant et le corps modulaire Rhino. Deux paquetages, les masques natif/modulaire portés ou retirés, les gantelets, les utilitaires et l’usure sont contrôlés. Les actions au clic et au clavier conduisent la rencontre jusqu’au filet vivant. La libération native ferme la rencontre sans ajouter de captif, admission ou déshonneur. Le blocage, la saisie et le mouvement réduit sont aussi vérifiés.

Le cadre reste exactement `600×180`, avec ancre `170:150`. Le rendu utilise une posture native d’attente ; aucun clip de lancer de filet ni nouveau corps Assassin 1:1 n’est revendiqué.

![Chasseur de campagne face au Fouisseur des dunes](hunter/desktop-classic-equipped.png)

### Captifs sur végétation sombre

La recette compare le même acteur au même emplacement avant/après, dans les deux moteurs de rendu. Le filtre du liseré est séparé du sprite dans le DOM : les **1 770 pixels opaques** du traqueur natif testés restent identiques. La source Xeno du cas choisi ne comporte pas de pixel d’alpha 255 ; son intégrité est mesurée par empreinte et les autres contrôles de rendu.

Les témoins actif, mort, outline, caché et alpha nul restent identiques. Le demi-plan occulté ne reçoit aucun pixel. L’effet est fixe, sans pulsation en pause ou mouvement réduit. Ces états sont préparés pour la comparaison ; cette recette ne prétend pas effectuer une capture de campagne.

![Avant/après du captif sur le même fond natif](captivity/desktop-amber-comparison.png)

### Six faunes originales

Les quatre images de marche, les deux poses vivantes, les sens gauche/droite, la cadence et les fenêtres sources sont vérifiés dans les renderers de production. Les ticks `0/5/10/15` sélectionnent les quatre dessins ; `20` revient au premier. Le chargement retardé ou indisponible conserve l’image d’origine.

La reprise finale inclut la correction du pivot de repos V5. Le dernier pixel solide source → quatre images de marche présente **0 px d’écart** pour Fouisseur, Rôdeur, Hydre et Sentinelle ; **1 px de rasterisation** pour Salamandre et Porteur de spores. Les six assertions sont conservées sous `solid-ground-contact` dans le rapport.

![Six identités, rendues en DOM et en Canvas](fauna/desktop-walk-frame0-right.png)

## Revue artistique distincte

Les six PNG et leurs 36 fenêtres conservent leurs empreintes et leurs corps visibles. Une seconde revue par agent a comparé chaque planche à sa source V5. Aucun défaut bloquant certain d’identité ni tête/membre solide coupé par le crop n’a été observé.

Le statut reste **human-review-pending**. Les images sont des créations originales du projet, et non des reproductions de film certifiées 1:1. Les plaques et petites articulations varient entre phases ; les pattes et barbillons du Porteur de spores se superposent ; certains bords sont serrés. Le Rôdeur et l’Hydre ont une silhouette de marche environ 23–31 % plus haute que leur repos à largeur externe 180. La boîte et l’appui stables ne prouvent pas une anatomie ou une hauteur visuelle inchangée.

Les [prompts, références, mesures et réserves](../../art/reserve-original-fauna-v6-provenance.json) sont conservés sans retirer ces limites. Quatre dessins ne constituent pas une animation longue et parfaitement fluide. Aucun cycle d’attaque, d’impact, de chute ou de mort supplémentaire n’est livré.

## Validation distante du parent V5, séparée de V6

Le relevé [parent V5](parent-v5-ci/summary.json), effectué le 10 décembre à 12:56:20 UTC, identifie le SHA exact `08ac600f`. Il constate le typage global réussi et le job de build V136 réussi, dont la commande effective est **vinext build**. Il ne prouve ni le build Next de production ni un déploiement Vercel V6.

Les échecs Dialogue/Pod se produisaient avant leurs recettes natives, sur la comparaison avec l’ancienne admission V113. Le producteur officiel avait créé puis reproduit son candidat V5 de **6 706 entrées**, SHA-256 `fd15301026bf425455349b4a027369afe3d76e668460bb18f5d5d178a22900d5`. Le [ZIP officiel inchangé](parent-v5-ci/official-artifact-08ac600f.zip), sa [vérification](parent-v5-ci/artifact-verification.json) et les journaux sont conservés ici.

Ce candidat est **généré mais non admis**. Il ne contient pas les onze PNG V5, hors du périmètre public sélectionné par le dispositif, et ne valide pas les nouveaux fichiers V6. Aucune admission, règle de contrôle ou empreinte officielle n’a été contournée. Les vérifications du nouveau commit doivent produire leurs propres résultats.

Les quatre journaux officiels sont conservés dans [official-job-logs.zip](parent-v5-ci/official-job-logs.zip), avec leurs [empreintes individuelles](parent-v5-ci/official-job-logs-manifest.json). Les espaces terminaux de leurs timestamps sont préservés à l’octet près dans cette archive ; les fichiers de preuve n’ont pas été « corrigés » pour satisfaire un contrôle de mise en forme.

## Reproduire les contrôles

Les recettes utilisent les dépendances verrouillées du dépôt. Dans cet environnement, elles ont été exécutées avec Node 22.24.0, TypeScript 5.9.3 et Chromium 158.0.8127.0. La CI installe la révision Chromium définie par son `playwright-core` verrouillé.

```bash
node --max-old-space-size=3072 scripts/check-reserve-continuation-v6-types.mjs
node scripts/qa-reserve-endgame-hunter-browser-v6.mjs
node scripts/qa-reserve-captive-readability-v6.mjs
node scripts/qa-reserve-original-fauna-browser-v6.mjs
```

`RESERVE_QA_CHROMIUM` permet d’indiquer un exécutable déjà installé. Les variables de sortie propres aux trois scripts permettent de conserver chaque passe séparément. Les premières passes ont résolu des défauts de harnais — routage des assets modulaires, arrondis CSS et alignement de la grille de comparaison — ainsi qu’un manque d’espace temporaire. Les seuils de comparaison et les contrôles de production n’ont pas été désactivés pour obtenir les reçus finaux.
