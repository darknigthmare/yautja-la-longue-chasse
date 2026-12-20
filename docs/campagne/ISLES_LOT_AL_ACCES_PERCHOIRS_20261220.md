# The Isles — lot AL : accès aux perchoirs (20 décembre 2026)

Story : `ISLES-LOT-AL`. Suite directe du lot AJ (`ISLES_LOT_AJ_LISIBILITE_PERCHOIRS_20261220.md`), dont il reprend les limites :
le guet de la zone 10.4, les 19 perchoirs sans accès, `rm-canyon` non reliée, deux sorties posées sur un toit.

## 0. Note d’avancement (à lire en premier)

**État : le changement est appliqué dans la branche** (commit `fef3029fa2`, fait par le coordinateur du lot à partir des scripts
de la section 8). Les mesures de ce document ont été prises sur une copie de travail avant l’application ; l’audit et la suite
de tests n’ont pas été relancés par l’agent du lot dans la branche après le commit. La recette navigateur, elle, a été refaite
dans la branche (section 9) : volées cadrées, une volée gravie avec les touches.

Fait : objectifs 1, 3, 4 ; objectif 2 pour 14 perchoirs sur 19. Non fait : 5 perchoirs (section 3),
la proue des coques (objectif 5).

## 1. Le guet de la zone 10.4 : cause mesurée

Constat du lot AJ : aucun lieu de la zone 10.4 n’est bâti. Mesure (monde généré, autour de l’ancre) :

- `islesBibleGeneratorV1` donne à la zone une **portée de terre de 0 tuile** (`reach`) et une portée en mer de 27 tuiles.
  `islesBibleZoneReachV1` ne compte que les lieux qui ne sont pas marqués `sea` ; les quatre lieux de 10.4 le sont tous.
- Or l’ancre de 10.4 est au centre de la caye « Le Ponton » (rayon 300 m) : les quatre lieux, à moins de 50 m de l’ancre,
  tombent **sur la terre**. Sur la terre, le générateur (`biblePlace`) ne cherche un lieu qu’à `reach + 4` tuiles de l’ancre :
  ici 4 tuiles. Seul un bout du ponton (9 × 4 tuiles de `road`) était posé ; partout ailleurs, le gabarit `camp` du
  générateur (huttes `roof` de 3,5 m, caisses de 1 m).
- Le mât du guet, à 22 tuiles de l’ancre, était bien rendu par la bible (`pillar`, 9 m) mais jamais demandé.

Deux autres zones ont une portée de terre nulle (3.3 et 13.1) : leurs lieux sont réellement en mer, elles ne sont pas touchées.

**Correction (donnée)** : le guet, mât planté dans le sable (`ground: sand`), n’est plus marqué `sea`. La portée de terre de
la zone passe à 27 tuiles et couvre les quatre lieux. Les trois autres gardent `sea` : le ponton reste hors des traversées de
la grille (un `deck` marqué `sea` n’en est pas une), ce qui laisse la grille à 49 traversées.

**Correction écartée (générateur)** : chercher aussi sur la terre jusqu’à la portée en mer. Essayée et mesurée : elle bâtit
10.4, mais change aussi 1 052 tuiles dans cinq autres zones (5.6 : 2, 7.2 : 164, 9.3 : 4, 10.2 : 80, 10.3 : 799, GR.1 : 3),
là où un lieu `sea` chevauche le rivage et se trouvait coupé à la ligne de côte. C’est le même défaut, ailleurs : à trancher
(section 7), hors du périmètre « ne rien changer ailleurs ».

Résultat : `10.4-guet` tenable (9 m mesurés pour 4,5 m), accès à l’escalade. **61 / 61.**

## 2. Accès aux perchoirs

### L’audit dit pourquoi

`scripts/audit-isles-perchoirs-v1.mjs` porte deux mesures de plus :

- chaque perchoir tenable sans accès reçoit son `obstacle` : parmi tous les chemins depuis le bord de la fenêtre, celui dont
  le plus haut ressaut infranchissable est le plus bas ; ce ressaut (hauteur, genre de tuile, gravissable ou non, portée de la
  prise) et la `cause` en clair ;
- chaque traversée non reliée reçoit son `blocage` : jusqu’où l’on va le long de sa ligne, et les tuiles autour.

Les 19 causes mesurées avant le lot : 18 fois « face de N m (pillar ou building) sans palier : plus que la prise de 12 m » ;
une fois « genre `road` non gravissable : ressaut de 4 m, plus qu’un saut (2,1 m) » (la conduite de vapeur).

