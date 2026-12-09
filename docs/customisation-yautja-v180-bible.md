# Bible V180 — atelier d'identité, morphologie, biomask, cybernétique et inspection dorsale

> **Périmètre :** Yautja — La Longue Chasse / personnalisation du personnage jouable, réutilisable dans Homeworld, chasses, vaisseau et The PIT après vérification de leurs propres contrats.
> **Référence de travail :** branche `feature/yautja-customization-v180-20261129`, 29 novembre 2026.
> **Qualification honnête :** ce document comprend du contenu de référence, des choix de jeu originaux et une liste d'assets **à fabriquer**. L'existence d'un sélecteur ou d'une maquette ne constitue pas un sprite fidèle 1:1.

## 1. Vision

Le chasseur doit être reconnaissable immédiatement **de profil droit, de profil gauche, de dos et sans biomask**. Sa silhouette exprime son ascendance anatomique, son histoire, les blessures surmontées, sa place dans le clan et la manière dont il porte son arsenal. La personnalisation n'est pas une interface de recoloration abstraite : elle correspond aux ateliers Yautja existants (forge, teinturerie, salle de soins, établi du vaisseau), sans faire croire qu'ils modifient librement l'ADN d'un adulte.

**Principe strict :** différencier **reproduction référencée**, **adaptation technique**, **création originale cohérente** et **concept non validé**. Les accessoires dérivés d'une référence peuvent inspirer une forme, mais la mention « 1:1 » est réservée au contrôle visuel explicite de l'image et de ses proportions, en tenant compte de l'œuvre précise.

### Règles de fidélité

- Une **lignée visuelle** (Classic, Super, Feral) n'est pas automatiquement une sous-espèce biologique reconnue. « Ancien », « jeune sang » et « chasseresse » expriment âge et/ou morphologie, pas une race distincte.
- Une silhouette issue d'un film n'est pas interchangeablement applicable à tous les autres Yautja. Ne pas déformer artificiellement une tête Feral en crâne Classic ou attribuer des proportions Super à un guerrier vu plus petit à l'écran.
- Préserver le « visage » alien : quatre mandibules, structure crânienne, insertion des mèches, narines, crocs et yeux. Toute variante originale doit conserver une logique anatomique, pas une face humaine stylisée.
- Les accessoires et tatouages de clan restent culturels, les implants restent médicaux/technologiques ; ne pas utiliser un vocabulaire magique/fantasy hors contexte.
- Un équipement doit pouvoir être porté : baudriers, attaches, points d'ancrage, flexion d'épaule, liberté des mandibules et place du plasmacaster.
- Les pièces canonisées par `HunterLore` conservent leur preset intact. Toute modification marque la combinaison `custom`, sans effacer le preset source ni les matériaux/pigments.

## 2. Morphologie — corps, lignée et constitution indépendants

### Silhouettes déjà disponibles et réutilisées

| Silhouette moteur | Famille référentielle | Statut de l'identité | Corpulences compatibles V180 |
| --- | --- | --- | --- |
| `classic` | Jungle, City, autres Yautja classiques | Famille esthétique référencée | Sec, athlétique, puissant |
| `super` | Super Predators — *Predators* (2010) | Famille distincte d'aspect | Athlétique, puissant, colosse |
| `feral` | Chasseur Feral — *Prey* (2022) | Variante physique filmée | Sec, athlétique, puissant |
| `huntress` | Chasseresses / roster étendu | Catégorie de gabarit du jeu, **pas une race** | Sec, athlétique, puissant |
| `elder` | Anciens, guerriers vétérans | Âge / statut / gabarit | Sec, athlétique, puissant |
| `young` | Jeunes sangs / apprentis | Âge / développement | Sec, athlétique |

**Quatre constitutions de jeu :** `lean` (sec), `balanced` (athlétique), `powerful` (puissant), `colossal` (colosse). Le code de validation refuse les combinaisons non prévues, notamment le jeune colosse ; ce sont des règles de direction artistique de **notre jeu**, pas des lois biologiques canoniques. La silhouette de base existante continue de se dessiner lorsque l'asset d'une nouvelle constitution est absent : ne jamais prétendre qu'une simple entrée de formulaire change réellement la largeur des épaules.

### Production artistique manquante par constitution

