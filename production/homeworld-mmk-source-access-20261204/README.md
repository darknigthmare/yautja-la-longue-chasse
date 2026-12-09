# MMK pass7 — accès aux 83 sources déjà publiées

## Défaut corrigé

Le commit de référence
[`8b944fe2279e57c050df19138501dbbfb99a8b87`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/8b944fe2279e57c050df19138501dbbfb99a8b87)
contient les 83 PNG sélectionnés par le manifeste MMK pass7 sous
`production/homeworld-sectors-20261103/sprites/`. Leur présence dans Git ne leur
donnait pas de chemin public ni de fiche dans la galerie V85.

Le reçu historique
[`homeworld-batch50.json`](../archive-recovery-20261204/homeworld-batch50.json)
les avait exclus sous le motif `previous-pack-already-present`. Ce motif
constatait une présence dans le dépôt ; il ne démontrait pas leur accès dans
l’application. Le [relevé de l’omission](omission-audit.json) conserve ce constat
et le reçu historique reste inchangé.

Ces sources **ne sont pas remplacées par les 150 du lot suivant**. Les identités
de ce dernier commencent à S26, M27 et K33. Aucun ID ni SHA256 n’est commun avec
les 83 sélections reprises ici.

## Sélection exacte

| Famille | Identifiants natifs | PNG | Contenu |
| --- | --- | ---: | --- |
| Marché | HWM162-S01 à HWM162-S25 | 25 | Halles, réserves, mobilier, contenants, composants de chargement, façades et états vides. |
| Montures | HWM162-M01 à HWM162-M26 | 26 | Abri, enclos, équipements de monte, de soin et d’entraînement, attaches et poses d’accessoires. |
| Chenils | HWM162-K01 à HWM162-K32 | 32 | Bâtiment, loges, cages, battants, grilles, accessoires de conduite et états ouverts, fermés, vides ou éteints. |
| **Total** | **83 identités distinctes** | **83** | **135 056 743 octets natifs**, soit environ 128,8 Mio. |

Le [manifeste source conservé](source-manifest.json) est l’autorité de sélection :
chaque entrée suit exactement `assets[].path`, sa taille, ses dimensions et son
SHA256. Aucun tri du nom de fichier ou du suffixe de version ne remplace cette
sélection. Les 70 choix des passes précédentes encore retenus restent présents,
avec les 13 ajouts de la passe 7. Le manifeste rattache la production d’origine
à la PR99 ; le commit de référence ci-dessus fixe les octets examinés ici.

Les **14 PNG d’essais historiques** sous `attempts/` ne sont pas ajoutés au pack.
Leurs chemins et blobs figurent séparément dans [selection.json](selection.json).
Ils ne doivent pas être confondus avec les **57 autres exclusions historiques**
du reçu de l’archive de 233 sources. La présente reprise corrige uniquement
l’accès aux 83 fichiers de la sélection courante.

## Octets et provenance

Les copies publiques résident sous
`public/game/homeworld/mmk-pass7-source-recovery-20261204/`, en conservant les
sous-dossiers `market`, `mounts`, `kennels` et les noms natifs. Elles réutilisent
les blobs Git des fichiers originaux. Elles ne sont ni redimensionnées, ni
repeintes, ni converties ; aucun canal alpha n’est corrigé.

Le bruit de bord de très faible alpha signalé par le producteur reste donc
présent. Son [rapport technique conservé](source-technical-report.json) distingue
les silhouettes principales, les marges et les pixels de faible opacité ; il
n’affirme pas que les 83 images possèdent toutes une marge entièrement vide.

Les chemins d’origine sous `production/homeworld-sectors-20261103/` restent
la provenance Git. Ils peuvent être absents d’un checkout partiel local : une
seule copie des 135 Mo est matérialisée sous `public/`. La preuve repose sur le
commit figé, le blob Git, le SHA256, la taille et les dimensions, et ne nécessite
pas une seconde copie locale des originaux.