### La forme : une option, pas une forme neuve

Aucune forme existante ne pouvait servir d’accès **collée** à un fût : deux lieux doivent rester à 2 m l’un de l’autre
(`rules.gapMeters`), et une tuile de sol entre un palier et le fût ferme le chemin. Comme le lot AJ l’a fait pour `mound`,
le lot ajoute donc une **option** aux formes existantes, pas une forme : `stair`.

`stair` (degrés : 0 = +u, 90 = +v, 180, 270) : une volée de paliers, un par tuile, qui part du côté donné, un palier sous le
sommet, et descend en tournant dans le sens des aiguilles jusqu’au pied. Elle s’enroule autour du fût d’un `mast`, de la
nacelle haute d’une `wheel`, du fût d’une `stack` (jusqu’à son socle de 12 m) ; pour toute autre forme, elle est taillée dans
le pourtour de l’emprise. Réglages dans `rules.stair` : `riseMeters` (6 m entre deux paliers, sous la prise de 12 m),
`kind` (`wall`). `rise` sur un lieu remplace `riseMeters` pour ce lieu. Sans l’option, le lieu est inchangé (test).

| Perchoir | Lieu | Forme | Avant | Après (accès · hauteur atteinte) |
| --- | --- | --- | --- | --- |
| `1N.4-roue` Grande roue | même | `wheel` 40 m | aucun | escalade · 40 m |
| `1N.6-grue-ouest` Grue tordue | même | `mast` 38 m | aucun | escalade · 38 m |
| `1S.1-antenne` Antenne de la mesa | même | `mast` 50 m | aucun | escalade · 56 m |
| `1S.2-ecran` Écran du drive-in | même | `block` 14 m | aucun | escalade · 14 m |
| `3.2-forage` Derrick | même | `mast` 24 m | aucun | escalade · 24 m |
| `em-conduite` Conduite de vapeur | `3.2-conduite` | `deck` 4 m, `rise` 2 | aucun | saut · 4 m |
| `4.1-hale` Tour Hale | même | `block` 310 m | aucun | escalade · 310 m |
| `4.5-campanile` Campanile de l’université | même | `mast` 48 m | aucun | escalade · 48 m |
| `ca-refuge` Toit-refuge | `4.6-refuge` | `block` 30 m | aucun | escalade · 30 m |
| `5.3-cheminee-grande` La Grande | même | `stack` 120 m | aucun | escalade · 120 m |
| `5.4-cheminee-vieille` La Vieille | même | `stack` 120 m | aucun | escalade · 120 m |
| `12.3-colonnes` Colonnes de distillation | même | `rows` 30 m | aucun | escalade · 30 m |
| `NV.1-statue` Statue du Navigateur | même | `mast` 30 m | aucun | escalade · 30 m |
| `BR.1-balise` Balise des Brisants | même | `mast` 14 m | aucun | escalade · 14 m |

## 3. Ce qui reste sans accès : 5 perchoirs

`hp-tour` (tour des forestiers, face de 21 m), `em-tours` (tours de refroidissement, 24 m), `eb-parking` (parking aérien,
13,5 m), `hl-phare` et `sh-phare` (phares, 33 m). **Aucun n’est un lieu de la bible** : ils sont bâtis par un lieu nommé du
générateur (`islesArchipelagoFeaturesV1` : phare, centrale, parking…), que d’autres îles partagent. Leur donner des paliers
change le gabarit partout où il sert : hors de la consigne « ne rien changer ailleurs », et non fait. À trancher (section 7).

## 4. `rm-canyon`

Mesure : la ligne droite 1S.1 → 1S.6 (12 151 m) se ferme à 2 729 m de la première ancre, au fond d’un canyon (sol à 0 m sous
un plateau à 126 m) ; les mesas (roche à 276 et 420 m) barrent le couloir de 150 m. Tronçons mesurés un à un :

| Tronçon | Relié | Tronçon | Relié |
| --- | --- | --- | --- |
| 1S.1 → 1S.3 | à pied | 1S.1 → 1S.5 | non (1 542 m) |
| 1S.3 → 1S.2 | à pied | 1S.5 → 1S.6 | non (2 265 m) |
| 1S.2 → 1S.6 | à pied | 1S.3 → 1S.6 | non (1 301 m) |

