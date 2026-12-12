# Inventaire courant — rencontres régionales V4, source d1224cc4

L'inventaire reprend exactement le membre officiel du ZIP produit sur `d1224cc4a2b20de44df9972c663fe23a199b0552`,
arbre `b9052af701fee374930a1cb3e7beb37f3e7b178e`, application `bd2af478e1c57338e061749391c6b8347c7eddf6`. Le commit documentaire a cette
source pour parent direct et ne modifie que ce dossier.

## Production et revue

Le [producteur officiel](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48798757627/job/150030798613)
est conservé avec ses métadonnées, son journal intégral compressé et son archive exacte
[ici](planetary-v4-d1224cc4/README.md).

| Élément | Valeur vérifiée |
| --- | --- |
| Artefact officiel | `16530656146` ; 1312444 octets ; `sha256:c0fcabbb4dfcc68fdda5bfeb122051370c53d7d78d50b388924768c681e748ab` |
| Inventaire extrait | 1302358 octets ; SHA256 `f739700652af448b152dece71ab013bcd3fee52a65495f3e4c8e3c5d18563514` |
| Runtime déclaré | 6721 entrées / 2761388199 octets |
| Delta depuis la précédente admission | 4 ajouts, 11 modifications, aucun retrait |
| Lignes et objets Git identiques | 6 706, dont 1 796 ressources publiques |
| Fichiers applicatifs | 2 847, tous inclus |
| Gardes protégées | 13 fichiers identiques |

Les quinze nouveaux contenus ont été comparés aux objets Git source. Les six PNG
communs réutilisés possèdent une preuve distincte d'identité Git et de contenu.
Quatre de ces PNG ne font pas partie du périmètre canonique : spore-tick,
colonial-patrol, weyland-security-synth et bad-blood-scout. Cet inventaire ne prétend
pas recenser chaque PNG du dépôt. Aucun inventaire n'a été généré localement.

La revue [principale](planetary-v4-d1224cc4/primary-candidate-review.json), la revue
[secondaire](planetary-v4-d1224cc4/secondary-candidate-review.json) et la
[revue racine](root-review.json) précèdent la décision distincte d'[admission](admission.json).
Le producteur a généré puis reproduit le candidat, mais son contrôle de l'ancien
inventaire engagé a échoué ; ce job conserve donc son statut d'échec.
Le reçu brut est un membre officiel du ZIP, préservé exactement. Son statut `CANDIDATE_GENERATED_NOT_ADMITTED` reste historique.

## Qualification de la source

Les [preuves CI exactes](planetary-v4-d1224cc4/source-ci-summary.json) établissent
513 tests répartis en 28 suites, ainsi que les parcours faune V3 (56 contrôles),
cargaison (106), recharge (111) et les quatre scénarios V4. Les rapports conservent
les erreurs console observées et leurs attributions, sans transformer une absence
de champ en preuve de zéro erreur. Le typage de toute l'application et la construction
Next de production portent sur le checkout exact `d1224cc4`.

La nouvelle recette V4 compte 110 contrôles et 19 captures. Les cinq images
observation montrent les acteurs ; les cinq images blessure sont masquées par
Pause. Les quatre carnets mobiles et la vue dépôt sont lisibles. Seize images ont
été inspectées ; les trois autres vues reprise sont seulement hachées et conservées.
Les assertions `drawImage`, la frame native blessée et la santé persistée restent
qualifiées techniquement ; les PNG masqués ne prouvent pas cette pose visuellement.
Aucune approbation artistique humaine ou fidélité 1:1 n'est déduite. Les retours V4
navigateur sont des abandons ; l'extraction physique appartient aux tests natifs
séparés. La cargaison historique conserve son unique console 404 non attribuée ;
l'absence de champ console dans le rapport V3 reste inconnue, pas zéro.

Les échecs et corrections de `d0029e98` restent des preuves historiques séparées :
ce candidat antérieur n'est pas admis pour l'application corrigée. Les essais locaux
V4 01/02/03 restent non qualifiants. Le nouveau contrôle officiel de l'inventaire
engagé est encore à observer sur la tête documentaire finale, après le complément
distinct des quatre notes de campagne hors inventaire :

```sh
node scripts/snapshot-runtime-v113.mjs --check docs/qa/current-integration-20261208/runtime-inputs.json
```

## Conservation

Les 43 fichiers directs précédents, 17616903 octets, sont archivés
par réutilisation de leurs objets exacts sous [history/359cec26](history/359cec26/README.md).
Les 1 094 preuves imbriquées antérieures restent identiques. Les anciens reçus directs
non remplacés conservent leur portée d'origine. Le dossier d'admission est exclu du
périmètre du générateur inchangé. Application, ressources de jeu, gardes, index et
historique déjà admis n'ont pas été réécrits par cette préparation documentaire.
Cette admission ne constitue ni revue artistique humaine, ni fusion, ni déploiement.
