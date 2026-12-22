# Bible V187 — vues en jeu, interchangeabilité des pièces et parité PHG

> **Périmètre :** Yautja — La Longue Chasse, personnalisation du chasseur jouable. Ce document **complète** la [bible V180](customisation-yautja-v180-bible.md) (et ses suites V181–V186) et l'[audit V177](v177-phg-complete-customization-audit.md) de la PR #232, sans les réécrire.
> **Date :** 30 novembre 2026. Branche de base : `feature/yautja-customization-v180-20261129` (PR #231).
> **Statut :** spécification. Aucun sprite n'est livré par ce lot ; toutes les cellules de la matrice restent `planned` tant qu'un asset n'a pas franchi le protocole de revue V180 §10.
> **Objectif de fidélité :** fan-game, parité **1:1 avec Predator: Hunting Grounds** sur les familles, les pièces et les teintes ; la mention « 1:1 » reste réservée aux assets comparés à la même source, même variante, même angle (règle V177/V180, inchangée).

## 1. Pourquoi ce lot

La bible V180 définit trois vues d'atelier (profil droit, profil gauche, dos technique) et l'audit V177 recense 26 familles PHG. Il manquait :

1. une **matrice complète des vues réellement utilisées par le jeu**, y compris les vues hautes (vaisseau 2.5D, Guerres de clans) ;
2. un **contrat d'interchangeabilité commun** à toutes les pièces : chemin d'un sprite, ordre des calques par vue, zones de couleur ;
3. une **table de parité PHG** famille × vue indiquant ce que chaque pièce doit fournir.

PHG est un jeu 3D à la troisième personne : chaque pièce y est visible sous tous les angles. Notre jeu est en 2D ; la parité se traduit donc par un **jeu fini de vues canoniques** que chaque pièce doit couvrir.

## 2. Vues canoniques

| ID | Vue | Où elle apparaît | Moteur / composant | Priorité |
|---|---|---|---|---|
| `SR` | Profil droit | Chasse, Homeworld, The PIT, forge | `HunterRigPreview`, `HuntCanvas`, `HomeworldModularHunter` (rig V3, `facing=1`) | P0 — existe |
| `SL` | Profil gauche | Mêmes contextes, orientation opposée | rig V3, `facing=-1` | P0 — existe (mais pièces asymétriques à refaire, §4.3) |
| `F` | Face | Forge (examen), dialogues d'équipage, cérémonies, écrans de rang | aperçu forge, scènes de dialogue | P0 |
| `B` | Dos réel | Forge (inspection dorsale), cinématiques de départ, sorties de vaisseau | remplace `HunterRearInspectionV180` (schéma technique) | P0 |
| `F34R` / `F34L` | Trois-quarts avant droit / gauche | Portraits de forge, cartes de combattant The PIT, sélection de preset | `PitPersonalFighterCardV147`, forge | P1 |
| `B34R` / `B34L` | Trois-quarts arrière droit / gauche | Transitions profil→dos (rotation de l'atelier), escorte de retour | rotation forge, `ClanShipReturnEscortScene` | P1 |
| `T` | Dessus (zénithal) | Guerres de clans (RTS), cartes tactiques | `ClanWarRtsSquadsV133`, `ClanWarRtsMissionStudyV129` | P1 |
| `T25` | Plongée 2.5D (≈ 45°) | Intérieur du vaisseau 2.5D, déplacements Homeworld en plongée | `ShipInterior25D` | P1 |
| `PF` / `P34` | Portrait buste face / trois-quarts | Dialogues, journal, codex, écrans de victoire | lecteurs de dialogue | P1 |
| `CU-FACE` | Gros plan visage (masque retiré) | « Examiner le visage sans masque », rugissement, retrait du masque | forge V180 §3 | P1 |
| `CU-ARM` | Gros plan avant-bras | Gauntlet ouvert, medicomp, wristblades, autodestruction | armurerie V134, forge | P2 |
| `CU-BACK` | Gros plan épaule/dos | Montage du plasmacaster, backpack, trophées dorsaux | inspection dorsale | P2 |

### Règles communes

1. **Aucune vue n'est dérivée par miroir** si la pièce est marquée `asymmetric` (épaulettes G/D, prothèses, bouclier Feral gauche, gauntlet/wristblades, plasmacaster d'épaule). `SL` d'une pièce asymétrique est un dessin distinct. Le miroir n'est autorisé que pour `mirrorable: true`. Rappel V180 : **ne pas simuler un dos en `scaleX(-1)`**.
2. **Toile et ancrage** : `SR`/`SL` restent sur la toile **256 × 384**, sol `groundY = 366`, points `HUNTER_RIG_BIND_POINTS` (`hunterRig.ts`). `F`, `B`, `F34*`, `B34*` utilisent la même toile et le même sol, avec un jeu de points de liaison propre à chaque vue (§5.2). `T` : 128 × 128, ancrage au centre du bassin. `T25` : 192 × 256, ancrage aux pieds. Portraits : 512 × 640, ancrage au sternum.
3. **Éclairage** : ombre portée et ombre de contact **dans un calque séparé** `shadow`, pour rester juste sur toutes les planètes.
4. **Poses minimales par vue** : `SR`/`SL` = `idle/run/jump/fall/climb/extract` (existant) + états masque mis/retiré, gauntlet ouvert, lames sorties, visée caster. `F`/`B`/34 = neutre, respiration (2 images), rugissement, masque mis/retiré. `T` = neutre, déplacement (4 images), attaque. `T25` = neutre, marche (8 images, 4 directions dérivées seulement si la pièce est `mirrorable`).
5. **Lisibilité** : à taille de combat, aucune pièce cosmétique ne masque une arme, ni ne modifie hitbox, portée ou vitesse (règle V180 §8, inchangée).

## 3. Contrat d'interchangeabilité

### 3.1 Emplacement → pièce → calques par vue

- Un **emplacement** (`slot`) est un point d'ancrage nommé ; il reprend les 34 `part_slot` du [registre V181](customisation-yautja-v181-source-inventory.csv) et les canaux V146 (`chest`, `shoulder`, `bracer`, `gauntlet`, `wristblades`, `belt`, `thigh`, `thigh-lower`, `knee`, `shin`, `shin-far`, `cape`, `caster`, `biomask`, `dreads`, `skin`, `skin-pattern`, `warpaint`, `scars`, `trophies`, `jewelry`, `fishnet`, `lenses`, `laser`, `display`, `hologram`…).
- Une **pièce** remplace intégralement l'image de son emplacement dans **chaque** vue qu'elle déclare.
- Une pièce est **équipable dans une vue** seulement si tous ses calques de cette vue existent et sont au statut ≥ `tech-tested`. Sinon, le moteur affiche la pièce par défaut de l'emplacement **et** l'atelier signale « vue non disponible » ; jamais de chemin d'image inexistant (règle V180 §8).

### 3.2 Arborescence (prolonge V180 §9)

```text
art-source/v187/hunter-parts/<slot>/<pieceId>/<view>/<pose>_<frame>_<layer>.png
art-source/v187/hunter-parts/<slot>/<pieceId>/<view>/zones.png      # masque de zones de couleur
art-source/v187/hunter-parts/<slot>/<pieceId>/piece.json            # manifeste
public/game/assets/v187/actors/yautja/hunter/<slot>/<pieceId>/<view>/  # fichiers validés seulement
```

`<view>` ∈ `SR, SL, F, B, F34R, F34L, B34R, B34L, T, T25, PF, P34, CU-FACE, CU-ARM, CU-BACK`.
`<layer>` ∈ `far` (derrière le corps), `base`, `near` (devant), `fx` (émissif), `shadow`.

### 3.3 Manifeste de pièce

```json
{
  "pieceId": "shoulder-left-berserker",
  "slot": "epaule-gauche",
  "source": "phg-category",
  "sourceRef": "customisation-yautja-v181-source-inventory.csv#…",
  "asymmetric": true,
  "mirrorable": false,
  "compatibleMorphs": ["classic", "super", "huntress", "elder"],
  "compatibleBuilds": ["balanced", "powerful", "colossal"],
  "views": {
    "SR": { "poses": ["idle", "run", "jump", "fall", "climb", "extract"], "layers": ["base", "shadow"], "status": "planned" },
    "SL": { "poses": ["idle"], "layers": ["far"], "status": "planned" },
    "B":  { "poses": ["neutral"], "layers": ["base", "shadow"], "status": "planned" },
    "T":  { "poses": ["neutral"], "layers": ["base"], "status": "planned" }
  },
  "zones": ["primary", "secondary", "accent"],
  "occludes": ["dreads.near"],
  "occludedBy": ["caster.mount"],
  "visualCertified1to1": false
}
```

Statuts autorisés (V180) : `planned → generated → integrated → tech-tested → art-reviewed`. `visualCertified1to1` ne passe à `true` qu'après revue humaine sur source identique.

### 3.4 Couleurs et matières

- Chaque calque `base` est accompagné d'un **masque de zones** RGBA : R = `primary`, G = `secondary`, B = `accent`, A = `emissive` (laser, afficheur, hologramme, veines lumineuses). Ce sont les trois canaux V146 + un canal émissif.
- La teinte finale combine : matière (`matte`, `polished`, `gold`, `bone`… registre V113/V146), pigment par zone, puis usure V172 (`HunterArmorWearLayerV172`) et decals V133 (atlas 4 zones). **Ordre fixe** : matière → pigment → decals → usure → émissif.
- **Peau** : canaux `skin` + `skin-pattern` (8 bases, motifs, palettes V113/V145) ; motifs PHG nommés (Gator/Waves, Mottle/Dread, Aurora, Terror, Slice, Virus…) à produire **par vue**, car un motif de dos n'est pas le motif de profil.
- **Biomask** : forme, `mask-tint`, warpaints/scars (`mask-surface`), verres (`lenses`), laser ; zones par modèle (audit V177).
- **Copie de teinte** : copier/coller d'une pièce à l'autre, appliquer à « toute l'armure » ou au côté G/D seulement. Les presets canon (`HunterLore`) passent en `custom` dès qu'une teinte change (règle V180).

## 4. Ordre des calques par vue

### 4.1 Profils `SR` / `SL` (côté proche = côté caméra)

`shadow → cape.far → caster.far → dreads.far → arm.far (bras, bracer, gauntlet/lames côté éloigné) → leg.far (cuissard, genou, shin-far, pied) → backpack → back-armor → body (peau, motif, filet) → pelvis (pagne arrière, ceinture, pagne avant, tabard) → torso (plastron, harnais, sangles) → trophies.torso → head (peau, mandibules, yeux, cicatrices) → dreads.near → biomask → lenses/laser → leg.near → arm.near (bras, bracer, gauntlet, lames, medicomp) → shoulder.near → caster (mount → upperArm → lowerArm → yoke → cannon → barrel → muzzle) → cape.near → fx`

En `SL`, « proche » désigne l'autre côté anatomique : **le bras gauche devient le bras proche**. Les pièces s'adressent par côté anatomique (`leftArm`, `rightArm`, V180 §5), jamais par côté écran.

### 4.2 Face `F` et dos `B`

- `F` : `shadow → cape → backpack (débords) → dreads.back → body → pelvis.back → legs → pelvis.front/tabard → torso → arms (G et D, chacun avec ses pièces) → shoulders G/D → trophies → head → dreads.front → biomask → lenses/laser → caster (au-dessus de l'épaule gauche ou droite selon le montage) → fx`.
- `B` : `shadow → arms (avant-bras, gauntlet vus de dos) → legs → body.back (omoplates, crête dorsale) → fishnet.back → pelvis.back/pagne arrière → back-armor → harness straps → backpack (base → poches → lanières → trophées → protège-câbles) → shoulders → caster (mount et câbles visibles) → dreads (devant le pack) → biomask.back (coque, fixations) → cape → fx`. Les règles d'occlusion V180 §7 (dreads/plaques, bretelles/bras de caster, râtelier, recul de visée) s'appliquent telles quelles.

### 4.3 Trois-quarts, dessus, 2.5D

- `F34*` / `B34*` : interpolation des ordres `F`/`SR` et `B`/`SR` ; chaque pièce déclare sa profondeur `z` relative au torse. Le rig fournit l'ordre ; aucune pièce ne fixe un ordre absolu.
- `T` : tri par hauteur (`z` déclaré) : `shadow → pieds → jambes → pagne → torse/plastron → bras → épaules → backpack → caster → dreads → tête/biomask`. En vue zénithale, **dreads, épaulettes, backpack et caster** portent la silhouette : ils sont obligatoires ; les petites pièces (bijoux, decals, filet) peuvent déclarer `T: omitted`.
- `T25` : ordre de `F` ou `B` selon la direction de marche, plus la profondeur de scène du vaisseau.

## 5. Matrice de parité PHG : familles × vues

Familles : les **26 familles** de l'audit V177. Codes : **O** = obligatoire, **R** = recommandé, **—** = non requis, **A** = asymétrique (dessin G et D distincts).

| Famille V177 | SR/SL | F | B | 34 | T | T25 | Portrait | Gros plan | Zones de couleur |
|---|---|---|---|---|---|---|---|---|---|
| Corpulence / silhouette | O | O | O | O | O | O | O | — | skin |
| Tête sans masque / mandibules / yeux | O | O | O | O | R | R | O | CU-FACE O | skin, scars, eyes |
| Peau, tons et motifs | O | O | O | O | R | R | O | CU-FACE R | skin, skin-pattern |
| Predlocks, longueurs et volumes | O | O | O | O | O | O | O | — | dreads |
| Ornements de mèches | O | R | O | R | — | — | O | CU-BACK R | primary, accent |
| Biomask : formes et visière | O | O | O | O | O | O | O | CU-FACE O | mask-tint, emissive |
| Shaders, warpaints, scars de masque | O | O | R | O | — | — | O | CU-FACE O | mask-surface |
| Verres, laser, dégâts du masque | O | O | — | O | — | R | O | CU-FACE O | lenses, laser |
| Plastron / thorax / sangles | O | O | O | O | O | O | O | — | primary/secondary/accent |
| Épaulettes G et D | O **A** | O **A** | O **A** | O **A** | O **A** | O **A** | O | CU-BACK R | primary/secondary/accent |
| Dorsale / backpack | O | R | O | O | O | O | — | CU-BACK O | primary/secondary/accent |
| Plasmacaster / joug / bras | O **A** | O **A** | O **A** | O **A** | O **A** | O **A** | R | CU-BACK O | caster, emissive |
| Gauntlet : boîtier, capot, afficheur | O **A** | O **A** | O **A** | O **A** | R | R | — | CU-ARM O | primary/accent, display |
| Medicomp | O | R | — | R | — | — | — | CU-ARM O | primary, accent |
| Wristblades : logement et lames | O **A** | O **A** | R | O **A** | R | R | — | CU-ARM O | primary, accent |
| Shock Gauntlet (Jotun) | O **A** | O **A** | O **A** | O **A** | R | R | — | CU-ARM O | primary, emissive |
| Prothèses cybernétiques | O **A** | O **A** | O **A** | O **A** | O **A** | O **A** | R | CU-ARM O | primary/secondary, emissive |
| Brassards des deux bras | O **A** | O **A** | O **A** | O **A** | R | R | — | CU-ARM R | primary/secondary/accent |
| Pagne avant / arrière | O | O | O | O | R | O | — | — | primary/secondary |
| Tabard, ceinture, suspentes | O | O | O | O | R | O | — | — | primary/secondary/accent |
| Cuissards G / D | O **A** | O **A** | O **A** | O **A** | — | R | — | — | primary/secondary/accent |
| Genouillères G / D | O **A** | O **A** | O **A** | O **A** | — | R | — | — | primary/secondary/accent |
| Jambières, tibias, bottes | O **A** | O **A** | O **A** | O **A** | R | O | — | — | primary/secondary/accent (shin / shin-far) |
| Filet corporel | O | O | O | O | — | R | O | — | fishnet |
| Trophées et décorations | O | O | O | O | R | R | O | CU-BACK R | bone, accent |
| Cape et tissus dorsaux | O | O | O | O | O | O | R | — | primary/secondary |

**Hors V177, à inclure pour la parité complète du registre V181** : armes et armes secondaires (38 + 15 fiches), bouclier (3, côté gauche pour Feral), gadgets (8), mains alternatives (13), têtes alternatives (12), faceplates (3), projectiles (1). Armes et gadgets portés : vues `SR/SL/F/B` obligatoires lorsqu'ils sont visibles au repos (étui, dos, hanche).

**Hors personnage, à garder dans la parité PHG** (catégories PHG non portées par le corps) : poses de victoire, emotes/taunts, voix/cris, logos et cartes de profil. Elles réutilisent `F`, `F34*` et les portraits ; leur liste détaillée reste à confronter aux sources officielles déjà citées dans l'audit V177 avant ajout au registre.

## 6. Ordre de production conseillé

1. **Gabarits de vue** : définir les points de liaison `F`, `B`, `F34*`, `B34*`, `T`, `T25` pour les 6 silhouettes moteur, avec le même contrat que `HUNTER_RIG_BIND_POINTS` (extension de `hunterRig.ts` par vue, sans toucher aux points `SR/SL` existants).
2. **Corps nus par vue** (6 silhouettes × 4 constitutions autorisées), base de toute pièce : reprend les lots C5/C6 V180.
3. **Pièces porteuses de silhouette** : biomask, predlocks, épaulettes G/D, backpack, plasmacaster, cape. Ce sont elles qui rendent le chasseur reconnaissable en `B` et `T`.
4. **Armure par pièce** (plastron → pieds), en respectant **A** pour chaque côté.
5. **Avant-bras** (gauntlet, lames, medicomp, Shock Gauntlet, prothèses) + gros plans `CU-ARM`.
6. **Surfaces** : motifs de peau, warpaints, decals et usure, testés sur chaque vue.
7. **Portraits et gros plans** ; **puis** vues hautes `T`/`T25` des éléments restants.

Chaque étape suit le protocole V180 §10 (référence, alpha/pivot, face/profil/dos, teintes, cinématique, test en scène, revue humaine) et les prompts V179/V181 de la PR #232 lorsqu'ils couvrent la pièce.

## 7. Données et sauvegarde

- **Aucun nouveau champ persistant n'est obligatoire** : les choix de pièces restent ceux de `HunterAppearance` (V146/V180). La vue est un **état d'aperçu** : `previewViewV180` est étendu aux valeurs de §2 sans être sauvegardé (règle V180).
- Nouveau registre en lecture seule proposé : `app/game/hunterPartViewsV187.ts`, généré depuis les manifestes `piece.json`, qui expose pour chaque `(pieceId, view)` le statut et les calques disponibles. Le rendu interroge ce registre avant de charger un fichier.
- Rétrocompatibilité : une sauvegarde sans pièce V187 s'affiche à l'identique ; une pièce inconnue ou sans calque pour la vue demandée revient à la pièce par défaut de son emplacement.

## 8. Critères d'acceptation

- **Complétude** : test qui refuse toute pièce `art-reviewed` à laquelle manque une vue **O** de la matrice §5 ou un masque `zones.png`.
- **Asymétrie** : test qui refuse une pièce **A** dont `SL` est un miroir pixel de `SR`.
- **Ordre des calques** : instantané par vue (§4) sur un chasseur complet.
- **Fallback** : aucune requête d'image 404 en parcourant toutes les vues avec toutes les pièces du registre.
- **Navigateur** : captures 390 px et plein écran de `SR, SL, F, B` (forge), `T` (RTS), `T25` (vaisseau), masque mis/retiré, avec et sans backpack/caster.
- **Revue artistique** humaine par vue ; **aucune** promotion `visualCertified1to1` automatique.

## 10. Couverture PHG complète (lot parallèle)

Le registre V177 de la PR #232 recense **34 prédateurs PHG** (6 classes de base H/F et 28 personnages/DLC, de Jungle Hunter '87 à Father) et l'onglet `V187_PHG_34x26` du classeur V138 les croise avec les **26 familles** et leurs vues obligatoires :

- **884 lignes** prédateur × famille, chacune avec ses exigences de vues, sa priorité et ses dates ;
- **10 778 unités de vue obligatoires** au total (317 par prédateur). Une unité = une pièce dessinée dans une vue (les pièces asymétriques comptent G et D séparément hors profils) ; les images d'animation s'y ajoutent ;
- **35 cosmétiques PHG nommés** (V141 + V177 : teintes d'armure et de masque, formes de masque, motifs de peau, predlocks, armes, matériel) à décliner par vue dans `V187_PHG_Noms`.

**Parallélisation recommandée** — les lots sont indépendants une fois les gabarits de vue posés :

| Piste | Contenu | Dépend de |
|---|---|---|
| P-A Corps | 34 corps nus × 15 vues (proxies moteur → corps propres) | gabarits de vue |
| P-B Tête et masques | têtes sans masque, biomasks, verres/laser, warpaints | P-A (tête) |
| P-C Predlocks et ornements | styles PHG (dont Tank), ornements par mèche | P-A (crâne) |
| P-D Armure | plastron → pieds, G/D | P-A (corps) |
| P-E Avant-bras | gauntlet, lames, medicomp, Shock Gauntlet, prothèses | P-A (bras) |
| P-F Dos | backpack, plasmacaster, cape, trophées dorsaux | P-A (dos) |
| P-G Surfaces | peaux, teintes, decals, usure par vue | masques de zones des pistes B–F |
| P-H Code et QA | registre `hunterPartViewsV187.ts`, tests, branchement rendu | aucune |

Le code de la piste P-H est livré : `app/game/hunterPartViewsV187.ts` (vues, toiles, ordre des calques, matrice 26 familles, résolution avec repli, validation des manifestes) et `tests/hunter-part-views-v187.test.mjs` (11 tests, qui vérifient aussi que la matrice du code est identique à celle du §5). **Il n'est pas encore branché** sur `HunterRigPreview`, `HuntCanvas`, Homeworld ni The PIT : aucun sprite V187 n'existe.

## 9. Suivi

Classeur : [`docs/production/Yautja_PHG_Personnalisation_Audit_Production_V138.xlsx`](production/Yautja_PHG_Personnalisation_Audit_Production_V138.xlsx). Il reprend V137 et ajoute les onglets `V187_Vues`, `V187_Familles_x_Vues`, `V187_Report_PR231_232`, `V187_Taches`, `V187_PHG_34x26`, `V187_PHG_Noms` et `V187_Synthese`. Tous les compteurs sont des **inventaires**, pas des validations.


## Mise en application · Jungle Hunter V3 (11 décembre 2026)

Le [registre V3 et son état de production](jungle-hunter-appearance-v3.md) réutilisent les quinze vues de ce contrat et distinguent les deux contextes FPS. L’identité de porteur et le profil enregistré restent communs ; chaque calque garde son propre fichier, ses dimensions, sa révision et son attache au corps. Les treize maîtres indépendants disponibles restent des études à revoir. Les cinq cadrages absents et les masques de matériaux non produits restent explicitement ouverts.