**Correction (donnée)** : `zones` de `rm-canyon` : `["1S.1", "1S.6"]` → `["1S.1", "1S.3", "1S.2", "1S.6"]`. Mêmes
extrémités ; elle passe par Dustwater (1S.3), où arrive `rm-ligne` : les deux traversées écrites de Redmesa se touchent.
Mesurée à pied, 14 003 m. Le libellé (« Canyon sec… ») n’est pas changé : le tracé suit maintenant les routes de Dustwater et
de la Route 9, pas un canyon (section 7).

## 5. Les deux sorties posées sur un toit

Les sorties du monde sont les lieux marqués `point: transport`. `4.3-arena` (bloc de 130 × 70 m, 36 m) et `5.3-camions`
(120 × 60 m, 16 m) : le disque de 30 m autour du centre tombe entièrement sur le toit, hors d’atteinte (faces de plus de 12 m).

Sol ouvert mesuré dans un disque de 30 m, à 20 m de chaque façade (709 tuiles par disque) :

| | Est | Ouest | Sud | Nord |
| --- | --- | --- | --- | --- |
| `4.3-arena` | 429 | 457 | **496** (à 55 m du centre) | 285 |
| `5.3-camions` | 536 | **619** (à 80 m) | 317 | 181 |

**Correction (donnée)** : le bâtiment ne porte plus `point: transport` ; un repère (`marker`, aucune tuile) le porte au sol :

- `4.3-parvis` « Parvis sud de la gare centrale », `[90, -25]` : centre `road`, 490 tuiles de sol, à pied ;
- `5.3-cour` « Cour de chargement de l’usine de camions », `[-210, 80]` : centre `road`, 619 tuiles de sol, à pied.

**L’identifiant de la sortie change** (`4.3-arena` → `4.3-parvis`, `5.3-camions` → `5.3-cour`). Aucun autre fichier de `app/`
ne nomme les anciens (recherche faite). Une sauvegarde qui aurait noté l’un des deux points d’embarquement ne le retrouve pas
sous son ancien nom : non vérifié en jeu (section 7).

## 6. Chiffres de l’audit

| | Avant (lot AJ) | Après (copie de travail) |
| --- | --- | --- |
| Perchoirs tenables | 60 / 61 | **61 / 61** |
| Accès à pied / saut / escalade / aucun | 11 / 5 / 25 / 19 | 11 / 6 / 39 / **5** |
| Traversées (hors liaisons) | 49, dont 22 sur une zone | 49, dont 22 sur une zone |
| Reliées à pied / saut / escalade / nage / non | 11 / 1 / 11 / 3 / 1 | 12 / 1 / 11 / 3 / **0** |
| Sorties à pied / saut / sans sol | 35 / 1 / 2 | 37 / 1 / **0** |

### Effet sur le monde généré

Monde d’avant (branche) contre monde d’après (copie), tuile par tuile, dans un carré de (portée en mer + 60 m) autour des
68 ancres de la bible : 8 656 124 tuiles comparées, **410 changées, dans 14 zones**, toutes celles que le lot touche :

| Zone | Tuiles | Zone | Tuiles | Zone | Tuiles |
| --- | --- | --- | --- | --- | --- |
| 1N.4 | 6 | 4.1 | 50 | 5.4 | 17 |
| 1N.6 | 6 | 4.5 | 7 | 10.4 | 268 |
| 1S.1 | 8 | 4.6 | 8 | 12.3 | 10 |
| 1S.2 | 3 | 5.3 | 17 | NV.1 | 4 |
| 3.2 | 4 | | | BR.1 | 2 |

Aucune tuile changée dans les 54 autres zones ; aucune ancre déplacée. Les deux repères de sortie ne posent aucune tuile. Le
changement de `rm-canyon` ne touche que la grille. Le test du lot refait la mesure (zones touchées en entier, les autres une
tuile sur seize) et vérifie que chaque tuile changée est dans l’emprise d’un lieu touché.

## 7. À trancher par l’utilisateur

1. **Appliquer le changement** (section 8) : rien n’est modifié dans les fichiers existants sans cet accord.
2. **Zone 10.4** : le ponton des trafiquants est bâti au centre de la caye, à 300 m de l’eau (c’est là qu’est son ancre). Le
   lot le rend bâti, pas maritime. Le déplacer au rivage est un choix de level design.
