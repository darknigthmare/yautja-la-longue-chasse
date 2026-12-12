# Inventaire courant — planètes vivantes, source V3

L'inventaire reprend exactement les octets du générateur officiel exécuté sur
`8b231da0f4eb6768df0185f0a6de7b266b076617`, arbre
`be12fa37c88776d20d58ab24a5e74fc5b40a36da`, arbre applicatif
`12ddd4dc0f8e8982f97bebbc3c972cbd31496f21`. Le commit d'admission a cette source
pour parent direct et ne change que ce dossier documentaire.

## Production officielle et revue

Le [run 48676331208](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48676331208)
et son job `149615224289` ont produit l'artefact `16470599353`. Son ZIP original,
les exports GitHub, le journal et les revues sont conservés dans
[planetary-v3-8b231da0](planetary-v3-8b231da0/README.md).

| Élément | Valeur vérifiée |
| --- | --- |
| ZIP officiel | 352 910 octets ; SHA256 `393c0c9440b0678acff412259aa15371fa0c509214dba84c173cb37c1e70b2ef` |
| Inventaire extrait | 1 301 124 octets ; SHA256 `cb66dfb4a797a90f34fcd1776b7b94ed7c49eb76b24716ec7d20ef1a9d87398d` |
| Entrées | 6 714 fichiers / 2 761 235 683 octets |
| Delta par rapport à D | 4 ajouts, 12 modifications, aucun retrait |
| Entrées inchangées | 6 698 lignes et objets Git, dont 1 796 ressources publiques |
| Gardes protégées | 13 fichiers identiques |

Les 16 contenus concernés ont été relus et hachés depuis leurs objets Git. Les
autres lignes et objets sont identiques à l'inventaire D, qui a passé son contrôle
officiel. Le périmètre et la référence historique restent les mêmes ; tous les
fichiers applicatifs ordinaires sont couverts. La [revue root](root-review.json) et
la [revue indépendante](planetary-v3-8b231da0/independent-candidate-review.json)
précèdent la décision distincte dans [admission.json](admission.json).

## Résultats de la source V3

Le typage complet `tsc --noEmit` a réussi sur GitHub. Les 451 tests planétaires
des 22 suites ont réussi sans échec, erreur ni test sauté. Les 56 contrôles
navigateur de la faune ont réussi sans erreur JavaScript ni ressource manquante.
Les 164 tests historiques forment un ensemble distinct. Les contrôles médicaux
comprennent 47 tests, 19 vérifications de soins au vaisseau et au clan, et
12 vérifications de blessure, retour et reconstruction.

Les [preuves CI de la source](planetary-v3-8b231da0/ci-source/review-summary.json)
conservent leurs SHA et leurs limites : 240 voies V2 et 80 approches V1 ont été
parcourues dans le moteur, tandis que la faune V3 compte 7 extractions
représentatives et deux scénarios navigateur. Les 52 tests locaux déjà publiés
sont inclus dans les 451 tests distants ; ils ne s'ajoutent pas à ce total.

## Statuts historiques et contrôle suivant

Le producteur officiel a réussi son `--write`. Son `--check` suivant a recalculé
les mêmes octets V3, puis refusé l'inventaire V2 engagé. Le job reste donc en
échec et ses étapes de build et de navigateur restent sautées. Le reçu est
explicitement dérivé du journal et du ZIP, car l'archive ne contient aucun reçu
brut. La fonction bornée inchangée le reproduit exactement. Il conserve
`CANDIDATE_GENERATED_NOT_ADMITTED` et `pending-independent-review` ; la décision
d'admission n'altère pas cette preuve antérieure.

Le contrôle officiel inchangé doit maintenant réussir sur le commit documentaire :

```sh
node scripts/snapshot-runtime-v113.mjs --check docs/qa/current-integration-20261208/runtime-inputs.json
```

Le build de production et les parcours du job intérieur restent à confirmer après
cette admission. Aucun build local complet ni contrôle intégral sur le checkout
partiel n'est annoncé. Les succès de la source V3 et les futures vérifications de
ce commit documentaire restent des preuves distinctes.

## Conservation

Les 43 fichiers directs de l'admission D, 17 587 342 octets, sont conservés
octet pour octet dans [history/70d8f6f5](history/70d8f6f5/README.md), avec
[manifeste des empreintes](previous-admission-archive.json). Les preuves S2,
les autres archives historiques, `post-admission-v274/` et l'inventaire du
3 novembre restent inchangés. Les anciens fichiers directs non remplacés
gardent la portée de leur source d'origine.

Cette admission ne modifie ni application, ni ressources de jeu, ni générateur,
ni assertion. Elle ne constitue pas une validation artistique humaine, une fusion
ou un déploiement.
