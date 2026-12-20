# The Isles — lot AN : îlots et volées (20 décembre 2026)

Story : `ISLES-LOT-AN`. Suite directe du lot AL (`ISLES_LOT_AL_ACCES_PERCHOIRS_20261220.md`), dont il reprend ce qui restait
ouvert : l’aspect de la volée de paliers, les perchoirs des îlots hors de la grille en jeu, cinq perchoirs sans accès, la proue
des coques.

## 0. Note d’avancement (à lire en premier)

**État : le changement est appliqué dans la branche `claude/isles-lot-an-ilots-volees-1220`, non commité.**

| Objectif | État |
| --- | --- |
| 1. Habillage des volées | Fait (code, données, test). Vu en navigateur : **lisible à moitié**, voir le jugement de la section 7. |
| 2. Perchoirs des îlots dans la grille en jeu | Fait dans le module pur et les données ; `IslesModeV1.tsx` et l’hôte ne sont pas touchés. |
| 3. Cinq perchoirs sans accès | **2 sur 5** (`em-tours`, `hl-phare`). 3 non faits (`hp-tour`, `eb-parking`, `sh-phare`) : section 3. |
| 4. Proue des coques | Fait par une courbe (`rules.hull.bowCurve`). Reste une étrave en marches de tuile : section 4. |

Dernier passage (fin du lot) : audit, mesure d’effet, suite de tests complète, ESLint et recette navigateur relancés **après** la
dernière modification des fichiers. Rien n’est commité. Reste à faire : section 8.

## 1. Habillage des volées

Constat du lot AL : une volée est un empilement de blocs `wall` du ton du fût ; un derrick se lit comme un pilier de béton.

Le moteur rend déjà ce qu’il faut ; le lot ne crée ni genre de tuile ni accessoire :

- le genre `rail` (acier sombre `#4b4640` ; la vision thermique le classe « métal », `islesVisionV268`) ;
- le genre `ruin` (pierre `#a39a7c`, « minéral ») ;
- l’accessoire `fence` (lisses et poteaux), qu’une tuile porte par ses champs `prop` et `facing`, comme les clôtures des champs
  du générateur. Un accessoire ne bloque jamais une tuile (`islesPropsV1`).

**Données** (`rules.stair` de `islesBibleWorldV1.json`) :

- `looks` : les habillages, par nom. `passerelle` : `rail` + `fence` (passerelle métallique à garde-corps) ; `pierre` : `ruin`
  (degrés de pierre) ; `beton` : `wall` (redans de béton, l’aspect du lot AL).
- `byShape` : l’habillage par forme. `mast`, `wheel`, `stack`, `rows`, `deck` → `passerelle` ; `block` → `beton`.
- `stairLook` sur un lieu : l’emporte sur la forme. Écrit sur `1S.2-ecran` (`passerelle` : un écran de drive-in est une
  charpente, pas un immeuble), `4.5-campanile`, `NV.1-statue` et `7.4-phare-degres` (`pierre`).

Sans `looks` ni `byShape`, ou pour un nom inconnu, le palier reste le `kind` nu : le monde du lot AL (test).

| Habillage | Volées |
| --- | --- |
| `passerelle` | grande roue, grue de l’ouest, antenne de la mesa, écran du drive-in, derrick, conduite de vapeur, tour de refroidissement, la Grande, la Vieille, colonnes de distillation, balise des Brisants |
| `pierre` | campanile, statue du Navigateur, phare de Highland |
| `beton` | tour Hale, immeuble du toit-refuge |

**Code** (`islesBibleWorldZonesV1.ts`) : `IslesBibleStairLookV1`, `islesBibleStairLookV1(place, rules)`, et la tuile d’un palier
(genre de l’habillage ; accessoire tourné le long du côté de la volée). `islesBibleStairTopV1` n’est pas modifiée : **la
géométrie de la volée est celle du lot AL, tuile pour tuile** (test : mêmes hauteurs, seuls le genre et l’accessoire changent).

**Gravissable** : `rail` et `ruin` sont dans `movement.climbable` de `islesTuningV1.json` (test). L’audit garde les 14 accès du
lot AL, perchoir par perchoir (test : 13 à l’escalade, la conduite au saut).

Limite connue : le garde-corps est posé au milieu du palier (un accessoire se place au centre de sa tuile), pas sur son bord
extérieur. L’angle d’un lieu tourné est ajouté à `facing`, mais aucune volée du monde n’est sur un lieu tourné : non vérifié.