3. **Lieux `sea` coupés au rivage** dans cinq autres zones (section 1) : corriger le générateur, ou laisser.
4. **Les 5 perchoirs restants** (section 3) : paliers dans les gabarits du générateur (touche d’autres îles), ou compter le
   grappin dans l’audit, ou les retirer de la grille.
5. **Volée de paliers** : 6 m par palier, genre `wall`. Une colonne de blocs en colimaçon, pas un escalier dessiné.
6. **Statue du Navigateur** : une volée autour d’un lieu de patrimoine (question du lot AG toujours ouverte).
7. **`rm-canyon`** : garder le libellé, ou le renommer d’après son tracé réel ; ou tailler un vrai sentier dans le canyon.
8. **Identifiants des deux sorties** : accepter le changement, ou garder l’ancien identifiant sur le repère.
9. **Tour Hale** : 51 paliers jusqu’à 310 m ; long à gravir. Non joué.

## 8. Appliquer le changement

Trois scripts rejouables ont produit la copie mesurée. Ils sont gardés dans
`production/qa/evidence/isles-lot-al-20261220/proposition/` et s’appliquent, une fois l’accord donné, depuis la racine :
`node <dossier>/apply-code.mjs .`, `node <dossier>/apply-data.mjs .` (sans `--gen`, qui est l’essai écarté de la section 1),
`node <dossier>/apply-tests.mjs .`, puis copier `qa-isles-lot-al-20261220.mjs` dans `scripts/`. Ce qu’ils changent :

- **Code** — `app/game/isles/islesBibleWorldZonesV1.ts` : interface `IslesBibleStairRulesV1`, champs `stair` et `rise` de
  `IslesBiblePlaceV1`, `rules.stair`, `ISLES_BIBLE_STAIR_DEFAULT_V1`, fonction `islesBibleStairTopV1`, et deux lignes au début
  de `islesBiblePlaceTileV1`. `scripts/audit-isles-perchoirs-v1.mjs` : `obstacle`, `cause`, `blocage`.
- **Données** — `islesBibleWorldV1.json` : `rules.stair`, la note, `stair` sur 14 lieux (`rise: 2` sur la conduite), `sea`
  retiré de `10.4-guet`, `point` retiré de `4.3-arena` et `5.3-camions`, deux repères. `islesLevelDesignV1.json` : `rm-canyon`.
- **Test existant à adapter** — `tests/isles-lot-aj-perchoirs-lisibilite.test.mjs` fige l’audit du lot AJ (60 / 61,
  `10.4-guet` non tenable, 19 sans accès, 2 sorties sans sol) : ses chiffres attendus passent à ceux de la section 6.
- **Recette navigateur** — `scripts/qa-isles-lot-al-20261220.mjs`, sur le modèle de celle du lot AJ.

`app/game/isles/islesArchipelagoGenV1.ts` et `IslesModeV1.tsx` ne sont pas touchés.

## 9. Vérifications

Tout ce qui suit est mesuré **sur la copie de travail** (branche + les trois scripts de la section 8), pas dans la branche.

- `tests/isles-lot-al-acces-perchoirs.test.mjs` : 5 tests, 5 réussis (option `stair`, 61 / 61 et zone 10.4 bâtie, accès et causes,
  `rm-canyon` et sorties, effet borné). **Dans la branche, sans le changement, ce fichier échoue** (attendu).
- Test adapté : `isles-lot-aj-perchoirs-lisibilite` (chiffres figés de l’audit). Aucun autre test existant n’a eu à changer.
- `node --test tests/isles-*.test.mjs` : 2 407 tests, 2 398 réussis, 9 échecs : les 8 de la ligne de base, plus
  `isles-biomask-network-v3` (« old presentation parsers… »), qui appelle `git show` et échoue parce que la copie n’est pas un
  dépôt git ; il passe dans la branche.
- ESLint sans avertissement sur les fichiers du lot. Vérification de types non lancée.
- Limite de l’option `stair` : la volée suppose que le centre du lieu tombe sur un coin de tuile (`at` pair). Pour un `mast` ou
  une `stack` centrés sur une tuile, le premier palier ne toucherait pas le fût ; l’audit le signalerait (accès « aucun »).

### Captures dans le navigateur (refaites dans la branche après l’application)

