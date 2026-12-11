# Reprise des équipements modulaires — V258

## Périmètre et état

La reprise du 10 décembre 2026 repart du main V253. Les sources conservées de
Boar, Jungle Hunter, City Hunter, Feral et Lasershot sont raccordées au brouillon
d’apparence existant. Les sources historiques, les objets acquis, les bonus, les
armes portées et les statistiques ne sont pas modifiés par un choix d’apparence.

Le statut artistique reste `generated-unvalidated` et
`not-certified-1-to-1`. Un raccord testé sur un squelette ne certifie pas les
surfaces cachées, les détails canoniques ni le résultat artistique sur chaque
anatomie. Le manifeste d’archive garde notamment ses drapeaux `rigReady: false`
et `humanArtValidated: false` : l’adaptateur V258 est documenté séparément.

| Source officielle existante | Raccord V258 | Propriétaire de la sélection |
| --- | --- | --- |
| Boar, plastron amovible NECA | Plaque rigide sur le torse, natif ou modulaire | `officialSelectionsV181.armure-piece` |
| Jungle Hunter, brassard ouvrant | Coque, intérieur de capot et extérieur isolé de la vue fermée | `officialSelectionsV181.gauntlet` |
| City Hunter, brassard ouvrant | Coque et intérieur conservés, extérieur indépendant reconstruit | `officialSelectionsV181.gauntlet` |
| Feral, bouclier replié | Pont de provenance vers l’état replié du modèle existant | `producedArsenalSelections.wrist-shield` |
| Feral, bouclier déployé | Pont de provenance vers l’état déployé du même modèle | `producedArsenalSelections.wrist-shield` |
| Lasershot, griffes amovibles | Main mécanique existante, neuf pièces articulées, raccord au vrai poignet | `producedArsenalSelections.wristblades` |
| Feral, dispositif médical | Outil pendant le véritable soin, raccordé par `feralMedicompV258.ts` | `officialSelectionsV181.gadget` |

Le retrait d’une plaque ou de l’apparence de brassard révèle le choix modulaire
précédent. Le catalogue ne crée ni une arme à partir de la plaque Boar ni un
objet d’inventaire à partir d’un brassard cosmétique. Le soin Feral reste régi
par le traitement existant.

## Sources et provenance

`app/game/data/officialEquipmentV258.json` contient les identités exactes, tailles,
SHA-256, tailles en octets, polygones de séparation, points de raccord et limites.
Le module ne remplace jamais une source par un simple rapprochement de noms.

- Boar : `archive-20261204:boar-removable-chest-armor-neca`, conservé dans
  `/game/imports/archive-recovery-20261204/customisation-lot05/boar-removable-chest-armor-neca.png`.
  Les deux lobes pectoraux et le prolongement inférieur asymétrique sont conservés.
  Le col noir reste opaque, conformément aux pixels de la source.
- Jungle : `jungle-wrist-computer-open-r2` est le master de la coque et de
  l’intérieur. Seule la plaque extérieure de `jungle-wrist-computer-closed-r2`
  est isolée et recalée ; la coque de cette autre projection n’est pas superposée.
- City : `city-wrist-computer-open` reste le master de la coque, des charnières
  et de l’intérieur. `city-computer-lid-exterior-v258` est une création distincte
  par `image_gen` le 10 décembre 2026, à partir de ce master. Le résultat natif
  1048 × 1501 est copié sans transformation raster dans
  `/assets/official-equipment-v258/city-computer-lid-exterior.png`.
  Son SHA-256 est
  `c5d35fb01ce98622db67153089bc766db81ecae0c19b3f4c41144b03fc9edc23`.
  Le prompt, résumé dans le manifeste, demande un capot bronze patiné isolé,
  transparent, charnières à gauche, sans coque ni écran ni gravure ajoutée.
  Il s’agit d’une reconstruction originale de la face cachée, sans certification
  1:1. L’alpha inférieur à 8 n’est pas utilisé pour mesurer la silhouette. Le clip
  de rendu exclut les charnières reconstruites ; les charnières du master restent
  propriétaires du raccord.

