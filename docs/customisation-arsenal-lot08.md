# Personnalisation — arsenal produit, LOT08

## Résultat de cette continuation

Le catalogue passe de **31 à 32 équipements** : **31 modèles d’armes** et le
**lance-filet**. Il référence **51 PNG natifs**, dont **42 vues/composants rattachés
aux modèles** et **9 ressources auxiliaires**. Les images d’une même arme ne
créent pas autant d’objets dans la sauvegarde.

| Ajout | Raccordement | Usage |
| --- | --- | --- |
| `warrior-flail-neca-r2` | Modèle `warrior-flail-neca`, famille `heavy-melee` | Sélection, équipement, sauvegarde, rendu DOM/Canvas et profil de combat lourd existant. |
| `feral-combistick-blade-half-neca` | Composant de `feral-combistick` | Bouton **Pièce détachée** dans la fiche. Cette moitié de lance ne remplace jamais l’arme complète équipée. |

Le fléau est un accessoire de la figurine **NECA Ultimate Warrior**. La référence
ne démontre pas sa présence à l’écran dans *Predator 2*. Son profil de combat
est une règle de La Longue Chasse. L’articulation de ses segments ne dispose
pas encore d’une animation indépendante.

Pour Feral, la photographie montre deux moitiés séparées. Cette passe produit
uniquement la moitié à lame. La vue complète de la lance assemblée et déployée
reste à produire ; le modèle replié antérieur conserve son rôle principal.

## Sources de fabrication et génération du catalogue

Les sources compactes existaient déjà dans le commit LOT07. Cette passe en
fait les entrées par défaut du générateur et complète leurs groupes explicites :

- `production/arsenal-lot07/inventory.json` : identités, groupes logiques,
  composants, vues retenues et références.
- `production/arsenal-lot07/native-assets.json` : chemins, SHA-256, tailles,
  dimensions, limites alpha et repères de placement candidats.
- `app/game/data/producedArsenal.json` : catalogue dérivé, consommé par le jeu.
- `production/produced-arsenal/lot08-generated-review.json` : prompts, provenance,
  inspection des deux nouvelles images et limites de fidélité.

La génération ne nécessite plus de chemin situé dans un ancien espace de travail.
Depuis la racine du dépôt :

```bash
python3 scripts/build-produced-arsenal-manifest.py
python3 scripts/build-produced-arsenal-manifest.py --check
```

`--check` n’écrit aucun fichier. Il vérifie la fraîcheur exacte du catalogue,
les identités et groupes uniques, la couverture de chaque PNG, les familles
fonctionnelles, les empreintes des octets natifs, les dimensions, le fond
transparent, la présence de pixels visibles et les limites à alpha ≥ 128.
Un PNG oublié dans le dossier, une source absente, un fichier altéré ou un lien
symbolique provoque un échec. La lecture PNG utilise uniquement la bibliothèque
standard de Python ; elle ne recadre, ne redimensionne et ne retouche aucun pixel.

Le workflow `.github/workflows/produced-arsenal-assets.yml` exécute ce même
contrôle sur les PR qui modifient ces ressources et sur la branche de livraison.
Il récupère uniquement le catalogue, ses sources et ses PNG ; aucune archive
complète du jeu ni installation de dépendances Node n’est nécessaire à ce contrôle.

## Ajouter une nouvelle production

1. Conserver le PNG natif sous `public/assets/produced-arsenal/<assetId>.png` et
   renseigner sa référence et sa revue artistique.
2. Ajouter la source dans `native-assets.json` avec sa catégorie, son groupe,
   son état, ses dimensions et son empreinte réellement mesurés.
3. Rattacher l’image à un groupe dans `inventory.json`. Une vue, un état replié
   ou une lame de la même paire conserve le groupe existant. Une pièce séparée
   utilise `category: "weapon-component"`, `visualRole: "component"` et reste
   dans les `companion_ids` de son équipement.
4. Pour une nouvelle arme, donner un groupe propre et une famille implémentée.
   Une famille inconnue est bloquée jusqu’à son raccordement au moteur.
5. Régénérer puis exécuter `--check` et les tests concernés. Ne modifier ni les
   identifiants historiques ni les octets des images précédentes pour satisfaire
   artificiellement ces contrôles.

## Vérification

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/produced-arsenal-pipeline.test.mjs \
  tests/produced-arsenal.test.mjs \
  tests/produced-arsenal-save.test.mjs \
  tests/produced-arsenal-render.test.mjs \
  tests/produced-arsenal-aim.test.mjs \
  tests/produced-arsenal-hunt-runtime.test.mjs
```

Les tests de catalogue, emport, sauvegarde, rendu réel des composants, visée et
runtime de chasse s’appliquent aux modèles ajoutés. Le test Feral vérifie
explicitement que l’état `alternate` ne substitue jamais la pièce détachée à
l’équipement principal. Le test de pipeline exerce les erreurs d’inventaire et
les cinq filtres PNG, ainsi que les fichiers oubliés, altérés ou symboliques.

Ces contrôles techniques ne certifient pas une fidélité visuelle 1:1. Les deux
images gardent les statuts `generated-unvalidated` et `not-certified-1-to-1`.
Le placement du fléau est une calibration de travail ; les proportions et les
animations articulées restent à examiner en jeu. La validation navigateur et
la publication de la branche sont suivies séparément par la livraison générale.