`node scripts/qa-isles-lot-al-20261220.mjs` (Chromium sans écran, rendu logiciel, de jour, zoom le plus large : demi-hauteur de
vue 24 m). La recette **lit le sujet dans le jeu qui tourne** (crochet `ground`) au lieu de le supposer : les décalages écrits à
la main tombaient à 2 ou 4 m du lieu réel, d’où les cadrages manqués du premier passage. Aucune erreur de page.
`verification.json` porte, pour chaque vue, la position du chasseur, la tuile sous lui, ce que la grille tient, et ce que la
capture montre. Chaque capture gardée a été regardée ; les autres sont supprimées.

| Capture | Ce qu’elle montre |
| --- | --- |
| `10.4-guet` | Le mât du guet entier (prisme gris de 9 m), le chasseur à son pied, le plancher de caisses, le camp autour. |
| `4.3-parvis` | Le chasseur sur la chaussée (tuile `road`, hauteur 0, y = 0) au fond d’une rue entre des tours ; ligne « Extraction · Parvis sud de la gare centrale ». Le sol ne se voit que dans la découpe ronde autour de lui : la rue est étroite. |
| `1S.1-antenne-volee` | La volée de l’antenne : colonne grise en gradins autour du fût, quatre à cinq paliers, le chasseur sur l’un d’eux ; « Perchoir · Antenne de la mesa du Chef · 32 m ». |
| `5.3-cheminee-grande-volee` | Le haut de la volée de la Grande : gradins beiges contre le fût, cinq paliers sous le chasseur, posé à 102 m. |
| `3.2-conduite` | La marche de la conduite : un bloc beige de 2 m au bout sud. **Le tablier se lit comme une piste claire au sol, pas comme une conduite à 4 m.** |
| `3.2-forage-pied` | Le derrick entier (24 m) et ses trois paliers. |
| `montee-0-pied` à `montee-4-24m` | La montée (ci-dessous) : le derrick entier, le chasseur sur chaque palier puis au sommet. |

Non montré : **la volée de la tour Hale**. Essayée du pied et d’un palier à 160 m : taillée dans le pourtour de la tour, entre
des tours aussi hautes, elle ne donne que des façades. Une cheminée de 120 m ne tient pas dans une vue : on en voit un tronçon.
Non refaites : grande roue, grue, écran, campanile, refuge, colonnes, la Vieille, statue, balise, `5.3-cour`.

### Une volée gravie en jeu, avec les touches

Derrick du forage n° 3 (`3.2-forage`, 24 m). Le chasseur est posé au sol, au pied ; ensuite la recette ne fait que tenir des
touches (ZQSD) vers la tuile suivante et lire son état. Chemin lu dans le monde : sol, paliers à 6, 12 et 18 m, sommet à 24 m.

| Étape | Hauteur au-dessus du sol | Durée |
| --- | --- | --- |
| Palier 1 | 6 m | 2,9 s |
| Palier 2 | 12 m | 2,7 s |
| Palier 3 | 18 m | 2,7 s |
| Sommet du mât | 24 m | 2,6 s |

Les quatre assertions tiennent : chaque palier atteint avec les touches seules, hauteur croissante, arrivée à la hauteur écrite,
et la grille tient le perchoir `3.2-forage` à l’arrivée (pas au pied). À l’écran, la ligne « Perchoir · Derrick du forage n° 3 »
s’affiche dès le palier de 12 m (la moitié de la hauteur écrite, règle du lot AE). Une seule volée a été gravie ; les 13 autres
ne le sont que par la mesure de l’audit.

### Aspect de la volée (jugement)

**Lisible, pas beau.** On comprend d’un coup d’œil qu’on peut monter : des gradins francs qui tournent autour du fût. Mais c’est
un empilement de prismes du même ton que le fût (gris sur le derrick et l’antenne, beige sur la cheminée) : le derrick et
l’antenne se lisent comme des piliers de béton à redans, pas comme un treillis ou une antenne avec une échelle. Rien ne dit
« échelle », « passerelle » ou « métal ». La marche de la conduite se lit comme une caisse posée là. À reprendre par un genre de
tuile ou un décor propre (barreaux, garde-corps, teinte), si l’on veut que la forme dise ce qu’elle est.

## 10. Limites

- Un seul perchoir a été monté et tenu en jeu (le derrick) ; pour les autres, l’audit reste une mesure sur les tuiles.
- Le grappin, le bond du chasseur et les treillis ne sont toujours pas comptés par l’audit.
- La proue des coques (`hull`) reste en escalier : non fait, faute de temps.
- Culture yautja : rien d’ajouté ; fiche de relecture non remplie. Performance non mesurée. Vérification de types non lancée.