## 2. Perchoirs des îlots dans la grille en jeu

Mesure : `islesLevelDesignPlayPointsV1` ne plaçait que les quinze îles (`islesLevelDesignIslandsV1`) ; l’audit, lui, ajoutait
les îlots de sa propre main et les marquait « hors des points en jeu ». L’hôte (`islesLevelDesignPlayHostV1.ts`, non modifié)
lit tous les points que cette fonction rend, sans filtre par île pour la ligne de contexte et l’embuscade.

**Correction** : `islesLevelDesignPlayV1.json` porte `ilots.roles: ["islet"]` ; `islesLevelDesignPlayLandsV1(rules, inputs)` rend
les quinze îles puis les terres des zones de la bible dont le rôle est dans cette liste ; `islesLevelDesignPlayPointsV1` place
les points de toutes ces terres. Les points des quinze îles sont inchangés et dans le même ordre ; ceux des îlots suivent
(test). Sans `ilots`, les quinze îles seules, comme avant (test).

L’audit lit maintenant « en jeu » dans cette même liste : plus aucun perchoir marqué « îlot, hors des points en jeu ».

Test : le chasseur posé au sommet de la statue du Navigateur → `islesLevelDesignPlayHereV1` rend le perchoir `NV.1-statue`, et
`stepIslesLevelDesignPlayV1` y arme l’embuscade ; avec les règles d’avant, rien n’est lu.

**Non touché, à savoir** : la carte et les marques de l’hôte filtrent par île avec une table `islandOfZone` bâtie sur les quinze
îles seulement (`islesLevelDesignPlayHostV1.ts`, ligne 96). Les points des îlots sont donc lus par la ligne de contexte et
l’embuscade, mais **la carte du chasseur ne les dessinera pas** tant que cette table ne parcourt pas aussi
`islesLevelDesignPlayLandsV1`. C’est le seul changement qu’il faudrait dans l’hôte ; il n’est pas fait (fichier réservé à un
autre lot).

## 3. Les cinq perchoirs sans accès : d’où ils viennent

Le lot AL écrivait : « bâtis par un lieu nommé du générateur, que d’autres îles partagent ». Mesuré
(`node scripts/mesure-isles-lot-an-v1.mjs tours`), c’est faux pour trois d’entre eux :

| Perchoir | Zone | Tampon du générateur | Zones qui portent ce tampon | Zone de la bible ? |
| --- | --- | --- | --- | --- |
| `hp-tour` | 2.2 | `fire-tower` | 2.2 seule | non |
| `em-tours` | 3.2 | `geothermal` | 3.2 seule | oui |
| `eb-parking` | 6.6 | `parking` (tourné de 30°) | 6.6 seule | non |
| `hl-phare` | 7.4 | `lighthouse` | 5.9, 7.4, 10.5 | oui |
| `sh-phare` | 10.5 | `lighthouse` | 5.9, 7.4, 10.5 | non |

Seul le tampon `lighthouse` est partagé (trois phares, dont celui de Steelwater, 5.9, qui n’est pas un perchoir de la grille).

**Pourquoi la bible ne pouvait rien y poser** (lu dans `islesArchipelagoGenV1.ts`) : à l’intérieur d’un lieu nommé, le générateur
rend la tuile du lieu et ne demande rien à la bible (`if (!named && !road) biblePlace(…)`). Les lieux `3.2-tours` et `7.4-phare`
de la bible sont d’ailleurs des repères `existing` : un point d’intérêt, aucune tuile.

**Correction, pour les deux zones que la bible connaît** :

- un lieu `existing` muni de `stair` et de `h` pose les paliers de sa volée, et rien d’autre, dans le pourtour de son emprise
  (l’emprise est la structure du générateur plus une tuile autour) ;
- le générateur reçoit un crochet `over` (`IslesArchipelagoBibleV1`) qu’il interroge **dans** un lieu nommé, avant de rendre la
  tuile du lieu. Le crochet n’est donné que si les données ont un tel lieu ; il ne rend que ces paliers.

| Lieu ajouté | Structure du générateur | Volée | Audit |
| --- | --- | --- | --- |
| `3.2-tours-passerelle` | tour de refroidissement ouest, disque de 20 m de rayon, 24 m | passerelle, 3 paliers (18, 12, 6 m) sur son flanc est | `em-tours` : escalade |
| `7.4-phare-degres` | phare, 33 m | pierre, 5 paliers (27 à 3 m) qui partent du flanc nord | `hl-phare` : escalade |

