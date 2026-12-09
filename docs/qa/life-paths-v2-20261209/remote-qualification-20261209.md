# Première qualification distante et corrections

## Tête initiale `b614b9884efe9110029ac5ab85e0407e1a48400d`

La [PR 301](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/301) poursuit la PR 299 fusionnée. L’arbre initial `dcbdaa69963c6f33386d1afe9fdf6cd49a6705c5` a été comparé à l’arbre local avant publication et retrouvé identique.

Le [job de qualification V2](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48336263300/job/148418052364) a terminé avec succès :

| Suite | Tests réussis |
| --- | ---: |
| Naissance et clans | 6 |
| Mentorat | 11 |
| Prédation | 12 |
| Activités et callbacks | 7 |
| Régressions de campagne | 112 |
| **Total** | **148** |

Aucun échec, test ignoré ou annulé n’est signalé. Le contrôle des ressources a réussi pour vingt portraits et six fonds, sans erreur. Les journaux sont conservés dans l’[artefact distant](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48336263300/artifacts/16299424749).

## Erreurs révélées par la vérification sémantique

Le [TypeScript global](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48336262990/job/148418053048) a exécuté `npm run typecheck -- --pretty false` et a trouvé deux erreurs réelles dans notre ajout :

1. `BadBloodPredationCommandV2` regroupait `settle` et `withdraw` dans une même variante. Après les deux retours conditionnels, TypeScript ne pouvait pas exclure cet objet de l’union résiduelle avant l’accès à `command.action`.
2. `GameClient` transmettait `disabled` au panneau de prédation, dont les props ne déclaraient pas ce verrou.

Le [job des accessoires de guerre de clan](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48336263075/job/148418053264) avait également passé ses 49 tests avant de rencontrer la première erreur dans sa compilation transversale. Ce n’était pas un défaut des images de clan.

La correction sépare `settle` et `withdraw` en variantes discriminées et raccorde réellement le verrou `disabled` du panneau aux interactions et à l’envoi des commandes. Elle ne modifie ni les effets des crimes ni les règles de justice. La qualification de cette correction doit être lue sur sa propre tête, dans la PR ; les succès de `b614b988` ne sont pas réétiquetés comme des exécutions du correctif.
