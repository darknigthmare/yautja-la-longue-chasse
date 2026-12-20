# The Isles — lot AQ : le phare de Highland, le cadre du plan de chasse, les trois perchoirs sans accès (20 décembre 2026)

Story : `ISLES-LOT-AQ`. Branche `claude/isles-lot-aq-phare-cadre-1220`, rien de commité. Suite des lots AN
(`ISLES_LOT_AN_ILOTS_VOLEES_20261220.md`, points 1, 6 et 7 de sa section 8) et AM (`ISLES_LOT_AM_CARTE_HALE_20261220.md`).

## 0. Note d'avancement

| Sujet | État |
| --- | --- |
| 1. Piste dans le fût du phare de Highland | Reproduit, cause trouvée, corrigé par une clé de données. Même défaut corrigé aux deux autres phares et à la tour de guet. Le reste est mesuré et laissé (section 1.4). |
| 2. Cadre du « Plan de chasse » sur un îlot | Corrigé dans le module pur, les données et le dessin. **Dépend du lot AP** pour s'afficher en jeu (section 2.4). |
| 3. `hp-tour`, `eb-parking`, `sh-phare` | Diagnostic chiffré seulement (section 3). Aucune zone de bible, aucun palier ajouté. |

## 1. Une route taillait le fût du phare

### 1.1 Reproduit

`node scripts/mesure-isles-lot-aq-v1.mjs routes` et le test du lot. À l'ancre de la zone 7.4, le gabarit `lighthouse` pose
un fût de **25 tuiles** `pillar` de 33 m (un carré de 5 × 5 : le disque de rayon 3 tuiles). Le monde en rendait **15** ;
les **10** autres étaient `mud`, hauteur 0, sous la piste `track 7.2 → 7.4`. (Le lot AN écrivait « 15 sur 21 » : le
disque fait 25 tuiles, mesuré.) La recette le relit dans le jeu qui tourne : 15 tuiles de pilier, 10 de piste.

### 1.2 Cause

`islesArchipelagoGenV1.ts`. Chaque route du réseau va d'une ancre de zone à une autre : elle **finit au centre du lieu
nommé**. À l'intérieur d'un lieu nommé le générateur garde le sol du lieu (la piste ne se voit pas sur la roche du
phare), mais la règle « une route qui dessert un lieu traverse son bâti : la gare est dedans » remplace toute tuile
**bâtie** du lieu par la route. Un lieu qui dresse son fût à l'ancre même reçoit donc les dernières tuiles de sa route
dans le fût. Une exception existait déjà, en dur, pour l'observatoire (`ROAD_ENDS_AT` : « un dôme ne se traverse pas »).
Ce n'est ni un ordre de pose ni une emprise oubliée : c'est cette règle, appliquée à un fût.

### 1.3 Correction