Les positions sont mesurées dans le monde généré, pas supposées : le centre d’une tuile est à un nombre impair de mètres de
l’ancre, d’où des `at` impairs (`[81, -139]`, `[1, 1]`). Le test vérifie dans le monde que le premier palier touche la structure,
un `rise` sous son sommet, et que l’audit atteint le sommet lui-même (`atteint` = `mesure`).

Constat fait en passant, non corrigé : **le phare de Highland est éventré**. Une piste (`mud`, hauteur 0) traverse son fût sur
ses quarts sud-est : 15 tuiles de `pillar` sur les 21 du disque. C’est pourquoi la volée part du flanc nord.

**Les trois qui restent** (`hp-tour`, `eb-parking`, `sh-phare`) : leur zone (2.2, 6.6, 10.5) **n’est pas une zone de la bible**.
Leur donner une volée par les données demande d’y créer une zone de la bible ; une zone de plus change la portée de terre que
le générateur lui réserve, le nombre de zones que comptent plusieurs tests (68 ancres) et la liste des sous-lieux de la grille.
Non mesuré, donc non fait. L’autre voie, des paliers dans le gabarit du générateur (`islesArchipelagoFeaturesV1.ts`), ne
changerait que la zone visée pour `fire-tower` et `parking` (un seul usage chacun, mesuré), mais y écrirait des valeurs en dur ;
pour `lighthouse`, elle changerait aussi le phare de Steelwater. À trancher (section 8).

## 4. Proue des coques

`rules.hull.bowCurve` (2 dans les données) : la demi-largeur de la coque, à la part `s` de la proue, vaut 1 − s^`bowCurve` au
lieu du biseau droit 1 − s. La coque garde sa largeur plus longtemps et se ferme en ogive. Sans la clé (ou à 1), la coque du lot
AH, tuile pour tuile (test). La poupe et les flancs ne changent pas (test) ; l’épave suit la même courbe.

Mesuré dans le monde : caboteur (`3.3`) 10 tuiles changées, chalutier (`13.1`) 4, épave (`BR.1`) aucune (ses 2 tuiles changées
sont celles de la balise).

**Jugement** : l’étrave est plus pleine, moins triangulaire, mais elle reste faite de tuiles carrées de 2 m : sur une coque de
5 tuiles de large, la largeur passe de 5 à 3 puis à 1. On ne peut pas l’adoucir davantage sans un décor (une étrave en accessoire)
ou des tuiles plus fines. Voir la capture (section 7).

## 5. Chiffres de l’audit

`node scripts/audit-isles-perchoirs-v1.mjs`

| | Avant (lot AL, branche) | Après |
| --- | --- | --- |
| Perchoirs tenables | 61 / 61 | 61 / 61 |
| Accès à pied / saut / escalade / aucun | 11 / 6 / 39 / 5 | 11 / 6 / **41** / **3** |
| Perchoirs marqués « hors des points en jeu » | ceux des îlots | **0** |
| Traversées reliées à pied / saut / escalade / nage | 12 / 1 / 11 / 3 | inchangé |
| Sorties à pied / saut / sans sol | 37 / 1 / 0 | inchangé |

## 6. Effet sur le monde généré

`node scripts/mesure-isles-lot-an-v1.mjs effet HEAD --zones=2.2,6.6,10.5,5.9` : bible d’avant (révision git) contre fichiers
présents, genre, hauteur et accessoire de chaque tuile, dans un carré de (portée en mer + 60 m) autour des 68 ancres de la bible
et des quatre zones hors bible nommées. 9 177 408 tuiles comparées, **106 changées, dans 14 zones** :

| Zone | Tuiles | Ce qui change |
| --- | --- | --- |
| 1N.4, 1N.6 | 6, 6 | `wall` → `rail` + garde-corps |
| 1S.1, 1S.2 | 8, 3 | idem |
| 3.2 | 7 | 4 paliers habillés (derrick, conduite) ; 3 paliers neufs au pied de la tour (`road` → palier) |
| 3.3, 13.1 | 10, 4 | proue (eau → pavois, pavois → pont) |
| 4.5, NV.1 | 7, 4 | `wall` → `ruin` |
| 5.3, 5.4 | 17, 17 | `wall` → `rail` + garde-corps |
| 7.4 | 5 | roche → degrés de pierre |
| 12.3, BR.1 | 10, 2 | `wall` → `rail` + garde-corps |