| Reçu | Fonction |
| --- | --- |
| [manifest.json](manifest.json) | Reçu principal : source figée, sélection, fichiers copiés, exclusions, base à préserver et limites. |
| [source-files.json](source-files.json) | Correspondance entre chaque chemin d’origine, son chemin public et ses empreintes. |
| [known-tree.json](known-tree.json) | 86 chemins utilisant des blobs déjà publiés : 83 PNG et trois JSON de provenance copiés à l’identique. |
| [source-manifest.json](source-manifest.json) | Sélection courante complète, références, identités et limites natives. |
| [source-catalogue.json](source-catalogue.json) | État du catalogue producteur et des 40 cibles héritées. |
| [source-technical-report.json](source-technical-report.json) | Contrôles techniques historiques du producteur, conservés sans nouvelle attribution. |
| [copy-receipts.jsonl](copy-receipts.jsonl) | Reçu enregistré après vérification de chaque copie publique. |
| [materialization.json](materialization.json) | Bilan de la matérialisation et empreintes de ses entrées. |

L’importeur [import-native-sources.py](import-native-sources.py) peut reprendre
une matérialisation interrompue en vérifiant les destinations déjà présentes.
Il refuse de remplacer silencieusement des octets divergents. Son mode de
contrôle ne modifie aucun fichier :

```bash
python production/homeworld-mmk-source-access-20261204/import-native-sources.py --verify-only
```

## Accès dans la galerie et limites d’usage

Le [manifeste de raccord](../../app/game/data/homeworldMmkSourceAccessRecovery20261204.json)
ajoute un pack distinct, `homeworld-mmk-pass7-source-access-20261204`, avec
83 fiches de décor. Les identifiants internes sont préfixés
`homeworld-mmk-pass7:` ; chaque fiche conserve aussi son `sourceAssetId` natif
`HWM162-…`. Les composants et leurs états sont consultables individuellement.

Le registre V85, son interface et le banc navigateur commun sont raccordés dans
la passe Homeworld coordonnée avec V241 et V236. La base publiée de **2 804 fiches
et 67 packs** reste la référence de conservation. Le test de cette reprise
compare ses valeurs complètes et leur ordre, après exclusion explicite des
trois nouveaux packs V241, V236 et MMK. Il ne recalcule pas l’empreinte historique
pour la faire correspondre à un résultat nouveau.

Le producteur déclare `runtimeIntegrated: false`, `humanValidated: false` et
`canonicalOneToOneClaimed: false`. Ces déclarations sont conservées. L’accès
nouveau concerne la bibliothèque de sources ; il ne ferme pas les cibles
`sourceClosed`, n’ajoute pas de collision ou de bâtiment jouable et n’active ni
monture, chien, rig, animation, équipement utilisable ou règle de sauvegarde.

Les statuts `GENERATED_INDEPENDENT_ART_CANDIDATE` et `ORIGINAL_GAME_ADAPTATION`
restent ceux du producteur. Les pivots, mesures en mètres, orientations héritées
et intentions de caméra sont conservés comme propositions documentées. Leur
copie et leur décodage ne deviennent pas des mesures 3D, une approbation humaine
ou une certification canonique 1:1.

## Vérification de cette reprise

La suite dédiée est
[`tests/homeworld-mmk-source-access-20261204.test.mjs`](../../tests/homeworld-mmk-source-access-20261204.test.mjs).
Elle contrôle la sélection exacte, les octets et le décodage RGBA des 83 PNG,
la conservation des métadonnées, la séparation du batch150 et des essais, les
blobs publiés, le raccord de consultation et l’empreinte complète de la base.

Les **huit tests dédiés réussissent**, sans échec, annulation ou test ignoré,
en environ 12,87 secondes. Ils décodent les 83 PNG avec leur transparence et
confirment les empreintes historiques complètes des 2 804 fiches et 67 packs.
ESLint du fichier de test et l’analyse syntaxique de l’importeur Python passent.
Les journaux et empreintes sont consignés dans
[verification.json](verification.json). Ces contrôles ciblés n’annoncent pas
un contrôle TypeScript global ni un parcours navigateur de cette sous-tâche.
La recette interactive relève du
[banc Homeworld commun](../homeworld-v241-recovery-20261204/qa/gallery/result.json).
Les preuves des commits `8b944fe2` et `c33e19e` restent des points de contrôle
historiques ; aucun résultat de build, de déploiement ou de contrôle global de
cette nouvelle passe n’est déduit de ces anciens reçus.

Les autres lacunes artistiques restent celles de la
[continuation](../../dlc/RECOVERY_CONTINUATION_20261204.md#sujets-qui-restent-ouverts)
et du [LOT10](../../dlc/CUSTOMISATION_LOT10_20261204.md). Rendre ces 83 images
accessibles ne résout pas ces sujets distincts.