Pour chaque couple autorisé, produire un **corps source autonome** (sans masque ni armure), au minimum :
1. Trois silhouettes de validation : avant/3-4 exploratoire, profil et dos, chacune sur la même pose neutre.
2. Calques séparés `head`, `torso`, `pelvis`, `upper-arm`, `lower-arm`, `hand`, `thigh`, `shin`, `foot` des deux côtés ; chaque calque transparent, même origine et pivot.
3. Variante du filet de chasse, peau, ombre/contact, motifs naturels, placement de crocs et des dreadlocks.
4. **Mesures relatives** à définir sur références : hauteur du crâne, écart des épaules, épaisseur du torse, largeur du bassin, longueur des bras/jambes et ampleur des mains. Interdire l'étirement uniforme d'un sprite existant comme preuve 1:1.
5. Réviser l'enveloppe de collision et les ancrages en fonction des dimensions. **Ne pas modifier automatiquement hitboxes, vitesse et portée** : cela change l'équilibrage PvP/The PIT, à traiter séparément.

Le `HunterRigPreview` courant est calibré pour une toile **256 × 384** avec les attaches définies dans `hunterRig.ts`. Les nouvelles planches doivent disposer des mêmes coordonnées logiques, ou fournir des matrices d'adaptation **vérifiées**, jamais des décalages arbitraires. Vérifier les animations `idle/run/jump/fall/climb/extract` dans les deux orientations avant activation gameplay.

### Extensions de silhouettes à étudier (non annoncées comme livrées)

Une seconde passe doit examiner séparément les apparences **Assassin / Upgrade, Spiked, Horned, Alpha, Berserker, Scarface, Bionic, Amengi et quatre-bras**, plus les silhouettes de *Badlands* et *Killer of Killers*. Certaines désignations proviennent d'œuvres ou de catalogues étendus et leur statut canon peut varier. Une morphologie nécessitant **quatre bras** implique un rig et un moveset spécifique : elle ne doit pas être ajoutée comme une simple case `bodyMorphId` d'un rig bipède à deux bras.

**Protocole :** 3 références indépendantes si disponibles (face, profil, dos), référence exacte de l'œuvre/figurine, dimensions, contrôle des couleurs, séparation canon / variation licenciée / original, puis production et QA.

## 3. Personnalisation détaillée du visage

### Expérience demandée

- **Bouton « Examiner le visage sans masque » :** passe l'aperçu en profil et place `maskWorn=false` **sans changer le biomask réellement équipé**. L'utilisateur peut remettre le masque via les contrôles d'aperçu existants.
- **Anatomie crânienne existante :** `reference` et `legacy-clan` (ancien design original) ; conservent la pigmentation et les dreadlocks.
- **Mandibules V180 :** naturelles, balafrées, croc cassé, asymétriques.
- **Yeux V180 :** naturels, opacifiés, paupière cicatricielle.
- **Implants oculaires :** distincts des pigments et du masque, indépendants gauche/droite.
- **À développer :** variation réelle par rendu des quatre mandibules (charnières + positions fermées/ouvertes), crocs par côté, forme des orbites, rides/cicatrices, crête frontale, pigments locaux et marques honorifiques ; la sélection actuelle de ces détails est **data-ready**, pas graphiquement aboutie.

### Calques faciaux et poses

Ordre de base à maintenir : peau tête → détails biologiques (orbite, crocs, mandibules, cicatrices) → implant occlus par le contour de chair → dreadlocks arrière/avant → biomask si porté → viseurs/lasers propres au biomask. Les mouvements des mandibules doivent être indépendants des animations du casque : ouverture, rugissement, respiration, mise/retrait du masque et expression de victoire ; **pas de lèvres humaines**. Variantes différentes pour Feral / Classic / Super si les sources le justifient. Prévoir le masquage d'une branche de dreadlocks par le biomask lorsque le casque recouvre sa base.

### Matrices de validation visage

Tester 6 silhouettes × 2 têtes compatibles actuellement × avec/sans biomask × profils droite/gauche × toutes les modifications faciales effectivement illustrées ; l'ancienne tête du clan reste explicitement originale. Les nouveaux calques ne doivent pas provoquer d'occlusion des yeux, de mandibule traversant le casque, de laser sortant du mauvais point ou de cicatrice flottante.

## 4. Dreadlocks — allonger le catalogue sans perdre la physique V63

**Déjà en production :** 8 styles V3, 7 attaches animées V63, teintes et palettes (V113/V145). Ne pas remplacer ces fichiers par des variantes générées en masse.

**Nouveaux ornements V180 sélectionnables / sauvegardables :**
- `none` : naturel ;
- `bronze-rings` : anneaux de bronze ;
- `bone-bands` : ligatures osseuses ;
- `trophy-ties` : petits trophées et attaches ;
- `clan-wraps` : bandes rituelles du clan.