Aucune tuile changée dans les 58 autres zones, dont 2.2, 6.6, 10.5 et 5.9. Les volées `beton` (tour Hale, refuge) ne changent
pas. Le test du lot refait la mesure (zones touchées en entier, les autres une tuile sur seize) et vérifie que chaque tuile
changée est dans l’emprise d’un lieu touché.

Un défaut évité, mesuré : ajouter un lieu au milieu de la liste d’une zone décalait le rang des lieux suivants, et ce rang sème
leur éparpillement (74 caisses déplacées dans 3.2). Les volées posées par-dessus un lieu nommé sont donc rangées en fin de liste.

## 7. Vérifications

Mesuré dans la branche, après la dernière modification :

- `tests/isles-lot-an-ilots-volees.test.mjs` : 6 tests, 6 réussis (habillage, volée par-dessus un lieu nommé, audit figé, îlots
  dans la grille, proue, effet borné).
- Tests existants adaptés aux nouveaux chiffres : `isles-lot-al-acces-perchoirs` (accès 39 → 41 et 5 → 3, liste des volées,
  liste des perchoirs fermés, genre d’un palier lu dans l’habillage) ; `isles-lot-aj-perchoirs-lisibilite` (mêmes chiffres
  d’accès ; tuiles changées de la zone 3.3 : 43 → 45, la proue).
- `node --test tests/isles-*.test.mjs` : 2 450 tests, 2 442 réussis, **8 échecs, ceux de la ligne de base** (gravures numérotées,
  « the plan is drawn from the generated world », `isles-boss-hit-feedback-v1`, « eye-level surfaces… », « each listed glyph… »,
  `isles-lot-z-marques-verifiables`, `isles-season-leaderboard-v1`, « the five runtime files exist… »).
- Deux échecs causés par le lot ont été corrigés en route : `isles-bible-world-zones` casse volontairement le deuxième lieu de la
  zone 7.4 (les deux lieux neufs sont donc rangés en fin de zone) ; `isles-lot-ah-ilots-bateaux` exige que les valeurs par défaut
  du code soient celles des données (`bowCurve: 2` ajouté à `ISLES_BIBLE_HULL_DEFAULT_V1`).
- ESLint sans avertissement sur les fichiers du lot. Vérification de types non lancée (consigne).

### Captures dans le navigateur

`node scripts/qa-isles-lot-an-20261220.mjs` (Chromium sans écran, rendu logiciel, de jour, zoom le plus large). La recette lit le
sujet dans le jeu qui tourne. Aucune erreur de page ; les six assertions de `verification.json` tiennent. Chaque capture gardée
a été regardée ; `production/qa/evidence/isles-lot-an-20261220/`.

| Capture | Ce qu’elle montre |
| --- | --- |
| `1S.1-antenne-passerelle` | La passerelle de l’antenne : une rampe sombre qui monte le long du fût, ses garde-corps visibles en haut ; le chasseur dessus à 26 m ; « Perchoir · Antenne de la mesa du Chef · 32 m · embuscade prête ». |
| `3.2-forage-passerelle`, `montee-0-pied` à `montee-4-24m` | Le derrick et sa passerelle : un coin sombre appuyé au fût, deux garde-corps. Le chasseur sur chaque palier puis au sommet. |
| `BR.1-balise-passerelle` | La balise des Brisants, sa courte passerelle et un garde-corps au pied. |
| `3.2-tours-passerelle` | Entre les deux tours de refroidissement : la passerelle neuve, un coin sombre contre la tour ouest. Petit dans l’image. |
| `7.4-phare-degres` | Les degrés de pierre du phare de Highland : des blocs beiges en gradins contre le fût, la maison du gardien devant. |
| `NV.1-statue-perchoir` | **Un perchoir d’îlot lu par la grille** : le chasseur sur le plus haut degré de pierre de la statue (24 m), bandeau « Îlot du Navigateur », ligne « Perchoir · Statue du Navigateur · 24 m · vue sur Îlot du Navigateur · embuscade prête ». |
| `3.3-caboteur-proue` | La proue du caboteur : le pavois se resserre de 5 tuiles à 3 puis à 1. |