- `islesLivingWorldV1.json`, clé neuve `roadEndsAt.stamps` : `["observatory", "lighthouse", "fire-tower"]`.
- `islesArchipelagoGenV1.ts` : `IslesLivingSourceV1.roadEndsAt` ; le générateur lit la liste des données, et garde
  `ROAD_ENDS_AT` (l'observatoire seul) quand la clé est absente. Trois lignes de code ; le tracé des routes ne change pas
  (`world.roads()` identique, test). `IslesModeV1.tsx` n'est pas touché : il passe déjà tout `islesLivingWorldV1.json`.

La granularité est le tampon, pas la zone : `lighthouse` couvre les trois phares (5.9, 7.4, 10.5), `fire-tower` la seule
zone 2.2. Retirer `fire-tower` de la liste est un mot dans le JSON.

### 1.4 Le même défaut ailleurs

Tuiles bâties du gabarit (lieu nommé du générateur, sinon lieu de la bible) qu'une route couvre et que le monde ne rend
pas, dans l'emprise de chaque lieu :

| | Lieux | Lieux coupés avant → après | Tuiles coupées avant → après |
| --- | --- | --- | --- |
| Lieux `stair` de la bible | 16 | 3 → 2 | 36 → 26 |
| Perchoirs mesurés de l'audit | 61 | 9 → 6 | 1 061 → 1 026 |

Rendu par le lot : `7.4-phare-degres` 10 ; perchoirs `hl-phare` 10, `hp-tour` 13 (5 du fût de la tour, 8 du toit du
refuge), `sh-phare` 12. Le phare de Steelwater (5.9, ni volée ni perchoir) : 67 tuiles (12 du fût, 55 du toit de la
maison du gardien).

**Laissé, mesuré** (autre règle ou choix de conception, à trancher) :

| Lieu | Tuiles | Ce que c'est |
| --- | --- | --- |
| `4.1-hale` (volée et perchoir) | 8 | Une rue de Calder (`road 4.1 → 4.15`) écorne un angle de la tour Hale. Lieu de la bible : autre ligne du générateur (`if (!named && !road) biblePlace`). Le fût et la volée restent gravis (audit). |
| `5.4-cheminee-vieille` (volée et perchoir) | 18 | La voie rapide `5.7 → 5.4` écorne le socle de 12 m de la Vieille ; le fût de 120 m est entier. Même ligne. |
| `em-grues`, `em-entrepots` (3.3) | 22 chacun (les mêmes) | La piste du volcan entre dans les entrepôts du Vieux Port. |
| `hc-toits` (8.1) | 70 | Deux pistes entrent dans le manoir. |
| `eb-parking` (6.6) | 886 | Voie rapide, deux routes et deux voies ferrées traversent le parking : « la gare est dedans ». |

Sur tout l'archipel, 37 lieux nommés ont du bâti traversé par leurs routes (ports : plus de 3 000 tuiles chacun) : c'est
la règle voulue pour les grands lieux, pas le défaut du fût. Non touché.

### 1.5 Effet sur le monde

`node scripts/mesure-isles-lot-aq-v1.mjs effet` : générateur et données du monde de `HEAD` contre fichiers présents,
genre, hauteur et accessoire, dans un carré (rayon du tampon ou portée de la bible + 30 tuiles) autour des **107** ancres.
23 748 059 tuiles comparées, **102 changées, dans 4 zones** ; les 139 routes identiques.

| Zone | Tuiles | Ce qui change |
| --- | --- | --- |
| 7.4 phare de Highland | 10 | `mud` → `pillar` 33 m |
| 5.9 phare de Steelwater | 67 | `road` → `pillar` 33 m (12), `road` → `roof` 3,5 m (55) |
| 10.5 phare des Shallows | 12 | `mud` → `pillar` 33 m |
| 2.2 tour de guet de Hollowpine | 13 | `road` → `pillar` 21 m (5), `road` → `roof` (8) |

Aucune tuile changée dans les 103 autres zones. Hors de ces carrés, le monde n'est pas comparé ; la ligne modifiée n'agit
qu'à l'intérieur d'un lieu nommé de ces tampons. Le test du lot refait la mesure (les quatre zones en entier, les autres
une tuile sur seize).

## 2. Cadre du « Plan de chasse » sur un îlot

### 2.1 Mesuré

Le cadre était le carré autour des ancres de la terre **et de toutes ses marques connues**. Îlot du Navigateur : une
ancre, la statue dessus, le débarcadère à 590 m à l'ouest. Cadre de **710 m**, centré entre les deux : la statue et le
chasseur au bord droit (u = 0,915), le débarcadère au bord gauche.

À corriger dans l'énoncé : l'îlot n'est pas petit. Mesuré dans le monde, la côte est à 612 m à l'ouest de l'ancre, 670 m
à l'est, 642 m au nord, 820 m au sud ; le débarcadère est sur sa rive ouest. Le défaut n'est pas « l'îlot dans un coin »
mais « le chasseur et la statue au bord, la moitié est de l'îlot hors du plan ».

### 2.2 Correction

- `islesLevelDesignPlayMapV1.json`, `cadre.horsTerre: {metres: 250, partEtendue: 0.5}` : une marque plus loin de toute
  ancre que 250 m, ou que la moitié de l'étendue des ancres si c'est plus, n'étire plus le cadre.
- `islesLevelDesignPlayMapV1.ts` : ces marques sont écartées du calcul du cadre ; toute marque hors du cadre porte
  `hors: true` et `distance` ; son glyphe reste accroché au bord (`bordMin`), de son côté. La légende ne change pas.
- `IslesLevelDesignPlayMapV1.tsx` et son CSS : glyphe hors cadre en contour tireté, sa distance écrite à côté
  (`data-hors`) ; le cadre est exposé à la recette (`data-isles-grille-cadre`).

Sans la clé, le plan du lot AM (test).

### 2.3 Avant / après, terre par terre

`node scripts/mesure-isles-lot-aq-v1.mjs cadre` (x, z, côté en mètres ; marques écrites, puis masque ayant tout lu) :

- **Les quinze îles : cadre identique** dans les deux cas, aucune marque hors cadre. La marque la plus loin d'une ancre
  est à 3,0 km sur 13,0 km d'étendue (Redmesa, 23 %) ; l'étendue va de 3,3 à 14,7 km.
- Brisants, Rocher aux Mouettes, Cendres, Petite Ember : identiques (400 m).
- **Navigateur : 710 m → 400 m**, centré sur l'ancre ; `NV.1-debarcadere` hors cadre, au bord ouest, « 602 m ».

### 2.4 Limites, à savoir