`app/game/data/officialEquipmentArsenalLinksV258.json` garde les trois ponts
vers les modèles existants. Pour Feral, les fichiers historiques et les fichiers
de rendu sont strictement identiques en octets, même si leurs identifiants sont
différents. Les deux états choisissent un seul modèle, sans dupliquer l’inventaire
ni imposer une pose à la simulation.

Lasershot utilise une adaptation documentée, pas une égalité de fichiers.
`production/modular-weapons-20261207/root-generated.json` identifie explicitement
`lasershot-detachable-claw-neca` comme entrée de génération de
`lasershot-cyber-claw`. Le tenon de figurine a été remplacé par un raccord
mécanique. Les quatre doigts visibles, les neuf pièces et leurs articulations
restent ceux du modèle déjà produit. Les identifiants de référence des manifestes
originaux ne sont pas réécrits pour masquer cette différence.

## Contrats de rendu

### Plaque et brassards

`hunterOfficialEquipmentLayersV258` reçoit le **frame final retargeté** du corps.
La plaque utilise les épaules et le torse de ce frame. Le brassard utilise
l’axe coude–poignet de l’avant-bras avant. Les matrices de corps ne sont jamais
modifiées et chaque source rigide garde une échelle uniforme.

Le capot se rabat autour de sa charnière mesurée. Les deux points de l’axe restent
invariants pour toute valeur d’ouverture, y compris au passage de profil. La
coque reste toujours le même master. La face extérieure indépendante apparaît
du côté fermé, l’intérieur du côté ouvert.

L’apparence Jungle requiert le brassard V134 `jungle-hunter` **réellement équipé**.
L’apparence City requiert `city-hunter`. Une sélection City sauvegardée ne masque
pas le Jungle d’un personnage qui ne possède pas encore City. Le propriétaire
du brassard de campagne conserve les conditions de déblocage. Un bouclier ou une
arme qui occupe ce poignet peut également bloquer le calque cosmétique.

API du module :

- `hunterOfficialEquipmentV258(referenceId)` : fiche exacte ou `null`.
- `selectHunterOfficialEquipmentV258` / `clearHunterOfficialEquipmentV258` :
  modifications immuables de l’apparence existante.
- `hunterOfficialEquipmentAssetsV258` : sources sélectionnées, filtrées par le
  contexte réellement actif lorsqu’il est fourni.
- `hunterOfficialEquipmentLayersV258(appearance, frame, context)` : calques et
  listes `replacesUserSlots` / `replacesNativeSlots`.
- `officialEquipmentImageReadyV258` : décodage et dimensions attendues.
- `drawHunterOfficialEquipmentLayerV258` et `OfficialEquipmentLayersV258` :
  mêmes matrices, mêmes clips dans Canvas et SVG.

Le propriétaire de la scène vérifie la disponibilité de toutes les sources avant
de masquer les pièces précédentes. Pendant un échec ou un chargement incomplet,
le personnage conserve ses anciennes pièces. Le contrôle de reprise recharge les
sources et restaure le montage seulement après décodage. Le Canvas conserve
l’alpha de camouflage déjà appliqué par l’acteur et restaure son contexte même
si `drawImage` échoue.

Le préchargement emploie les mêmes conditions d’activité que le rendu. Un choix
City sauvegardé mais inactif lorsque Jungle est équipé ne demande aucune source
City et ne peut pas bloquer le plastron Boar actif. Le propriétaire du poignet
est partagé entre les scènes, y compris lorsqu’un bouclier occupe cet emplacement.