Non gardée : le campanile (`pierre`), pris d’un palier à 24 m entre les tours d’Uptown : on ne voit que des façades.
Non prises : grande roue, grue, écran, la Grande, la Vieille, colonnes, conduite, tour Hale, refuge, chalutier, épave.

### Une volée habillée gravie avec les touches

Derrick (`3.2-forage`), paliers `rail` : 6 m en 2,7 s, 12 m en 2,7 s, 18 m en 2,7 s, sommet à 24 m en 2,7 s ; la grille tient
le perchoir à l’arrivée, pas au pied. Un premier passage, lancé pendant que la suite de tests tournait, s’était arrêté au
palier de 12 m (écart de 1,09 m au centre de la tuile) ; relancé seul, il passe. Une seule volée gravie, comme au lot AL.

### Aspect (jugement)

**Mieux, pas réglé.**

- La pierre fonctionne : statue et phare montrent des degrés francs d’un ton distinct du fût.
- La passerelle ne se lit pas comme prévu. Le moteur dessine le genre `rail` comme un sol ouvert en pente
  (`OPEN_GROUND` de `islesTerrainSurfaceV1`) : les paliers deviennent **une rampe sombre continue** appuyée au fût, pas des
  paliers d’acier. Les garde-corps sont bien là et disent « on monte ici ». Mais le chasseur, lui, grimpe toujours des marches
  de 6 m : **l’image (une rampe) et le déplacement (des paliers) ne disent plus la même chose.**
- Le fût n’a pas changé : un derrick reste un prisme de béton. Le lot habille la volée, pas la structure.
- La proue reste en marches (section 4).

Vu en passant, non expliqué : une flaque bleue au pied du derrick sur `montee-0-pied`.

## 8. À trancher par l’utilisateur

1. **Les trois perchoirs restants** (`hp-tour`, `eb-parking`, `sh-phare`) : créer une zone de la bible pour 2.2, 6.6 et 10.5
   (puis un lieu `existing` + `stair`, comme pour 3.2 et 7.4), ou des paliers en dur dans les gabarits du générateur, ou les
   laisser au grappin.
2. **Genre `rail` pour le métal** : rendu en rampe continue (section 7), alors qu’on grimpe des paliers. Trois choix, chacun une
   ligne dans `rules.stair.looks` sauf le dernier : garder la rampe ; revenir à un genre en prisme (`wall`, `pillar`) avec le
   seul garde-corps ; ou créer un genre « acier » en prisme, à rendre partout.
3. **Garde-corps au centre du palier** : acceptable, ou accessoire neuf posé sur le bord.
4. **Tour Hale et refuge** : laissés en béton (immeubles). La tour Hale porte 51 paliers ; une échelle de secours métallique
   (`passerelle`) est un choix d’une ligne dans les données.
5. **Statue du Navigateur** : des degrés de pierre autour d’un monument (question du lot AG toujours ouverte).
6. **Phare de Highland éventré par une piste** (section 3) : défaut du générateur, hors du lot.
7. **Carte du chasseur sur les îlots** (section 2) : une ligne à changer dans l’hôte, réservé à un autre lot.
8. **Proue** : garder la courbe 2, ou attendre un décor d’étrave.

## 9. Limites

- Culture yautja : rien d’ajouté (ni geste, ni dialogue, ni sprite) ; fiche de relecture non remplie.
- Performance non mesurée. Vérification de types (`tsc`) non lancée, par consigne.
- Le grappin, le bond du chasseur et les treillis ne sont toujours pas comptés par l’audit.
- L’audit compte un perchoir « atteint » dès qu’une tuile assez haute de son emprise l’est : un palier haut suffit. Le test du
  lot exige le sommet pour les deux volées neuves ; pour les 14 du lot AL, seulement la hauteur de besoin, comme avant.

## Relecture avant fusion : la passerelle garde le gradin en prisme

Le texte ci-dessus décrit une passerelle de genre `rail`. À la relecture des captures, ce genre se dessine en rampe sombre et le
derrick ne montrait plus ses paliers ; le genre `roof`, essayé ensuite, le dessinait en immeuble à fenêtres. La passerelle
revient donc au genre `wall` du lot AL (gradins francs), et ne se distingue que par son garde-corps (`prop: fence`). Les
captures du dossier de preuves sont celles de ce réglage. Un vrai habillage métal demande un genre de tuile neuf dans le
rendu : décision laissée à l'utilisateur.
