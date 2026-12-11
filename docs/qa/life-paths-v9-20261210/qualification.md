# Qualification locale — parcours de vie V9

## Résultat et périmètre

La continuation reprend la V8 publiée dans la PR [#315](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/315). Elle ajoute la première enquête du prototype au panneau Warp, conserve les décès réels des compagnons historiques lors du passage des époques et réunit la branche avec les changements de `main` examinés au commit `47e43fe35612d761af98f25980b3b424db43290c`.

Les quatre nouvelles suites totalisent **42 tests réussis**. Les six régressions V6/V8 ajoutent **65 tests réussis**, soit **107 tests exécutés dans ces dix suites**, sans échec ni test ignoré dans leurs passes finales. La présentation de l'enquête passe **45 contrôles Chromium**, avec quatre captures finales. Ces nombres décrivent les recettes ci-dessous, pas une mesure de complétude du jeu ni une vie entière rejouée.

**BB-E2 demeure non jouable.** Le relevé n'accorde aucun module, affiliation, reçu terminal, décès ou héritage. Son rapport ouvre une piste ; retrouver le prototype et réaliser le duel terminal restent les étapes suivantes. Le [bilan V9](../../gameplay/life-paths-v9-20261210.md) et la [description de l'enquête](../../gameplay/prototype-investigation-v9.md) détaillent l'accès et les comportements livrés.

## Suites exécutées

| Suite | Résultat | Ce qu'elle vérifie |
| --- | ---: | --- |
| `chronology-deceased-v9` | 7/7 | Décès du runtime natif, voyages suivants, conservation des reçus et lecture de la chronologie. |
| `warp-prototype-lead-v9` | 13/13 | Ordres, proximité, observations, conclusions, révisions et archives protégées. |
| `warp-prototype-wiring-v9` | 3/3 | Raccordement au registre Warp, absence de récompense inventée et lecture des versions. |
| `warp-prototype-campaign-v9` | 19/19 | Services de stockage réels, reprise, refus et migration ; le dernier test est une projection Réserve partielle. |
| `chronology-arrivals-v8` | 11/11 | Arrivées réelles et migration de l'ancien calendrier. |
| `chronology-campaign-v8` | 10/10 | Avertissements, voyages, transactions et arrivées en campagne. |
| `life-path-memory-v8` | 8/8 | Mémoire partagée des apprentis et de leurs rites. |
| `succession-v6` | 12/12 | Conditions de clôture et préparation du descendant. |
| `succession-slots-v6` | 11/11 | Emplacements et sauvegardes de succession. |
| `succession-claims-v6` | 13/13 | Reçus et protection contre la double transmission. |

Les [sept cas de décès](historical-casualties-tests.log), les [tests de domaine](prototype-browser/domain-tests.log), le [raccordement](prototype-browser/wiring-tests.log), les [transactions finales](prototype-campaign-final.log) et les [six régressions](regressions/regression-results.json) conservent leurs sorties réellement exécutées. Les passes préparatoires restent distinctes et ne sont pas ajoutées au total.

La recette de décès admet le recrutement, la coque, le placement initial dans la lave et la frontière après chasse. Le moteur produit ensuite les décès de Jungle Hunter, City Hunter et Scar ; cinq trajets suivent les callbacks et écritures de production. Elle ne prétend pas rejouer le recrutement ou tout le volcan. Le [rapport dédié](historical-casualties-review.md) donne ces limites.

La recette d'enquête utilise les preuves d'accès des scénarios existants et le service d'import avant d'exécuter ses commandes. Elle parcourt 26 déplacements, trois observations et le rapport, avec rechargements et export/import. Les pannes de quota et de relecture sont déclenchées au début et au rapport. Les reprises confirment une seule écriture ; les anciennes révisions, sauts d'étape et modifications collatérales sont refusés. Voir le [rapport des transactions](prototype-campaign.md).

## Défauts trouvés pendant la relecture

Une commande locale en attente pouvait bloquer la scène après réception d'un autre relevé. La récupération **Reprendre le relevé confirmé** abandonne maintenant cet ordre périmé sans rejouer son mouvement. Chromium couvre les archives plus récentes, plus anciennes, absentes et d'un autre propriétaire.

Le contexte initial oubliait une mission Amengi active. Le service de sauvegarde acceptait alors une nouvelle enquête depuis un autre appelant, même si la navigation actuelle empêchait ce chemin. Le [reproducteur avant correction](prototype-campaign-amengi-before.log) est conservé. Le contexte partagé bloque désormais cette activité et le test vérifie le refus de la proposition comme celui de l'écriture directe, en préservant le départ Amengi.

Les chasses Réserve, captures non réglées, débarquements et abordages à reprendre sont aussi pris en compte. Le dernier test Réserve vérifie six échantillons partiels de projection, jamais importés ni écrits comme campagnes complètes. **Le parcours combiné Élite + M029 + lancement Réserve n'est pas qualifié ici.**

## Présentation et ressources

La recette joue la vraie scène V9 au clavier en **1280 × 980** et au toucher en **390 × 844**. Elle utilise son domaine, le `WarpWalker`, le CSS et les images de production, avec une fixture qui admet l'accès et persiste son propre journal. Elle ne parcourt pas toute la navigation `GameClient` et ne remplace pas les tests de transaction de campagne.