Le DOM arrondit les profondeurs de ces calques vers l’entier supérieur, car
`z-index` n’accepte pas les valeurs fractionnaires. La première revue visuelle
a révélé que `47.1`/`48.1` étaient ignorés par CSS et laissaient la coque derrière
l’avant-bras. La correction conserve les profondeurs fines de tri du Canvas et
place les deux faces du capot dans l’ordre réel du DOM, sous les mains rendues
ensuite. La recette vérifie aussi la valeur de `z-index` interprétée par Chromium.

### Main Lasershot

La composition est :

```text
relativeBoneMatrix(frame, bind, "handBack")
  × hunterLasershotRegistrationV258(visual, frame)
  × producedArsenalRigPlacement(visual).sourceToRig
  × articulation existante de chaque pièce
```

Le pixel de raccord `(520, 1155)` arrive exactement à l’origine du `handBack`
résolu. Les doigts, dirigés vers le haut dans la source, prolongent l’axe
coude–poignet. La rotation propre de l’ancienne main est compensée afin de ne pas
tordre ce raccord. L’échelle reste `72 / 1189`, multipliée seulement par
l’échelle globale du personnage. Aucun segment anatomique n’est allongé.

`hunterLasershotVisualV258` vérifie l’identité, le SHA-256, le chemin, les dimensions
et le pivot. `hunterLasershotAssetsV258` expose le master et les neuf fichiers de
pièces. `hunterLasershotImagesReadyV258` peut vérifier toutes les pièces ou le
master seul pour un rendu de secours statique. Le rendu réellement actif décide
ensuite de masquer `hand-back` et `glove-back` ; un simple boîtier de lames ne
suffit pas à établir qu’une main est remplacée.

Dans le DOM, la main entière possède un groupe de profondeur `31`. Ses neuf
pièces gardent leurs profondeurs relatives entières à l’intérieur de ce groupe ;
le navigateur ne rejette plus de profondeur fractionnaire. La recette vérifie
le groupe et les neuf conteneurs de placement réellement peints.

## Couverture recalculée

`hunterCustomizationCoverageTotalsV258()` additionne les lignes dédupliquées du
catalogue officiel. La reprise n’ajoute pas de fausse référence canonique pour
faire monter un compteur.

| Indicateur | Valeur V258 |
| --- | ---: |
| Références officielles recensées | 406 |
| Références reliées à un modèle d’arsenal | 47 |
| Références reliées à une pièce modulaire | 6 |
| Références reliées à un accessoire porté ou à un outil de soin | 5 |
| Références réutilisant un module local | 72 |
| Références encore seules | 248 |
| Parmi elles, études visuelles fixes disponibles | 5 |
| Références sans art relié ni étude déclarée | 243 |

Le dernier nombre exprime la couverture de ce catalogue, pas une preuve
d’absence d’illustration dans toute autre archive du projet.

## Reliquat explicite : genouillères Jungle

Les deux images existent et restent conservées sans devenir artificiellement
des pièces équipables. Elles n’ont pas de fiche dédiée parmi les 406 références
officielles et ne sont pas raccordées dans ce lot. La reprise coordonnée V258
n’ajoute pas de champ de sauvegarde pour elles.

| Identité d’archive | Fichier conservé | SHA-256 |
| --- | --- | --- |
| `archive-20261204:jungle-knee-guard-left` | `/game/imports/archive-recovery-20261204/customisation-lot05/jungle-knee-guard-left.png` | `9dc876eeacf9baffb915d6c4af19c338047844890b2c08e1f8ccd576281f83f7` |
| `archive-20261204:jungle-knee-guard-right` | `/game/imports/archive-recovery-20261204/customisation-lot05/jungle-knee-guard-right.png` | `545bc54300416b211cda128a5c216f512652e9fbb235ac17db37c4bbd6e5fff1` |

Les deux sources ont une taille de 1312 × 1199. Leur orientation, leur échelle
sur le genou, leur propriétaire persistant et la commande de sélection restent
à raccorder avant de les annoncer portables sur les corps natifs et modulaires.

