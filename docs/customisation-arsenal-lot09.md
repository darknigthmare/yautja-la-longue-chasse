# Personnalisation — arsenal produit, LOT09

## Équipements ajoutés

Le catalogue passe de **32 à 35 équipements** : **34 modèles d’armes** et le
**lance-filet**. Il contient **54 PNG natifs**, dont **45 vues ou composants liés
aux équipements** et **9 ressources auxiliaires**.

| Modèle | Famille fonctionnelle | Rendu et usage |
| --- | --- | --- |
| `sinestro-corps-sword-neca` | `sword` | Épée jaune complète, tenue en main ; profil d’épée existant. |
| `sinestro-corps-spear-neca` | `polearm` | Lance jaune complète, prise centrale ; profil d’arme d’hast existant. |
| `assassin-wristblade-neca` | `wristblades` | Lame amovible dans le boîtier de poignet existant ; déploiement et combat des lames existants. |

Chaque modèle possède une fiche sélectionnable, un bouton d’équipement et une
sélection persistée dans `producedArsenalSelections`. Les familles, déblocages,
capacités d’emport et statistiques de combat existants sont conservés. Une
sélection visuelle ne débloque pas une famille et ne crée pas une nouvelle
amélioration dans l’inventaire.

La lame Assassin remplit le rôle fonctionnel de la lame de poignet. Son PNG ne
contient ni main ni gauntlet ; le boîtier déjà rendu par le chasseur est conservé.
Le déploiement affiche ou masque cette lame native, en remplacement de la lame
générique. La moitié séparée du combistick Feral du LOT08 reste, elle, un
composant consultable dans sa fiche : elle ne remplace jamais l’arme complète.

Les pivots de prise et les rotations des trois nouveaux calques sont des
calibrations de travail. Les épée et lance sont orientées de leur axe vertical
source vers l’axe fonctionnel du rig ; la lame Assassin est orientée de sa racine
visible vers sa pointe. Aucune de ces opérations ne réécrit les pixels natifs.

## Couverture des productions historiques

L’audit `production/produced-arsenal/lot09-historical-coverage.json` rapproche la
livraison cumulée LOT01–LOT07 du catalogue existant au début de cette passe :

| Mesure dans ce périmètre historique | Nombre |
| --- | ---: |
| PNG générés recensés | 114 |
| Images de travail retenues | 88 |
| Révisions remplacées, documentées séparément | 26 |
| Images retenues déjà présentes dans l’arsenal | 49 |
| Images retenues classées comme armes | 36 |
| Équipements LOT07 correspondant à ces images | 31 |
| Image d’arme retenue manquante | 0 |
| Autres images retenues : anatomie, armure, trophées et corps | 39 |

La sélection historique est déterminée par `hidden_by_default: false`.
`is_preferred_working_version` ne marque que les choix explicitement préférés ;
ce champ ne décrit pas à lui seul toutes les images retenues. Les empreintes des
deux sources et le détail des 88 images retenues et des 26 révisions remplacées
restent dans l’audit. Les anciens rapports LOT07 et LOT08 ne sont pas recalculés
avec les nouveaux totaux.

Les anciens dessins V3 et les icônes de familles conservent leurs usages
historiques. Les doubles vues, états repliés et anciennes révisions ne deviennent
pas de nouveaux modèles. Le périmètre de cet audit est explicite : il porte sur
les livraisons de personnalisation examinées, pas sur l’ensemble des images de
créatures, niveaux ou campagnes du dépôt.

## Rapprochement entre livraison et catalogue

Les entrées cumulatives restent dans `production/arsenal-lot07/inventory.json`
et `production/arsenal-lot07/native-assets.json`. Le nom historique de ce dossier
ne limite pas les lots acceptés. Le catalogue dérivé reste
`app/game/data/producedArsenal.json`.

```bash
python3 scripts/build-produced-arsenal-manifest.py
python3 scripts/build-produced-arsenal-manifest.py --check
```

En plus de la couverture des fichiers, de leur SHA-256, des dimensions, des
limites alpha et de la fraîcheur du catalogue, `--check` lit désormais les
revues `production/produced-arsenal/lot*-generated-review.json`. Chaque image
retenue doit préciser un `targetEntryId`, son chemin public relatif au dépôt,
ses dimensions, sa taille et son empreinte. Le contrôle exige que cette image
soit liée à l’équipement déclaré. Une recommandation qui interdit l’usage d’une
pièce comme arme complète interdit aussi son emploi comme visuel principal.

L’absence de revues, une identité inconnue, un rattachement à la mauvaise arme,
une empreinte différente ou un composant incomplet promu comme arme principale
font échouer le contrôle. Les tentatives exclues sont documentées dans
`exclusions`, en dehors de la liste des images retenues. Les chemins d’origine
dans la provenance ne sont jamais ouverts par ce contrôle : seules les sources
versionnées et les PNG publiés sont nécessaires.

Le workflow de couverture inclut ces revues dans ses déclencheurs et dans son
checkout partiel. Une copie isolée contenant uniquement les chemins indiqués
dans ce workflow a exécuté `--check` avec succès, sans dépendance Node ni ancien
espace de travail. La preuve se trouve dans
`production/produced-arsenal/lot09-isolated-ci-check.json`.

## Vérification technique et limites

Les six suites ciblées de l’arsenal passent : **42 tests, 0 échec, 0 ignoré**.
Elles couvrent le catalogue, les règles d’emport, le véritable sérialiseur de
campagne, le rendu des composants, la visée DOM/Canvas et les fonctions de
combat extraites du runtime de chasse. Les ajouts vérifient explicitement :

- le chargement des trois PNG LOT09 sélectionnés, puis leur profil de combat,
  leur dépense d’endurance et un contact qui inflige des dégâts ;
- le boîtier de poignet conservé et la visibilité déployée/repliée de la lame
  Assassin, sans duplication de la lame générique ;
- les omissions et mauvais rattachements dans les revues de livraison.

Les tests génériques de sélection, de sauvegarde et de rendu parcourent les
35 modèles, donc aussi ces trois ajouts. ESLint ne signale aucun diagnostic dans
les trois fichiers de tests modifiés. Le détail des commandes et empreintes est
conservé dans `production/produced-arsenal/lot09-pipeline-verification.json`.

Ces contrôles ne constituent pas une validation visuelle en navigateur ni une
certification artistique. Les trois images restent `generated-unvalidated` et
`not-certified-1-to-1`. Les prises Sinestro sont partiellement masquées dans les
photos de référence ; le relief et les proportions reconstruits restent à
valider. La lame Assassin conserve des réserves sur sa racine, son revers et son
enfichage. La revue native complète et les prompts se trouvent dans
`production/produced-arsenal/lot09-generated-review.json`, et la seconde revue
dans `production/customisation-lot09/arsenal-art-cross-review.json`.
