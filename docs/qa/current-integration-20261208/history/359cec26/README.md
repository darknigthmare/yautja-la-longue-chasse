# Inventaire courant — recharge au camp, source 359cec26

L'inventaire reprend exactement le membre du ZIP produit par la CI officielle
sur `359cec2608c572e363d158f4eb7e42177fb87166`, arbre `573c232f6075cb2fe12ad6651afbdddae23a7c33`, arbre applicatif `17a5e08f0600498f49af30dc5dcc16878ad19d5b`.
Le commit documentaire a cette source pour parent direct et ne change que ce dossier.

## Production et revue

Le [producteur officiel](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48769284754/job/149928950765)
est conservé avec ses métadonnées, son journal intégral compressé, son ZIP et ses reçus
dans [les preuves](camp-reload-359cec26/README.md).

| Élément | Valeur vérifiée |
| --- | --- |
| Artefact officiel | `16519706915` ; 353066 octets ; `sha256:355659ac242d5ca3222c7c796dc845e2668e2c076a055cbde065ce5df3d032a0` |
| Inventaire extrait | 1301654 octets ; SHA256 `779c42cba2c86d9c86953841108795ae075d47d725ede61b4ba756c879b4166c` |
| Entrées runtime | 6717 fichiers / 2761302077 octets |
| Delta de la précédente admission | 0 ajout, 5 modifications, 0 retrait |
| Lignes et objets Git identiques | 6 712, dont 1 796 ressources publiques |
| Application complète | 2 843 fichiers inclus |
| Gardes protégées | 13 fichiers identiques |

Les cinq contenus modifiés ont été hachés depuis les objets Git de la source.
Le périmètre et la référence historique restent identiques. La [revue principale](camp-reload-359cec26/primary-candidate-review.json),
la [revue secondaire](camp-reload-359cec26/secondary-candidate-review.json) et la
[décision racine](root-review.json) précèdent [l'admission distincte](admission.json).
Aucun inventaire n'a été généré depuis le checkout local partiel.

## Résultats et limites

Le producteur officiel a généré les octets attendus. Son contrôle suivant les a
recalculés puis a refusé uniquement l'inventaire antérieur engagé ; ce job reste en échec.
L'archive ne contient aucun reçu brut. Le reçu conservé est explicitement dérivé du journal et du ZIP officiels, avec la fonction bornée inchangée.
Le reçu conservé garde son statut `CANDIDATE_GENERATED_NOT_ADMITTED`.
La décision d'admission ne réécrit pas ce statut historique.

Les [résultats distants de la source](camp-reload-359cec26/source-ci-summary.json)
distinguent chaque job, ses étapes et son commit testé. Sur le commit exact `359cec26`,
les 482 tests répartis en 24 suites et les parcours faune (56 contrôles), cargaison (106)
et recharge (111) ont réussi. La cargaison conserve une erreur console HTTP 404
générique non attribuée ; la recharge ne relève aucune erreur JavaScript/console,
ressource manquante ou requête échouée. Ces trois recettes utilisent leurs harnais Vite bornés.

Le [job raccords direct](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48769284473/job/149929045845)
a ensuite réussi le typage de toute l'application, la construction Next de production,
le contrôle HTTP du résultat compilé, la livraison des ressources natives et les parcours
d'équipement GameClient sur cette même source exacte. Le passage V136 conservé à part
porte sur le merge technique `cff75193` et une construction Vinext/Vite.
Le second producteur officiel a également reproduit le même SHA256 candidat ; son contrôle
de l'ancien inventaire engagé demeure en échec, comme celui du premier producteur.

Les preuves capsules
[du parent b281](camp-reload-359cec26/parent-b281/summary.json) restent historiques.
Le nouveau contrôle d'inventaire doit réussir sur le commit documentaire :

```sh
node scripts/snapshot-runtime-v113.mjs --check docs/qa/current-integration-20261208/runtime-inputs.json
```

## Conservation

Les 43 fichiers directs précédents, 17603244 octets, sont conservés
avec leurs objets Git exacts dans [history/323774a6](history/323774a6/README.md),
selon le [manifeste](previous-admission-archive.json). Les 969 fichiers de preuves
imbriquées antérieures, `post-admission-v274/` et l'inventaire du 3 novembre restent
inchangés. Les anciens reçus directs non remplacés conservent leur portée d'origine.

Cette admission documentaire ne modifie ni application, ni ressource de jeu, ni
générateur, ni assertion. Elle ne constitue pas une validation artistique humaine,
une fusion ou un déploiement.
