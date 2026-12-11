# Wolf et arrivée planétaire — correction de récupération des ressources

Le [run 48688656435, job 149658046979](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48688656435/job/149658046979) réussit sur le commit public `71c55f15722b0b7cad3264535c14950b07da59b7`, arbre `45f00106207b23f384ea1de4e2d4bd805da64ca5`.

## Correction qualifiée

La liste des ressources récupérées par le banc passe de 390 à 391 chemins avec le seul ajout de `public/game/planetary-v1/planetary-new-worlds-a-v1.png`. Cette image existait déjà dans le dépôt. Ses octets, l’arbre applicatif, l’inventaire courant, la recette navigateur et le workflow restent identiques à ceux de l’admission `e50e7439`.

Le parcours demande effectivement cette image. Son ajout au checkout corrige l’absence observée au dernier contrôle de l’ancienne recette, sans changer les assertions ou le comportement du jeu.

## Résultats

| Contrôle | Résultat |
|---|---|
| Typage complet | Succès |
| Lint strict | Succès |
| Audit PNG, alpha exact et WebP individuels | Succès |
| Régressions état, sauvegardes, archives et campagne | 522 tests réussis, aucun échec ni test sauté |
| Recette navigateur | 32 contrôles réussis sur 32 |
| Vérification obligatoire des ressources | Activée : `assetGateRequired=true` |
| Ressources effectivement observées | 238, aucune manquante |
| Exceptions navigateur | 0 |
| Source et checkout | `71c55f15722b0b7cad3264535c14950b07da59b7` |
| Arbre de travail pendant la recette | Propre |
| Captures conservées dans l’artefact | 29 |

La recette s’exécute de 01:26:40 à 01:32:41 UTC le 11 décembre 2026. Elle utilise le **GameClient desktop réel via Vite**, avec Chromium en mode fenêtré. Le build et le parcours de production Next sont qualifiés séparément par le workflow pod sur e50 ; aucun build Next n’est attribué au présent workflow Wolf.

## Parcours couverts

La recette vérifie les salles du château, les archives, l’audience, le combat contre trois gardes, la défaite et le redémarrage, les parades/esquives/attaques, la pause lors d’un changement d’onglet, et les interfaces aux largeurs 390 et 320 pixels.

Elle conserve le mandat et la sentinelle lors d’un rechargement, vérifie qu’un refus d’écriture ne crédite pas la récompense, puis confirme une seule attribution après nouvelle tentative. Elle recrute et affecte la triade, prépare un départ camouflé, reprend la descente après pause et rechargement, vérifie le transfert refusé puis repris, et joue une seconde arrivée complète jusqu’à un unique transfert naturel vers la chasse.

Les 391 chemins préparés et les 238 ressources observées désignent deux mesures différentes. Les 522 tests et les 32 contrôles navigateur sont également présentés séparément des autres suites. L’audit technique des images ne constitue pas une approbation artistique humaine 1:1. La tentative locale interrompue avant son premier contrôle conserve son résultat distinct ; la réussite attestée ici est celle du run distant sur la source publique.

## Preuves et intégrité

[Artefact 16476651003](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48688656435/artifacts/16476651003) : 17 731 368 octets ; SHA256 `014cd30cbd3114bfc88070b1a894c49e1e4701334bcb27a05c1458e480d1f891`. Le téléchargement correspond au digest GitHub et la vérification CRC de l’archive réussit.

`artifact/report.json` et `artifact/observed-assets.json` sont extraits sans réécriture. Le nom de l’artefact utilise le ref de fusion GitHub ; son rapport et le checkout attestent bien la source publique 71c55f15.

`job-149658046979.log` conserve le journal complet décodé. Ses six fragments `QA_REVIEW_JSON`, 61 739 caractères, reconstituent des champs exactement identiques au rapport final. `review-summary.json` conserve la comparaison des objets Git et la provenance. Les captures restent dans l’artefact original ; aucun ZIP ni PNG n’est dupliqué ici.
