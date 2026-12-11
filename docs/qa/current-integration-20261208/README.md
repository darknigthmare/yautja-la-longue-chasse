# Inventaire courant — dépôts régionaux, source 323774a6

Cet inventaire reprend exactement les octets du générateur officiel exécuté sur
`323774a60313772dfe65fc0eaafb34eeff3630ad`, arbre
`1fde7667baeae9c6497cc0fc8c66bfabea8d1c34`, arbre applicatif
`bc84b1e12da515a5981f790e0173191c9d05e47a`. Le commit d’admission a cette source
pour parent direct et ne change que ce dossier documentaire.

## Production et revue

Les [preuves officielles](camp-cargo-323774a6/README.md) conservent le ZIP, les
métadonnées GitHub, le journal intégral compressé et les revues. Le producteur
est le [run 48749883394](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48749883394),
job `149862730579`, artefact `16502254319`.

| Élément | Valeur vérifiée |
| --- | --- |
| ZIP officiel | 353 059 octets ; SHA256 `d23726b4858c1187265aa00e0968c4a4f89058006dd355567215ed1aa1b1c389` |
| Inventaire extrait | 1 301 654 octets ; SHA256 `7c2f121ebdc19fc09a9d30dfc44be26194aad4e276c2e99772454b3fb1d33f32` |
| Entrées | 6 717 fichiers / 2 761 290 292 octets |
| Delta de la précédente admission | 3 ajouts, 7 modifications, aucun retrait |
| Entrées inchangées | 6 707 lignes et objets Git, dont 1 796 ressources publiques |
| Gardes protégées | 13 fichiers identiques |

Les dix contenus concernés ont été hachés depuis leurs objets Git publics.
Les autres lignes et objets correspondent à la précédente génération admise.
Le périmètre et la référence historique restent les mêmes ; tous les fichiers
applicatifs sont inclus. La [revue racine](root-review.json) et la
[revue secondaire](camp-cargo-323774a6/secondary-candidate-review.json)
précèdent la décision distincte dans [admission.json](admission.json).

## Résultats distants de la source

Les [preuves CI de la source](camp-cargo-323774a6/ci-source/README.md) confirment
472 tests réussis, 106 contrôles navigateur cargo et 56 contrôles faune. Le cargo
conserve une ligne console HTTP 404 non attribuable ; aucun résultat zéro-console
n’est annoncé. Les deux contrôles globaux de typage et le build de diagnostic
vinext ont réussi sur le merge technique de cette source. Le build Next réel et
le contrôle d’inventaire après admission restent à confirmer séparément.

## Portée et contrôle suivant

Le producteur officiel a réussi son `--write`. Son `--check` a ensuite recalculé
les mêmes octets, puis refusé l’ancien inventaire engagé. Ce job reste en échec ;
lint, build et navigateur y ont été sautés. L’archive ne contenait aucun reçu
brut : le reçu conservé est explicitement dérivé du journal et du ZIP. Il garde
ses statuts historiques de candidat et de revue en attente ; la décision
d’admission ne réécrit pas cette preuve antérieure.

Le contrôle officiel inchangé doit maintenant réussir sur le commit documentaire :

```sh
node scripts/snapshot-runtime-v113.mjs --check docs/qa/current-integration-20261208/runtime-inputs.json
```

Le build de production et les parcours du job intérieur restent à confirmer après
cette admission. Les tests fonctionnels du lot et leurs limites sont documentés
dans [la validation locale publiée](../../campagne/planetes-vivantes-20261210/camp-cargo-v1/validation-20261211/README.md).
Leurs résultats ne remplacent pas les futures vérifications de ce commit.
Aucun contrôle runtime intégral n’a été exécuté depuis le checkout local partiel.

## Conservation

Les 43 fichiers directs de la précédente admission, 17 610 835 octets, sont
conservés octet pour octet dans [history/8b231da0](history/8b231da0/README.md),
avec [manifeste des empreintes](previous-admission-archive.json). L’archive
réutilise leurs objets Git exacts. Tous les sous-dossiers de preuves antérieurs,
les historiques V3, `post-admission-v274/` et l’inventaire du 3 novembre restent
inchangés. Les anciens reçus directs non remplacés gardent leur portée d’origine.

Cette admission ne modifie ni application, ni ressource de jeu, ni générateur,
ni assertion. Elle ne constitue pas une validation artistique humaine, une fusion
ou un déploiement.
