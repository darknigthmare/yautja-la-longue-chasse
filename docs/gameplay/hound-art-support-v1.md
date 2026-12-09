# Molosses 2010 et 2018 — identités et poses V1

Le contrat historique ci-dessous est complété par
[le mouvement et les poses V4](hound-motion-v4.md) : distance réellement
parcourue, pistage, alerte, incapacité et inscription du collier par pose.
Le document V4 décrit les comportements actuels qui remplacent l'horloge
de marche et le redimensionnement indépendant décrits ici.

## Arbitrages de catalogue

Le catalogue V56 existant contient dix compagnons originaux et l’identité
`user-preddog-2018`. Ce lot conserve ces onze entrées, leurs noms, images,
références, dimensions et empreintes d’origine. Il ajoute séparément
`tracker-hound-2010`, sous le nom **Tracker — molosse 2010**.

L’ajout décrit un molosse de chasse associé au Tracker de *Predators* (2010),
référencé notamment par le [set licencié Hot Toys distribué par Sideshow](https://www.sideshow.com/collectibles/predator-tracker-hot-toys-901303).
Le nom sert à identifier cette référence. Son acquisition au chenil, ses
statistiques et son aptitude de pisteur relèvent du gameplay de *La Longue Chasse*.

Le chien 2018 conserve `user-preddog-2018` : aucune seconde entrée ne double
l’animal possédé, son lien, ses blessures ou sa mort. Le préfixe d’art
`assassin-hound-2018` est uniquement une famille de nouvelles images liées à
cette identité existante. Les dix originaux conservent leurs dessins.

## Métadonnées issues des fichiers réels

`huntHoundCatalogueV1.ts` contient les identités et descriptions, sans inventer
de dimensions, de bornes alpha ou d’empreintes d’images. La fonction
`huntHoundCatalogueAdditionsV1()` construit l’entrée 2010 depuis l’asset
`tracker-hound-2010-idle-right` du manifeste `huntSupportArtV1.json`.

Elle exige une identité et un chemin concordants, des dimensions positives,
des bornes visibles cohérentes, une orientation native droite et une empreinte
SHA-256 renseignée. Si ces métadonnées manquent ou sont incohérentes, aucune
nouvelle entrée recrutable n’est exposée. La vérification que les octets livrés
correspondent au manifeste appartient à la recette de production des images.

`houndKennelV147.ts` ajoute ces entrées dérivées à son catalogue, sans modifier
le JSON historique V56. L’apparition de la fiche ne valide pas artistiquement
une reproduction 1:1 : les images restent `generated-unvalidated`.

## Poses consommées par le moteur de rendu

Chaque famille utilise les suffixes suivants sous `/assets/hunt-support-v1/` :

| Suffixe | Usage | Condition |
| --- | --- | --- |
| `idle-right` | Repos et repli visuel | Image réellement chargée et conforme à ses dimensions déclarées. |
| `stride-a-right` | Première pose de déplacement | Les deux poses de déplacement doivent être chargées. |
| `stride-b-right` | Seconde pose de déplacement | Les deux poses de déplacement doivent être chargées. |
| `bite-right` | Retour visuel de morsure | Image réellement chargée ; sinon repos. |

Le tableau décrit le contrat attendu. Il ne constitue pas un décompte d’images
déjà générées : le manifeste livré et la disponibilité des images font foi.

`drawHuntHoundV1(context, bank, catalogueId, state)` reçoit les coordonnées des
pieds, la direction, une phase explicite, l’horloge de simulation et, si elle
existe, l’apparence personnalisée de l’animal. Il retourne si un vrai bitmap a
été dessiné. Seules les deux identités nommées ci-dessus reçoivent cet override.

La hauteur de dessin reste **54 pixels de jeu**, comme le portrait natif
existant. La position des pieds reste fixe entre les poses, afin de conserver
l’accord avec le collier à `y - 34`. Le réglage artistique fin de chaque dessin
reste à inspecter à l’échelle réelle.

La marche alterne entre les deux poses réellement livrées. Si l’une manque,
le repos est utilisé. Aucune silhouette géométrique ou déformation d’un dessin
unique ne devient un nouveau sprite. Il s’agit d’une alternance limitée de
deux poses, pas d’une animation complète à nombreuses images.

Les vues sont natives vers la droite. Le déplacement à gauche applique un
miroir d’affichage, explicitement distinct d’un dessin gauche nouvellement
produit. Une pose de mort dédiée n’est pas encore fournie par ce contrat : le
renderer conserve la bascule et la transparence historiques du portrait mort.

Les pigments, marquages et harnais existants passent par `renderAnimalAppearance`
sur chaque nouveau dessin. Les nouveaux sprites ne suppriment donc pas le choix
de personnalisation déjà enregistré. Le traitement conserve le cache existant
et ne modifie pas les images sources.

## Vérification du helper

La suite `tests/hunt-hound-art-v1.test.mjs` utilise des métadonnées et objets image
**synthétiques, identifiés comme tels**. Elle contrôle l’ajout de la seule nouvelle
identité, la conservation de V56, le refus de métadonnées absentes ou invalides,
la sélection de poses, le repli au repos, la hauteur, le miroir déclaré et la
conservation des teintes. Elle n’atteste ni la présence des PNG de production,
ni leur ressemblance visuelle, ni un parcours navigateur.