- **Le plan ne s'ouvre sur un îlot qu'avec l'hôte du lot AP** (`islesLevelDesignPlayLandOfZoneV1`, branche
  `claude/isles-lot-ap-lame-plan-ilots-1220`, non fusionnée ici). Sur cette branche seule, la carte n'a pas de plan sur
  l'îlot (relevé). L'hôte n'est pas modifié par ce lot, pour ne pas entrer en conflit. La recette empaquette l'hôte du lot
  AP lu dans sa branche, dans les deux états, sans rien écrire dans l'arbre ; `verification.json` le dit (`hoteDuLotAP`).
- Le cadre de 400 m ne montre que le cœur de l'îlot (large de 1,3 à 1,5 km) : le fond est un aplat de terre, sans côte.
  Le chasseur à plus de 200 m de la statue est ramené au bord (« hors du plan »), comme sur les quatre autres îlots.
  Montrer l'îlot entier demande que le plan connaisse sa taille (un champ de plus donné par l'hôte) : section 5.

## 3. Les trois perchoirs sans accès : diagnostic

Rien n'est ajouté. `node scripts/mesure-isles-lot-aq-v1.mjs perchoirs` (après le lot ; avant, le fût de `hp-tour` avait
4 tuiles sur 9 et celui de `sh-phare` 13 sur 25, sections 1.4 et 4). Paliers : `rise` 6 m, prise 12 m.

| | `hp-tour` (2.2) | `eb-parking` (6.6) | `sh-phare` (10.5) |
| --- | --- | --- | --- |
| Tampon | `fire-tower`, 1 zone | `parking` tourné de 30°, 1 zone | `lighthouse`, 3 zones |
| Structure | fût `pillar` 3 × 3 tuiles (6 × 6 m), à l'ancre | bloc `building` de 150 × 96 tuiles ; toute l'emprise du perchoir (2 821 tuiles) est du bloc | fût `pillar` 5 × 5 tuiles (10 × 10 m), à l'ancre |
| Hauteur | 21 m au-dessus de la terrasse (264 m) ; l'audit lit 24 m, 30 m écrits | 15 m ; face de 13,5 m depuis la route | 33 m |
| Pourtour | 12 tuiles `mud`, à plat | routes et rails dans le bloc (886 tuiles) | 20 tuiles `rock`, à plat |
| Paliers à poser | 3 (15, 9, 3 m) | 2 (9, 3 m) | 5 (27 à 3 m), comme à Highland |

Coût de chaque option :

1. **Nouvelle zone de bible** (puis un lieu `existing` + `stair`, la voie des lots AL/AN) : trois zones de plus. La bible
   passe de 68 à 71 ancres (plusieurs tests comptent 68) ; chaque zone reçoit une portée de terre que le générateur lui
   réserve, et la grille de level design y lit des sous-lieux. Effet sur le monde non mesuré. Pour 6.6, la volée serait
   la première sur un lieu tourné (angle ajouté au `facing`, jamais vérifié, limite du lot AN).
2. **Volée attachée au lieu généré** (gabarit de `islesArchipelagoFeaturesV1.ts`) : 3, 2 et 5 tuiles, mais des paliers
   écrits en dur. `fire-tower` et `parking` n'ont qu'une zone chacun ; `lighthouse` en a trois : Steelwater recevrait une
   volée aussi, et Highland en aurait deux (celle de la bible existe).
3. **Grappin seul** : aucune tuile, aucun test. L'audit continue de compter « aucun 3 » (il ne compte pas le grappin).

## 4. Chiffres de l'audit

`node scripts/audit-isles-perchoirs-v1.mjs`, avant et après : 61 / 61 tenables ; accès à pied 11, saut 6, escalade 41,
**aucun 3** ; traversées et sorties identiques ligne pour ligne. Trois lignes changent d'un seul champ, le nombre de
tuiles qui tiennent : `hp-tour` 4 → 9, `hl-phare` 17 → 27, `sh-phare` 13 → 25.

## 5. À trancher

1. `fire-tower` dans `roadEndsAt` (zone 2.2, 13 tuiles) : gardé, ou seulement les phares.
2. Routes qui écornent un lieu de la bible (tour Hale, la Vieille) et qui traversent les grands lieux nommés.
3. Plan d'un îlot : le cœur de 400 m (fait), ou l'îlot entier (taille de la terre à donner au plan par l'hôte).
4. Les trois perchoirs (section 3).

## 6. Vérifications

Voir le rapport du lot pour les chiffres du dernier passage. Captures dans
`production/qa/evidence/isles-lot-aq-20261220/` (`node scripts/qa-isles-lot-aq-20261220.mjs --avant`, puis sans option).

Non fait : `tsc` (consigne), performance, revue artistique, mise en page étroite du plan, fiche culture yautja (rien
d'ajouté : ni geste, ni dialogue, ni sprite).