## Vérification reproductible

```sh
node --test tests/official-equipment-v258.test.mjs tests/hunter-official-arsenal-v251.test.mjs tests/hunter-customization-v249.test.mjs
node scripts/qa-official-equipment-v258.mjs
```

Les tests de domaine vérifient les SHA-256, la conservation de tous les pixels
sources d’alpha au moins 128 par l’union coque–capot, la sauvegarde, les gates de
brassard, les clips, le camouflage et la restauration du contexte. Ils couvrent
7 056 montages de sources sur les anatomies/poses/directions/échelles actuelles et
672 raccords de main Lasershot, sans mutation du squelette. Les tests historiques
restent séparés des trois ponts de provenance ajoutés.

La recette DOM utilise réellement `HunterRigPreview`, les fichiers originaux,
un corps natif et Spiked Tail. Elle compare l’avant-choix, l’état fermé/replié
et l’état ouvert/déployé ; elle impose un vrai refus HTTP de la face extérieure
City puis actionne la reprise. Le reçu contient les empreintes des modules
chargés, les empreintes des sources servies, les sélections et les captures.
Un changement de module pendant la recette reste signalé dans `changedSources`.
La recette ne constitue ni une campagne jouée entièrement ni une validation
artistique humaine.

### Résultat enregistré le 10 décembre 2026

- Suite de domaine et régressions : **27 tests sur 27 réussis**. Après correction
  du `z-index`, les 11 tests ciblés d’équipement ont de nouveau réussi.
- Recette DOM finale : **9 scénarios sur 9 réussis**, 9 captures, 96 sources
  servies, aucune erreur JavaScript, aucune ressource manquante inattendue,
  aucun changement de module pendant le reçu (`changedSources: []`).
- Les captures Boar, Jungle, City, Lasershot, Feral et la reprise City ont été
  inspectées. Les brassards remplacent visuellement la pièce précédente sur le
  natif et Spiked Tail ; le capot ouvert expose son intérieur ; le choix City
  reste invisible lorsque Jungle est réellement équipé. Une erreur HTTP 503
  laisse la pièce précédente visible, puis la commande de reprise restaure les
  calques sélectionnés.
- Le scénario supplémentaire garde Boar actif et City sélectionné mais inactif,
  avec le point d’accès City indisponible : les quatre aperçus sélectionnés
  affichent Boar, conservent le brassard réellement porté et ne demandent aucune
  source City. Les sélections sauvegardées sont inchangées.
- Les quatre aperçus Lasershot possèdent chacun un groupe CSS `31` et neuf
  profondeurs de pièces valides : `0, 0, 1, 1, 1, 1, 1, 1, 1`.
- Lint des sept modules/composants modifiés : zéro erreur. Le catalogue conserve
  un avertissement antérieur concernant son image de backpack en élément `img`.

Reçu final :
`production/freeroam-continuation-v258/official-equipment/latest-report.json`.
Captures et reçu figé :
`production/freeroam-continuation-v258/official-equipment/attempts/2026-12-10T08-29-12-705Z/`.

Le premier reçu, conservé dans `attempts/2026-12-10T08-20-29-115Z/`, termine en
échec de recette : un sélecteur `nth(2)` n’existait plus après la disparition des
premiers boutons de reprise. Ce problème de scénario a été corrigé en actionnant
le premier bouton encore présent. Les sept scénarios déjà exécutés avant ce
timeout avaient passé. Ce premier essai a aussi servi à repérer et corriger le
défaut visuel de profondeur CSS ; seul le reçu final représente le montage corrigé.

Un autre passage intermédiaire a corrigé l’observateur de profondeur Lasershot :
la profondeur appartient au conteneur de placement, pas à l’image interne dont
la valeur `auto` est normale. Le reçu final ci-dessus vérifie les vrais
conteneurs et inclut le cas d’indépendance des sources actives/inactives.