**Styles originaux à produire :** crâne ras/longues mèches arrière, très courtes, lourdes et épaisses, nombreuses et fines, asymétriques, nœuds partiels, doubles étages, mèche centrale étendue, style vétéran/anneaux dispersés, cérémoniel tressé, arrière relevé pour dégager le backpack et ornementation de trophée. Une variante peut changer la longueur, la densité, le diamètre, la gravité apparente, la position d'insertion ou les bagues, **pas seulement la couleur**.

Prévoir un solveur de mèches compatible avec les huit textures actuelles et, **seulement après ajout des plans** validés, une variante du nombre d'attaches si certaines coiffures l'exigent. Collisions minimales : crâne, cou, épaules, supports du plasmacaster et backpack (ceux-ci ne sont pas encore tous modélisés). Animation d'arrêt, pivot, course et réception ; garder lisibilité au zoom gameplay et éviter les mèches coupées par le cadre arrière.

## 5. Cybernétique Yautja — justification et limites

### Source solide

Le **Bionic Predator** de *Predator: Hunting Grounds* (IllFonic) documente la cybernétique de reconstruction après de graves blessures. La présentation officielle d'IllFonic décrit les prothèses comme un traitement rare, associé à la survie d'un chasseur gravement blessé. Il est **cohérent** de permettre des membres artificiels dans notre univers ; il ne serait **pas fondé** d'affirmer que chaque Yautja installe librement un arsenal d'améliorations de série.

Sources :
- https://predator.illfonic.com/ (rubrique Bionic DLC Pack) ;
- https://store.steampowered.com/app/1996830/Predator_Hunting_Grounds__Bionic_Predator_DLC_Pack/ (IllFonic, 23 août 2022).

### Six emplacements indépendants V180

