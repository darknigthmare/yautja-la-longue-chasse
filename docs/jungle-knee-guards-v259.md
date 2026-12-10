# Genouillères Jungle indépendantes — V259

## Sources et portée

Les deux études archivées sont désormais sélectionnables séparément dans le
brouillon d’apparence. Elles restent des archives raccordées pour le jeu,
distinctes des références officielles du catalogue V181. Aucun fichier source
ni drapeau historique `rigReady` ou `humanArtValidated` n’est réécrit.

| Source | SHA-256 | Dimensions et octets |
| --- | --- | --- |
| `archive-20261204:jungle-knee-guard-left` | `9dc876eeacf9baffb915d6c4af19c338047844890b2c08e1f8ccd576281f83f7` | 1312 × 1199 ; 1 278 207 octets |
| `archive-20261204:jungle-knee-guard-right` | `545bc54300416b211cda128a5c216f512652e9fbb235ac17db37c4bbd6e5fff1` | 1312 × 1199 ; 1 693 284 octets |

Les chemins d’origine restent dans
`/game/imports/archive-recovery-20261204/customisation-lot05/`.
Leur provenance est `archiveRecoveredSprites20261204.json`, sélection
`YAUTJA_CUSTOMISATION_LOT07_20261204.zip`. Les plaques gardent leurs reliefs,
patines et silhouettes interprétés. Elles restent `generated-unvalidated` et
`not-certified-1-to-1`.

## Choix et persistance

`appearance.kneeGuardsV259` contient deux clés facultatives, `back` et `front`,
valant chacune l’identité exacte d’une source. Chaque source peut être choisie
sur chaque genou. « Gauche » et « droite » identifient les études ; « arrière »
et « avant » identifient les côtés stables du squelette. Un changement de
direction reflète l’assemblage sans échanger ces propriétaires.

La commande « Porter la paire Jungle » applique l’étude gauche à l’arrière et
l’étude droite à l’avant. Cette correspondance est une commodité du rig ; elle
ne constitue pas une attestation anatomique ou canonique.

Les commandes sont disponibles dans **Catalogue des pièces** et
**Pièces → Genouillère**. Elles changent le brouillon de la forge ; la
confirmation habituelle conserve son rôle de propriétaire de l’écriture.
Chaque genou peut être changé ou retiré sans affecter l’autre, Boar, les
armes, les déblocages ou les statistiques. Le retrait révèle la pièce de genou
précédente. La sélection suit aussi les tenues, l’affectation par mode et les
codes de partage existants.

Ces deux études conservent leurs couleurs d’origine : aucune carte des trois
zones de pigments n’est inventée. L’atelier l’indique à côté du choix. Les
contrôles de pigments restent utilisables pour les genouillères précédentes
encore portées. Ils sont désactivés pour la pièce genou quand toutes leurs
cibles sont remplacées ; les sélecteurs de genouillères restent actifs. Sur le
natif, seule la plaque avant possédait ces contrôles ; sur le modulaire, les
pièces réellement sélectionnées déterminent les cibles restantes.

Le normaliseur admet uniquement les deux côtés propres à l’objet et les deux
identités connues. Une sauvegarde ancienne ne reçoit aucun champ nouveau. Un
objet vide, une valeur invalide ou une clé héritée n’installe aucune pièce.

## Raccord géométrique

`hunterKneeGuardLayersV259` consomme le frame final posé et retargeté. Les
plaques suivent `legBackLower` et `legFrontLower`. La direction du tibia donne
la rotation ; sa longueur donne une échelle uniforme. Les deux dimensions du
sprite reçoivent la même échelle, sans étirement de l’anatomie ni cisaillement.

Pour les corps modulaires, le raccord utilise le joint retargeté. Pour les six
corps natifs, les pivots osseux historiques sont distincts du centre visuel de
la rotule. Le genou avant réutilise donc les mesures existantes de
`HUNTER_NATIVE_EQUIPMENT_MEASUREMENTS.knee`. Les six points arrière sont des
repères de travail relus sur les `full.webp` **nus** V3 ; ils sont conservés dans
le manifeste V259. Leur rôle est explicite et ils ne déplacent pas les os.

Les sources entières sont rendues. Les bornes d’alpha ≥ 8 servent uniquement à
la mesure d’échelle : 801 × 839 pour la gauche, 878 × 935 pour la droite. Les
455 066 et 590 489 pixels concernés restent présents dans les fichiers.

Les calques sont compatibles avec les adaptateurs Canvas/SVG V258, rôle
`knee`. Le remplacement vise seulement `knee-back` ou `knee-front` sur le
modulaire, et `knee` à l’avant sur le natif. Le natif n’avait pas de plaque
arrière indépendante à masquer. Les profondeurs natives sont 25/42,
au-dessus des couches du tibia correspondant ; les profondeurs modulaires
sont 40/43.

Chaque côté a son propre groupe de disponibilité. Si une source échoue, seule
sa genouillère conserve la pièce précédente ; l’autre genou reste utilisable.
Lorsque l’armure est masquée pour une inspection, le module ne demande ni ne
dessine ses sources. Si la même étude est choisie sur les deux genoux, elle
n’est préchargée qu’une fois.

## Vérification

Commande ciblée :

```sh
node --experimental-strip-types --test tests/hunter-knee-guards-v259.test.mjs
```

Les huit tests couvrent les fichiers originaux, la normalisation hostile et
ancienne, l’indépendance des deux côtés et du plastron, le passage par la vraie
sauvegarde, les tenues et codes de partage, les sources actives, les deux
adaptateurs de dessin et la disponibilité indépendante. La matrice géométrique
couvre 2 848 frames sur les six natifs et les 83 variantes modulaires actuelles,
huit poses, deux orientations et deux échelles, soit 5 696 calques rigides.

Cette preuve de raccord ne certifie pas la perspective artistique de chaque
anatomie. La recette navigateur de V259 contrôle séparément le résultat
visible et les actions de sélection/reprise sur les composants raccordés.

## Relecture culturelle

Référence : les deux études Jungle et leur provenance d’archive. Point de vue :
le chasseur choisit une protection portée. Choix individuel : chaque genou
peut conserver sa plaque précédente ou recevoir une étude. Geste lisible : la
pièce suit la jambe pendant la marche, le bond ou la posture montée.
Conséquence : la personnalisation reste cosmétique ; elle n’invente ni un rite,
ni une armure acquise, ni un bonus de campagne.
