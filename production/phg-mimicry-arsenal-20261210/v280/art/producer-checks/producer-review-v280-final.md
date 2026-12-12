# V280 — qualification finale du producteur

La version définitive est qualifiée : **20/20 tests**, **258 PNG natifs** et **258 aperçus** vérifiés, trois commandes terminées avec le code 0. Le Crossbolt utilise le point de tir `(2115, 260)`. Les empreintes de 21 fichiers capturées avant et après sont identiques.

## Résultats

| Contrôle | Résultat | Durée |
|---|---:|---:|
| Trois suites de tests ciblées | 20/20, aucun échec | 17.09 s |
| Producteur complet `--check` | 235 modèles, 258 PNG | 55.353 s |
| Aperçus `--check` | 258/258, zéro PNG modifié | 11.877 s |

Le contrôle complet vérifie 165,815,690 octets natifs, 8 reçus historiques et 15 images de génération retenues. Les 255 assets précédents restent présents ; les trois nouveaux sprites révisent des modèles existants sans créer d’identifiant d’équipement.

## Périmètre du correctif

Le producteur échantillonne maintenant l’alpha réel au point d’attache, exige des transformations finies et une ancre compatible avec le type d’arme, contrôle le point de tir et son reçu, et ne transmet pas une ancienne approbation artistique à une nouvelle image. Les tests exercent la vraie sélection d’équipement, les transformations du rig et les refus de source manquante, lien symbolique, octets altérés ou filiation divergente. La composition reste idempotente et ne modifie pas les entrées reçues.

`verify_generation_handoffs` est conservé octet pour octet. Aucune extension de filiation historique n’a été retenue : le lot War Club retrouvé ne fournissait pas l’image que cette extension aurait été censée relier. Les tests historiques du pipeline sont inchangés.

Ces contrôles établissent l’intégrité technique. Les trois images restent `generated-unvalidated` et `not-certified-1-to-1` ; ils n’accordent aucune certification artistique ou de fidélité canonique. Le rendu natif en jeu est couvert par la passe navigateur séparée de root.

## Preuves

Les commandes exactes, heures UTC, codes de sortie, empreintes des journaux, trois sources finales, builder, tests et PNG figurent dans [le rapport JSON](producer-review-v280-final.json). Ce dossier contient uniquement les deux rapports et les trois couples journal/reçu définitifs `producer-muzzle260-final-*`. Les journaux sont conservés octet pour octet ; leurs métadonnées utilisent des chemins relatifs à la racine du dépôt. Les 21 empreintes communes avant/après sont intégrées dans le JSON, sans copie des sources ni snapshots temporaires. Les anciens journaux réalisés avec le point de tir à y=386 restent hors de ce jeu de preuves final.

Les fichiers de ce correctif sont gelés. Aucun commit ni publication n’a été effectué par ce reviewer.

## Reproduire depuis la racine du dépôt

```sh
node --test --test-reporter=tap --test-concurrency=1 tests/phg-produced-arsenal-v275.test.mjs tests/phg-visual-revisions-v280.test.mjs tests/produced-arsenal-ci-inputs.test.mjs
python3 scripts/build-produced-arsenal-manifest.py --check
node scripts/build-produced-arsenal-previews.mjs --check
```

Ces commandes lisent les sources et contrôlent les fichiers installés. Les chemins d’origine éventuellement affichés dans les sorties natives sont ceux de l’exécution enregistrée, et ne sont pas des paramètres nécessaires à la reproduction.