`leftArm`, `rightArm`, `leftLeg`, `rightLeg`, `leftEye`, `rightEye` (nommer les côtés anatomiques, non ceux vus sur l'écran). Chacun a une option `none`. Bras/jambes : `clan-forged`, `bionic-hunter`, `field-repair`, `relic`. Yeux : `optic-replacement` et `clan-sensor`. Seul **Bionic Predator** justifie directement un chasseur reconstruit dans une œuvre officielle ; la découpe de chaque prothèse, les noms de modèle et les autres finitions sont **des créations de La Longue Chasse**, pas des composants canon attestés.

### Design de chaque prothèse (cahier de production)

- **Ancrage :** articulation dans la continuité du membre et peau cicatrisée au raccord ; gaine et attache au tissu organique.
- **Matériaux :** métal terni/mat, titane fictionnel non nommé, cuir de clan, câblage discret, surface d'usure liée aux combats ; pas d'interface cyberpunk humaine interchangeable.
- **Coexistence :** gauntlet sur avant-bras, wristblades opposées selon l'affectation actuelle V145, armures de bras, plasma power source, cicatrices, pigments.
- **Cinématique :** ouvrir/fermer gauntlet, déployer les lames, recharger plasma, arracher un trophée, attraper une corniche, se relever, taunter.
- **Occlusion :** vue arrière avec charnières et câbles réellement visibles, surface arrière de chaque coude et genou.
- **Limitations :** ne jamais supprimer un membre organique du personnage sans pièce de remplacement réelle ; ne pas recouvrir la main par une simple texture de cuivre.

La maison des soins/atelier peut proposer un **choix cosmétique de prothèse disponible**. Un système futur de blessures, forge, entretien, réparations, coût et quêtes de survivant peut être conçu séparément ; **pas** de statistiques de force/vitesse gratuites, pas d'amputation imposée, et pas d'avantage PvP issu d'un skin.

## 6. Armures, vêtements, parures et ornements

### Couches indépendantes

1. Anatomie + peau/taches/griffures.
2. Filet de chasse et cuirs ; ligatures d'articulation.
3. Sous-harnais (épaules/torse/dos/ceinture).
4. Plaques de poitrine, épaules, avant-bras, hanches, cuisses, genoux, tibias, pieds, et **dorsale séparée**.
5. Gauntlet, wristblades, accessoires/poches, trophées et pièces de clan.
6. Biomask, optiques et laser ; plasmacaster sur support autonome.
7. VFX et usure V172, teintes V113 et V146 par pièce.

Les cinq familles actuellement proposées (`classic`, `city`, `avp`, `super`, `feral`) sont **preservées**. Les dorsales V180 sont `none`, `spine-plates`, `ceremonial`, `reinforced`, `bone`. Les accessoires arrière sont `none`, `field-pack`, `trophy-frame`, `caster-rack`, `survival-pack`. Ces nouvelles options sont enregistrées mais **n'ont pas encore leurs planches officielles**.

### Pièces à créer dans l'atelier

- 8 déclinaisons de protection de poitrine, 8 épaulettes, 6 baudriers/capuchons, 8 cache-bras, 6 ceintures, 8 tassets, 8 genouillères, 8 jambières, 5 guêtres/pieds, 8 capes/cuirs/lanières et 8 pièces dorsales, chaque fois **sujets cohérents** avec morphologie et rôle.
- Petits accessoires distincts : crocs sur tresse, prises accrochées au filet, poches, outils de soin, systèmes de fixation, trousse de terrain, sangles, scapulaires, médaillons de clan, inscriptions traditionnelles du Yautja **documentées ou originales explicitement**.
- Finitions séparées : mat, poli, ancien, usé, réparé, patine, pigments de clan, rivets. Ne pas dessiner des effets incohérents de peinture luminescente partout.
- Les équipements liés au rang s'obtiennent par rites, clan, métier, forge ou récompenses cohérentes ; la liberté esthétique doit rester possible via un **mode aperçus sans préjudice de progression**.

## 7. Le dos, le backpack et le plasmacaster — ne jamais tricher sur l'orientation

### Les trois vues de l'atelier V180

- **Profil droit :** rig V3 existant, vrai rendu modulaire.
- **Profil gauche :** rig V3 en orientation opposée (`facing=-1`), vraie variation de profil, **pas une vue arrière**.
- **Dos · inspection :** schéma 2D technique V180, où la sélection d'armure dorsale, backpack, attache de plasmacaster et prothèses de membres est immédiatement visible. **Cette vue n'est pas un sprite film 1:1** ; elle remplace provisoirement une absence, sans usurper un rendu final.

### Vraie vue de dos à produire

Pour chaque silhouette validée et les corps associés :
1. Peau arrière : omoplates, crête dorsale, cou, dreadlocks vues de dos et lignes d'articulation exactes.
2. Filet de dos et baudrier : devant/derrière séparés, couture et attaches visibles.
3. Plasmacaster : **épaule + support + bras mécaniques + pivot + alimentation éventuelle + canon + bouche** sur pièces indépendantes ; conserver animation de visée et angles des pivots.
4. Dos du biomask (coque, fixations, câbles) et zones dégagées quand il est retiré.
5. Backpack en calques (base, poche, lanières, trophées, protège-câbles) ; positions compatibles avec les dreadlocks et le caster.
6. Armure dorsale, ombre de contact, plaques et légères oscillations d'équipement.
7. Quatre membres y compris prothèses arrière ; articulation du genou/coude.
8. Animation de rotation/pivot par images intermédiaires spécifiques si l'on veut passer du profil au dos de manière fluide. **Ne pas simuler un dos en `scaleX(-1)`**.

**Profils d'occlusion attendus :**
- Dreadlocks passent derrière les plaques d'épaule ou devant elles selon mouvement et angle ;
- bretelles recouvrent l'armure arrière mais pas le bras de fixation du canon ;
- caster à l'épaule n'est jamais caché entièrement par le paquetage ;
- un râtelier de trophées ne perce pas le torse ;
- en recul de visée, canon et support restent mécaniquement raccordés ;
- pack et cape ne coupent pas les segments de jambe lors de course/accroupissement.

### Tests indispensables du backpack

Sans pack / pack simple / râtelier / grande trousse × avec/sans plasmacaster × biomask on/off × les six silhouettes × normal/puissant lorsque l'art est prête ; examiner simultanément les zones d'attache de chaque équipement. Les packs doivent avoir une **zone de collision/occlusion cosmétique**, mais ne doivent pas agrandir automatiquement la hitbox de combat.

## 8. Architecture de données, sauvegarde, gameplay et partage

### Source de vérité du jeu

- `app/game/types.ts` : `HunterAppearance` avec champs V180 **facultatifs**.
- `app/game/hunterCustomizationV180.ts` : catalogue, couples silhouette/constitution, validation des valeurs et nettoyage des inconnus.
- `app/game/save.ts` : `normalizeHunterExtrasV180` injecté dans `normalizeAppearance` ; ancien save sans V180 conservé, même preset, même apparence.
- `app/game/hunterLookAppearance.ts` : choix `custom` et conversion sans écraser V113/V146, nettoyage du build devenu illégal après changement de morphologie.
- `app/game/HunterLookBasics.tsx` : sélection des propriétés ; déclenchement de l'inspection faciale/dorsale.
- `app/game/HunterRearInspectionV180.tsx` : uniquement la **maquette technique** du dos, séparée du rig.
- `app/game/GameClient.tsx` : trois boutons de vue ; `previewMaskWorn` reste un état d'inspection non permanent.
- `HunterRigPreview`, `HomeworldModularHunter`, `HuntCanvas` et The PIT : leurs *vrais* assets V180 devront être intégrés plus tard, après la production des couches et régression.

### Exemples JSON de champs V180

```json
{
  "presetId": "custom",
  "bodyMorphId": "classic",
  "bodyBuildIdV180": "powerful",
  "dreadAdornmentIdV180": "bronze-rings",
  "faceMandiblesIdV180": "broken-tusk",
  "faceEyesIdV180": "scarred",
  "backpackIdV180": "field-pack",
  "backArmorIdV180": "spine-plates",
  "cyberneticsV180": {
    "leftArm": "bionic-hunter",
    "rightEye": "optic-replacement"
  }
}
```

- Absence de `bodyBuildIdV180` = aspect actuel ; l'interface présente « Athlétique » mais **aucun changement visuel n'est imposé**.
- Absence d'un élément `cyberneticsV180` = membre/œil naturel.
- Valeurs invalides et inconnues supprimées au chargement. Aucune valeur V180 ne doit provoquer de chemin d'image inexistant en production.
- Conserver `customizationV146` (tenues et codes de partage) ; la normalisation du champ `appearance` reste unique.
- Le preset `jungle-hunter`, `wolf`, etc. n'est plus affiché comme reproduction 1:1 dès que son assemblage a été modifié.
- Une **vue d'aperçu** (`previewViewV180`) et l'état temporaire `maskWorn` ne doivent pas être sauvegardés dans `HunterAppearance`.

### Règles de gameplay

Les constitutions, prothèses et packs ajoutés sont **cosmétiques tant que les animations, hitboxes, portées et règles de poids ne sont pas mises à jour et validées**. En PvP/The PIT, le personnage reste lisible à taille de combat, avec aucun avantage d'occlusion, pas d'arme masquée par un backpack et pas de gain gratuit en portée. Ajouter des effets fonctionnels plus tard nécessite un travail explicite de gameplay, ressources et QA.

## 9. Arborescence d'art cible — pas encore présente

Chemins **prévisionnels** (ne pas faire croire qu'ils existent dans le dépôt) :

```text
art-source/v180/hunter-customization/
  references/<oeuvre>/<personnage>/<front|side|rear>/
  anatomy/<lineage>/<build>/<front|side|rear>/
  face/<lineage>/<mandibles|eyes|tusks|scars>/
  dreads/<style>/<rear|side|ornaments>/
  prosthetics/<arm|leg|eye>/<variant>/<left|right>/
  armor/<style>/<piece>/<front|rear>/
  backpacks/<variant>/<straps|frame|pack|trophies>/
  caster/<mount|upper-arm|lower-arm|yoke|cannon|barrel|muzzle>/<view>/
  qa/<manifest|contact-sheets|diffs|screenshots>/
public/game/assets/v180/actors/yautja/hunter/
  anatomy/ ... fichiers validés seulement ...
  face/ ... fichiers validés seulement ...
  dreads/ ... fichiers validés seulement ...
  armor/ ... fichiers validés seulement ...
  cybernetics/ ... fichiers validés seulement ...
  back/ ... fichiers validés seulement ...
```

Convention source : nom de l'œuvre, personnage, vue, pose, version, créateur/copyright/crédit, lien de référence, catégorie `source=canon|licence|original|concept`, dimensions, alpha, pivot, masque de collision, statut `planned|generated|integrated|tech-tested|art-reviewed`. **Ne jamais compter un PNG de référence ou une maquette SVG comme un sprite de production.**

### Registre de production V180

Le fichier [`customisation-yautja-v180-art-backlog.csv`](customisation-yautja-v180-art-backlog.csv) recense **540 unités planifiées**, avec silhouette, corpulence, vue, segment du corps, variante, état et points de contrôle. **Toutes sont marquées `planned`**, y compris les calques de dos : ce registre ne comptabilise aucune livraison de nouveau sprite. Il sert de base aux lots de génération, aux vérifications de références et aux prochaines PR.

## 10. Suivi par jalon et exigences d'acceptation

| Lot | Définition de « terminé » | État initial V180 |
| --- | --- | --- |
| C1 Catalogue de corpulences | ID/compatibilité et normalisation pour 6 morphologies | **Codé, revue des tests à faire** |
| C2 Sauvegardes | anciennes parties, modifications, annulation, tenues V146, import | **Codé, revue des tests à faire** |
| C3 Atelier | contrôles sélectionnables, état temporaire du biomask et profils | **Codé, revue navigateur à faire** |
| C4 Vue arrière technique | pack, dorsale, caster et prothèses identifiables | **Schéma codé, revue navigateur à faire** |
| C5 Vraie vue arrière 1:1 | vrais calques arrière référencés, pivots, animations et occlusions | **À produire** |
| C6 Variantes anatomiques 1:1 | corps différents pour chaque build activé | **À produire** |
| C7 Prothèses 1:1 | chaque bras/jambe/œil, peau et armure compatibles | **À produire** |
| C8 Visages 1:1 | mandibules/crocs/cicatrices/yeux réellement illustrés | **À produire** |
| C9 Dreadlocks additionnelles | 8 styles existants préservés, nouveaux styles+ornements dessinés | **Ornements en données, art à produire** |
| C10 Armures/dorsales 1:1 | chaque pièce, trois vues + séquences de pose | **Données, art à produire** |
| C11 Gameplay | rigs, collisions, PvP, Homeworld, chasse, Pit | **Non intégré** |
| C12 QA final | test/save/import/preview visuel par asset, régression anciens presets | **À faire** |

**Vérifications ciblées à lancer dès que le dépôt est disponible en environnement de build :**
`node --experimental-strip-types --test tests/hunter-customization-v180.test.mjs`,
`node --experimental-strip-types --test tests/hunter-look-basics.test.mjs`,
`npm run typecheck`, `npm run lint`, `npm run build`.
Le test source ou le chargement d'un PNG **ne prouve pas** l'aspect dans un navigateur. Ajouter au moins des captures à 390 px de large et en plein écran des quatre vues/masque/équipement avant fusion.

### Protocole artist review 1:1

Pour chaque asset : (1) au moins une référence claire avec nom d'œuvre et capture ; (2) intégrité, alpha, framing, pivot, séparation des pièces ; (3) face/profil/dos ; (4) tonalités, marques et cicatrices ; (5) armure/cyber et cinématique associés ; (6) tests en scène du jeu ; (7) revue humaine. Un asset généré mais non contrôlé = `generated`, **jamais `validated`**.

## 11. Travail à poursuivre dans le projet

1. Générer **les véritables sprites arrière et silhouettes de corpulence**, avec sources de référence et vues opposées ; déposer les fichiers individuellement pour ne pas dépasser les limites de lot et vérifier leur intégration avant d'en annoncer la disponibilité.
2. Générer les **prothèses Yautja** par membre et implants optiques, avec joints et masques de peau ; séparer le canon, le support, l'alimentation et les pièces mobiles.
3. Dessiner les **visages sans masque** (mandibules, crocs, orbites, cicatrices) et les nouveaux dreadlocks, ornements, coiffures, armures et backpacks.
4. Raccorder `HunterRigPreview`, Homeworld, chasse et The PIT à des **ressources validées**. Les sprites arrière ne peuvent pas être substitués par ceux de profil.
5. Faire les passes de gameplay/sauvegarde/rendu et valider la compatibilité des anciennes tenues et du système d'armes.

**Niveau de livraison de cette PR :** architecture de choix, première interface et vue technique ; **pas** livraison des assets arrière 1:1 ni des nouvelles animations.


## V181 — sources officielles et variante de chaque partie

Suite à l'extension de la personnalisation, [la bible V181](customisation-yautja-v181-references.md) et son [registre CSV de 235 fiches](customisation-yautja-v181-source-inventory.csv) consolident les variantes de films, jeux PHG/AVP et figurines NECA par pièce du chasseur. **21 modules** réemploient des fichiers déjà présents, **15 matières V127/V129/V131/V132** réutilisent des études déjà installées avec restriction Alpha/Samurai, **13 teintes** utilisent une approximation de palette, et **186 formes** sont conservées en référence seule dans l'atelier. Le backlog d'art V180 et le registre V181 se recouvrent ; **ne pas additionner leurs compteurs comme des sprites uniques terminés**.


## V182 — dossiers de pièces interchangeables issus des sources fabricant

La [bible V182](customisation-yautja-v182-manufacturer-references.md) et son [lot delta de 67 références](customisation-yautja-v182-new-variants.csv) ajoutent les plaques d'expression de Kwei/Dek, le cyborg Stone Heart, le double gauntlet Viper, les tentacules Clan Leader, les variantes Kenner, le masque de précommande Serpent AVP 2010 et des armes PHG. Les fiches sont **enregistrables** dans 17 nouveaux slots, pas encore des PNG 1:1. **Total courant du catalogue : 302 références, 33 slots, 44 sources**, dont **253 sans art spécifique**. Le backlog de 540 unités V180 recoupe ces fiches : ne pas additionner les nombres comme des sprites distincts.


## V183 — accessoires source fabricant et 14 assemblages sauvegardables

La [bible V183](customisation-yautja-v183-official-assemblies.md) ajoute 48 références NECA (Ahab, City Hunter, Fugitive Lab Escape, Assassin, Emissaries 1/2 et Sinestro Corps crossover), puis **14 ensembles** de références enregistrables dans une seule sauvegarde de tenue. Les montages de tentacules Clan Leader sur épaules/poignets sont exclusifs pour éviter une duplication physique. L'atelier source affiche séparément les continuités *film, scènes coupées, comics et crossover*. Le [registre central](customisation-yautja-v181-source-inventory.csv) couvre désormais 350 fiches, dont 301 sans sprite dédié ; le [delta V183](customisation-yautja-v183-new-variants.csv) documente 48 nouveaux éléments. Le backlog V180 historique des 540 unités de production ne s'ajoute pas directement aux fiches V183 sans dédoublonnage.


## V184 — manques IllFonic vérifiés (mise à jour du catalogue)

La [bible V184](customisation-yautja-v184-official-gaps.md) et son [delta de 12 références](customisation-yautja-v184-confirmed-gaps.csv) ajoutent **Abyss, Cyclone et Vapor**, les trois trophées PHG **Prehistoric Mace**, **Prehistoric Knife**, **Alien Hunter’s Trophy**, puis les états/éléments du kit **Feral PHG 3.00** (Crossbolt Gun, projectile Crossbolt Arrow, bouclier gauche replié/déployé, support et lance asymétrique). Les références ne constituent pas des sprites fabriqués. L'inventaire consolidé contient **362 entrées, 34 slots, 54 URL et 313 références sans art spécifique** ; **16 ensembles** de références peuvent être enregistrés. La vue technique de dos respecte désormais l'ancrage **gauche** du bouclier Feral, sans inventer le côté du bouclier des autres personnages.


## V185 — profils morphologiques NECA, sans races fictives

Voir la [bible V185](customisation-yautja-v185-neca-morphologie.md) : **17 profils source-bound** dont Spiked Tail, Hornhead, Alpha, Feral, Stalker, Ghost, Nightstorm, Clan Leader, Viper, Bionic et Stone Heart. Chaque profil conserve un proxy de silhouette V3 et ses différences anatomiques documentées ; la tresse-masse Spiked Tail n'est **pas une queue biologique** et l'armure Alpha issue des Amengi ne fait pas de lui une autre espèce. Le [delta de 37 pièces](customisation-yautja-v185-morphology-parts.csv) et les [228 tâches de calques à 4 vues](customisation-yautja-v185-art-angle-backlog.csv) sont **en attente d'illustration et validation**. Le [registre actuel](customisation-yautja-v181-source-inventory.csv) recense **399 fiches**, dont **350 sans sprite dédié**, sur 34 slots et 61 URL distinctes.

## V186 — nouvelles figurines à ne pas transformer en espèces

[Suite V186](customisation-yautja-v186-anatomie-qa.md) : Wasp (fan-film repris par NECA) et Armored Lost (nouvelle armure d'un membre de la Lost Tribe). Avec **19 profils de morphologie**, **406 références de pièces** et **260 tâches d'angles**, aucune de ces nouveautés ne représente un corps 1:1 terminé. Un commutateur de comparaison des corpulences utilise une légère échelle des cutouts V3 existants, sans toucher aux hitboxes ni aux sprites sauvegardés.

## V187 — vues en jeu, interchangeabilité et parité PHG

La [bible V187](customisation-yautja-v187-vues-interchangeabilite.md) fixe **12 vues canoniques** (profils, face, dos réel, trois-quarts avant/arrière, dessus RTS, plongée 2.5D du vaisseau, portraits et gros plans), le **contrat d'interchangeabilité** de chaque pièce (arborescence, manifeste `piece.json`, calques `far/base/near/fx/shadow`, masque de zones RGBA primary/secondary/accent/emissive), l'**ordre des calques par vue** et une **matrice 26 familles V177 × vues** avec les pièces asymétriques G/D. Le suivi est dans [`Yautja_PHG_Personnalisation_Audit_Production_V138.xlsx`](production/Yautja_PHG_Personnalisation_Audit_Production_V138.xlsx). Aucun sprite n'est livré par ce lot.

## V188 — pièces composées et recheck PHG

La [bible V188](customisation-yautja-v188-pieces-composees.md) découpe le plasmacaster (socle, 1–3 articulations, 1–4 segments de canon), les wristblades (boîtier + 1–4 lames animées), le backpack ouvrable et son matériel, les accroches conditionnelles du biomask, l'équipement de ceinture, le tri-laser coloré et les couleurs séparées des dreads et de leurs ornements. Elle contient aussi le recheck du contenu PHG (manques : teintes d'armure et d'arme par DLC, trophées animaux).

## V189 — relevé PHG et contenu hors PHG

La [bible V189](customisation-yautja-v189-hors-phg-paliers.md) ajoute 10 cosmétiques PHG sourcés manquants (teintes Crimson, Sage, Platinum, Golden, shader Obsidian, crânes de lynx, coyote et loup) et 55 personnages hors PHG classés en trois paliers : films, jeux vidéo, comics et figurines NECA/Kenner.

## V190 — Lot 1 films pièce par pièce

La [bible V190](customisation-yautja-v190-films-pieces.md) croise les 35 Yautja des 9 films (principaux, secondaires et tertiaires) avec les 26 familles et liste 64 armes et 38 figurines de référence. 155 cases sont documentées par source ; le reste est à relever sur images ou figurines.

## V191 — Lot 2a jeux vidéo d'avant 2000

La [bible V191](customisation-yautja-v191-jeux-avant-2000.md) couvre les 10 jeux Predator/AvP sortis avant 2000 (15 Yautja, dont 6 jouables), avec pièces, armes, palettes régionales et figurines NECA Arcade.

## V192–V193 — Lot 2b jeux 2000–2009 et relevé par figurines

La [bible V192–V193](customisation-yautja-v192-jeux-2000-2009-et-releve.md) couvre 8 jeux (20 Yautja/unités, dont les 6 costumes officiels de Scarface) et ajoute un relevé des cases à vérifier à partir des fiches produits NECA.

## V194 — Recheck jeux et lot 2c (2010 → aujourd'hui)

La [bible V194](customisation-yautja-v194-recheck-et-jeux-2010.md) ajoute les 4 classes multijoueur d'AvP2, 8 jeux oubliés (mobiles, annulés, web) et couvre les jeux de 2010 à aujourd'hui hors PHG (AvP 2010 et ses 8 skins, Predators mobile, AvP Evolution, CoD, MKX, Wildlands, Fortnite).

## V195 — Lot 3 figurines et comics

La [bible V195](customisation-yautja-v195-figurines-comics.md) recense les figurines NECA (séries 1–18, Ultimates, AVPR, 1/4), la gamme Kenner et 28 comics ; 63 figurines renvoient à des personnages déjà inventoriés, 40 personnages nouveaux sont déclinés sur les 26 familles.

## V196 — Vérifications, comics, autres fabricants et forge

La [bible V196](customisation-yautja-v196-verifications-comics-fabricants-forge.md) réduit les figurines à vérifier de 15 à 2, relève 48 Yautja de comics, ajoute 52 références Hot Toys, Hiya, McFarlane, Prime 1 et Sideshow, et branche les pièces composées V188 dans la sauvegarde et la forge.

## V197 — Vérification, verrous, comics, designs abandonnés

La [bible V197](customisation-yautja-v197-verification-comics-concepts.md) consigne la vérification technique (tsc, build, tests, navigateur), les verrous de la forge liés à la progression, le recheck films/jeux, 46 Yautja de comics pièce par pièce, 14 designs abandonnés et 8 concepts de fans (inspiration uniquement).

## V198 — Comics relus et établi diégétique

La [bible V198](customisation-yautja-v198-comics-relus-etabli-diegetique.md) consigne la relecture des comics (190 cases documentées) et la refonte de l'atelier en « Établi du clan » à tiroirs, bulles d'aide et sous-sections.

## V199 — Lexique lore, clan d’origine et points restants

La [bible V199](customisation-yautja-v199-lore-clan-points-restants.md) consigne le lexique lore, le clan d’origine (plaque/bandeau de crête), la vérification des 12 entrées V189, les catégories PHG hors corps et l’état des tâches artistiques.

## V249 — atelier partagé et profils de films

La [suite V249](customisation-yautja-v249-atelier-et-morphologies.md) rassemble les fonctions déjà disponibles dans le brouillon de la forge, complète les réglages des pièces composées et ajoute City Hunter, Falconer, Tracker et Assassin/Upgrade comme profils source distincts. Elle conserve les six corps et les identifiants de sauvegarde existants. Le [relevé des 34 catégories](customisation-yautja-v249-coverage.csv) distingue références, modules réutilisés, teintes, études fixes et liaisons artistiques manquantes ; il ne déclare pas les profils ou les 406 références certifiés 1:1.