Les **45 contrôles** couvrent déplacement, proximité des trois postes, refus des conclusions non étayées, retour, pause, dossier, rechargement, reprise d'écriture et changement d'archive. Aucune exception navigateur, ressource manquante ou largeur débordante n'est observée. Le [rapport](prototype-browser/report.json) contient les empreintes des **203 sources** de cette recette.

Les **55 ressources natives**, soit **6 272 489 octets**, correspondent aux objets Git et aux SHA-256 enregistrés. Le décor de 1672 × 941 pixels et les 69 éléments image du rig sont décodés dans les deux vues. Les quatre captures ont été relues ; les repères ont été placés au-dessus du personnage pour rester visibles sur mobile. Les ressources graphiques originales restent inchangées. Ce contrôle ne constitue pas une nouvelle validation artistique humaine 1:1.

La relecture finale des preuves retrouve **288 empreintes attendues** : 203 sources navigateur, 14 entrées directes des transactions, six sources de décès, 55 images, quatre captures et six journaux de régression. Le [contrôle de cohérence](integration/proof-consistency-review.json) conserve le détail. Ces ensembles peuvent se recouvrir ; leur nombre n'est pas celui de fichiers de gameplay distincts.

## Typage, lint et workflow

Une première passe TypeScript globale a terminé avec le code 0 et un journal vide. La scène a ensuite reçu ses derniers correctifs de récupération. Le contrôle final à 6 144 Mio a été arrêté par `SIGKILL` après 105,133 secondes, sans diagnostic, avec des sources identiques avant/après ; il reste un essai interrompu, pas une réussite. Son [reçu](integration/global-tsc-final.json) et son [journal brut](integration/global-tsc-final.log) sont conservés.

L'unique alternative plafonnée à 4 096 Mio a elle aussi reçu `SIGKILL`, après 78,912 secondes. Son [reçu distinct](integration/global-tsc-final-4096.json) confirme les 8 220 empreintes projet et 26 313 empreintes des dépendances installées identiques avant/après, avec un journal vide. La cause exacte des arrêts n'est pas établie. **La qualification TypeScript globale des derniers fichiers n'est donc pas acquise localement** ; le contrôle complet reste requis en CI. Les mêmes options `--noEmit --incremental false` sont conservées et aucune réussite n'est déduite de l'absence de texte seule.

Les passes ESLint ciblées des décès, de la scène et des tests de transaction aboutissent sans diagnostic. Le premier lint des gros fichiers de campagne avait dépassé le tas de 1 536 Mio ; sa reprise à 4 096 Mio a terminé. Les essais interrompus sont conservés comme diagnostics. La [vérification finale](integration/root-eslint-current.json) des versions courantes de `GameClient.tsx`, `save.ts` et du contexte partagé termine également avec le code 0 en 54,258 secondes, sources inchangées. Son [journal](integration/root-eslint-current.log) comporte seulement une note Babel sur la taille de `GameClient.tsx`, sans erreur ESLint.

Le workflow conserve son contrôle TypeScript complet et les qualifications précédentes. Il ajoute les quatre suites V9, la recette navigateur et ses artefacts. La relecture des ressources a ajouté trois pièces de trophée manquantes au checkout sparse ; les 55 fichiers requis sont couverts. Les filtres incluent aussi les gardes temporelles et la déclaration d'inventaire. Le [contrôle du workflow](integration/workflow-check.json) distingue syntaxe, chemins et ressources d'une exécution effective de GitHub Actions.

## Inventaire officiel et intégration

La fusion préparatoire `6b7c9e086bc4a9c1dd83f3aea992f59bb3eddf63` conserve les parents V8 et `main`. Sa [note historique](integration-merge.md) documente la composition des trois snapshots alors que l'exécuteur était indisponible. Après rétablissement, le générateur officiel V113 a été exécuté sur les fichiers présents et les objets exacts de ce HEAD pour les chemins sparse absents.

L'inventaire V9 contient **6 781 entrées**, représentant **2 762 094 978 octets**, avec **12 ajouts**, **11 modifications** et **aucun retrait** par rapport au commit composé. Aucun fichier natif ou artistique n'est ajouté, supprimé ou modifié dans ce delta. Les nouvelles sources de recette sont déclarées, y compris le helper d'accès Warp repris par import. Le [relevé de différences](integration/inventory-review.json), les journaux d'[écriture](integration/inventory-write-final.log) et de [vérification](integration/inventory-check-final.log) et le [reçu des lectures Git](integration/runtime-git-read.json) donnent les empreintes exactes. SHA-256 de l'inventaire final : `471e6f8b47d4777f6673d42c906c47256abb419f2f00787fc358ed768efb99e7`.

Le garde qui exige le HEAD exact n'est pas contourné. Les anciennes admissions et qualifications conservent leurs commits d'origine ; elles ne deviennent pas des admissions de V9 par la seule fusion. Cette qualification locale ne vaut ni fusion sur `main`, ni build Next complet, ni déploiement public. Le statut distant doit être lu sur la tête effectivement publiée de la PR.
