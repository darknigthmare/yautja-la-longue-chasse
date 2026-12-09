# Catalogue des soutiens : reconstruction et CI V4

## Défaut corrigé

La base `069056e2215eb1cc529bd4b9c7820bfde98aa6d5` contenait les trois nouvelles
identités de soutien directement dans `app/game/data/producedArsenal.json`. Elles
n'avaient pas de source de production raccordée au générateur du catalogue.
Une reconstruction ne pouvait donc pas les conserver depuis les sources de
production, et le contrôle de fraîcheur échouait.

`production/hunt-support-v1/compiled-arsenal.json` conserve désormais les enregistrements
de production de ces trois identités :

| Identité | Liaison native |
| --- | --- |
| `clan-wing-scout-original` | Arme `recon-drone` |
| `wolf-trace-syringe` | Gadget `wolf-trace-syringe` |
| `wolf-cleaner` | Gadget `wolf-cleaner` |

Le générateur `scripts/build-produced-arsenal-manifest.py` compose ce lot après les
lots historiques, les variantes utilisateur et les armes modulaires. Les valeurs
viennent de la production. Le catalogue installé fournit seulement l'ordre des
identifiants, pour préserver les listes déjà utilisées dans les menus.

Une source absente échoue explicitement si une de ces identités est déjà installée.
Une source incomplète, des doublons, une mauvaise liaison de gameplay, un mauvais
chemin d'image ou une promotion injustifiée de fidélité arrêtent également la
composition. Ces trois productions gardent `generated-unvalidated` et
`not-certified-1-to-1` ; leurs règles restent identifiées comme adaptations du jeu.

## Deux corrections de métadonnées

La comparaison avec la reconstruction a trouvé 60 rotations écrites sous une forme
entière par `JSON.stringify`, alors que le générateur Python écrit leur forme
décimale, par exemple `90.0`. L'égalité JSON intégrale a été vérifiée avant de
normaliser ces seuls nombres au format exact du générateur. Cela ne change aucune
valeur de rotation.

Le contrôle des PNG a ensuite révélé que les trois nouvelles images utilisaient des
bornes de transparence différentes du seuil standard du catalogue. Le décodeur de
production a remesuré les pixels dont l'alpha est supérieur ou égal à 128 :

| Image | Dimensions natives | Bornes corrigées `x, y, largeur, hauteur` |
| --- | --- | --- |
| Éclaireur ailé original | 1774 × 887 | `27, 7, 1702, 833` |
| Seringue Wolf | 2172 × 724 | `99, 202, 1982, 288` |
| Dissolvant Wolf | 887 × 1774 | `223, 139, 388, 1495` |

Les mêmes corrections figurent dans la source de production et le catalogue
reconstruit. Les octets PNG, leur SHA-256, leurs dimensions, leurs pivots et leurs
points de montage sont conservés. Aucune image native n'a été régénérée ou retouchée
pour cette correction. Les miniatures existantes dépendent des PNG natifs et de
leurs empreintes ; la normalisation du JSON ne les modifie pas.

## Contrôle continu

Le workflow `.github/workflows/produced-arsenal-assets.yml` inclut désormais le lot
de production des soutiens dans les deux filtres d'événements et dans son checkout
partiel. Le test des entrées CI utilise le moteur de correspondance de Git pour
vérifier que la source, le générateur, le catalogue et les trois images sont couverts.

La reconstruction attend **222 identités et 243 images natives**, dont 234 images
liées aux vues d'équipement et 9 images auxiliaires. Le contrôle vérifie la couverture
des fichiers, leurs octets, dimensions et bornes alpha, ainsi que les handoffs de
production retenus. Il ne valide pas leur qualité artistique ni une fidélité canonique.

Les régressions ciblées se trouvent dans :

- `tests/produced-arsenal-pipeline.test.mjs` : reconstruction complète, conservation
  des valeurs historiques, absence de source, données périmées, liaisons invalides,
  doublons, revendications de fidélité, intégrité des PNG et refus d'écrire en mode
  `--check`.
- `tests/produced-arsenal-ci-inputs.test.mjs` : couverture des sources d'accessoires,
  d'armes modulaires et des nouveaux soutiens par la CI.

Commande complète :

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/produced-arsenal-pipeline.test.mjs tests/produced-arsenal-ci-inputs.test.mjs
```

Le contrôle intégral décode les 243 plans alpha. Son délai maximal de test est de
120 secondes pour supporter une machine partagée ; aucune vérification d'intégrité
n'a été retirée. Les vérifications ciblées peuvent être exécutées en groupes
successifs pour garder une seule lecture complète des images natives.

## Consolidation du 8 décembre 2026 après les dernières têtes des PR

Les mesures au seuil 128 et les totaux 243 images / 222 identités ci-dessus
décrivent le contrôle de la branche V4 à cette étape. Ils restent une preuve
historique ; le contrat intégré a ensuite été rapproché de l'importeur réel.

La reconstruction prend désormais les images et leurs métadonnées dans
`app/game/data/huntSupportArtV1.json`, avec les trois associations explicites de
`production/hunt-support-v1/arsenal-bindings.json`. Le fichier
`production/hunt-support-v1/compiled-arsenal.json` est le reçu généré de cette
reconstruction. Il est vérifié par `--check` et ne réinjecte pas trois objets une
seconde fois. Le catalogue installé fournit toujours seulement l'ordre.

L'importeur mesure les bornes des soutiens avec **alpha strictement supérieur à 8**.
Le catalogue et le reçu conservent donc `boundsAlphaMinimum: 9` pour ces trois
images, avec leurs bornes initiales : éclaireur `25, 6, 1704, 835`, seringue
`98, 201, 1987, 290` et dissolvant `222, 138, 389, 1497`. Les autres images gardent
le seuil historique **alpha supérieur ou égal à 128**. Le compteur
`alpha128Pixels` continue de mesurer ce dernier seuil ; les statistiques de pixels
positifs restent au seuil `> 0`. Les PNG, pivots et registrations sont conservés.

Le catalogue consolidé contient **244 images et 223 identités**. La CI déclare
le reçu, les associations, le manifeste natif et les trois PNG sources nécessaires,
ainsi que leurs copies d'arsenal. Les régressions couvrent la reconstruction sans
catalogue installé, l'ordre sans reprise de valeurs périmées, les seuils
`0 / 8 / 9 / 127 / 128 / 255`, les collisions et revendications de fidélité
invalides, puis le refus d'écrire lorsque `--check` trouve un catalogue ou un reçu
périmé. Le délai du test d'intégrité complet est de 180 secondes.

Cette consolidation qualifie la cohérence des données et la conservation des
images natives ; aucune validation artistique 1:1 supplémentaire n'est déclarée.
