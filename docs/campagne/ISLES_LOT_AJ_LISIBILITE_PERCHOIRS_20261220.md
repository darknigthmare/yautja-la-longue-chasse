# The Isles — lot AJ : ce qui est écrit doit se voir et se tenir (20 décembre 2026)

Story : `ISLES-LOT-AJ`. Suite des lots AC (grille), AE (grille en jeu) et AH (îlots, bateaux), dont il reprend trois limites :
perchoirs jamais mesurés, buttes illisibles, épave en bloc à fenêtres.

Données : `islesBibleWorldV1.json`, `islesLevelDesignV1.json`. Code : `islesBibleWorldZonesV1.ts` (options de la forme
`mound`, épave de la forme `hull`). `IslesModeV1.tsx` n’est pas touché.
Outils : `scripts/audit-isles-perchoirs-v1.mjs`, `scripts/qa-isles-lot-aj-20261220.mjs`.
Tests : `tests/isles-lot-aj-perchoirs-lisibilite.test.mjs` (7 tests).

## 1. Audit mesuré de la grille

`node scripts/audit-isles-perchoirs-v1.mjs [--tout] [--json f] [--ref HEAD] [--iles a,b]` (environ une minute). Il lit, il ne
tranche rien.

- **Monde mesuré** : celui du jeu (ceintures de végétation, cultures, lieux de la bible), sans les lieux souterrains ni Nihon.
- **Tenable** : une tuile de l’emprise du perchoir où le chasseur, posé, satisfait la règle du lot AE, appelée telle quelle
  (`islesLevelDesignPlayHeightV1` ≥ `islesLevelDesignPlayPerchNeedV1`).
- **Accès** : parcours tuile à tuile depuis le bord d’une fenêtre de 60 m autour de l’emprise, avec les valeurs de
  `islesTuningV1.json` : marche (0,6 m), saut (environ 2,07 m), escalade (genres `climbable`, 12 m par face ; arbres 50 m et
  roche 30 m par les prises de `islesVerticaliteV1.json`). **Non comptés : le grappin, le bond du chasseur, les treillis.**
- **Traversées** écrites sur deux zones ou plus : les ancres sont-elles reliées dans un couloir de 150 m autour de leur ligne.
- **Sorties** : sol où se tenir dans le rayon, et moyen d’y arriver.

### Perchoirs

112 entrées : 51 structures de la verticalité (posées par le monde, non mesurées), 61 mesurées, dont 5 d’îlots.

| | Avant | Après |
| --- | --- | --- |
| Tenables | 53 / 61 | **60 / 61** |
| Non tenables | 8 | 1 (`10.4-guet`) |
| Accès à pied / saut / escalade / aucun | 11 / 7 / 18 / 17 | 11 / 5 / 25 / 19 |

| Perchoir | Avant (écrit · besoin · mesuré) | Cause | Correction | Après |
| --- | --- | --- | --- | --- |
| `em-tours` Tours de refroidissement | 24 · 12 · 0 m | lié au repère de la centrale, un toit plat de 15 m : rien ne domine | repère `3.2-tours` sur les tours bâties par le lieu | 24 m, accès aucun |
| `5.3-cheminee-grande` | 120 · 60 · 12 m | la voie ferrée passe sur le fût : il n’était pas bâti | cheminée déplacée `[40, 150]` → `[160, 150]` | 120 m, accès aucun |
| `11.1-campanile` | 22 · 11 · 3,5 m | une route passe sur le mât : il n’était pas bâti | déplacé `[100, -4]` → `[116, -40]`, contre l’église | 22 m, escalade |
| `fi-dome` Dôme radar | 12 · 6 · 3 m | lié au repère de l’ancre ; le dôme est 106 m au sud | repère `13.2-dome` sur le dôme | 18 m, escalade |
| `sh-mats` Mâts du Meridian | 24 · 12 · 10,5 m | placé à l’ancre ; le château du cargo est à 110 m | repère `10.3-mats` sur le château (15 m) | 15 m, escalade |
| `sm-cypres` Cyprès doyen | 38 · 19 · 10 m | aucun arbre de plus de 10 m autour de l’ancre | hauteur écrite 38 → 20 m | 10 m pour 10, escalade |
| `tg-baobab` Baobab | 22 · 11 · 9 m | aucun arbre de plus de 9 m | hauteur écrite 22 → 18 m | 9 m pour 9, escalade |
| `10.4-guet` Guet | 9 · 4,5 · 1 m | **aucun lieu de la zone 10.4 n’est bâti** (ni cabane, ni mât) | non corrigé | non tenable |

- Les deux arbres sont tenus **à la limite exacte** : une autre graine de végétation peut les faire retomber.
- **19 perchoirs tenables sans accès à l’escalade seule** : des fûts ou des façades de plus de 12 m sans palier (grande roue,
  grue de l’ouest, antenne de la mesa, écran du drive-in, tour des forestiers, derrick, tours de refroidissement, tour Hale,
  campanile de l’université, toit-refuge, les deux cheminées de 120 m, parking aérien, phares de Highland et des Shallows,
  colonnes de distillation, statue du Navigateur, balise des Brisants) et la conduite de vapeur (tablier `road`, genre non
  gravissable, à 4 m). Le texte de la Grande dit « grimpable au grappin, palier par palier » : à jouer.
- Cinq perchoirs sont tenus par un arbre voisin, pas par leur lieu : `8.4-fanal`, `9.8-plateforme`, `14.4-affut`,
  `sm-cypres`, `tg-baobab`.
- **Les perchoirs des cinq îlots ne sont pas des points en jeu** : `islesLevelDesignPlayPointsV1` ne parcourt que les quinze
  îles. L’audit les mesure ; le jeu ne les annonce pas. Non corrigé (touche l’hôte de la grille).

### Traversées (inchangées par le lot)

49 traversées hors liaisons entre îles ; 22 écrites sur une seule zone (non mesurées). Sur les 27 autres : 11 à pied, 1 au
saut (`hc-lagon`), 11 à l’escalade, 3 à la nage (`sm-bayous`, `sh-passes`, `sh-ponts`), **1 non reliée** : `rm-canyon`
(Redmesa, 12 km), dans un couloir de 150 m. Un sentier qui demande l’escalade : `em-lacets`, `hc-corniche`, `fi-piste`.
Le couloir suit la ligne droite des ancres : un sentier qui s’en écarte de plus de 150 m est compté non relié à tort.

### Sorties (inchangées)

38 sorties : 35 à pied, 1 au saut (`ember-tunnel`), **2 sans sol** : `4.3-arena` et `5.3-camions`, dont le rayon de 30 m
tombe entièrement sur un toit. À déplacer vers le parvis : non fait.

## 2. Buttes lisibles

La forme `mound` reçoit des options, toutes facultatives ; sans elles la butte reste le dôme d’avant (test) :
`stone` (genre de tuile), `crown` (genre du sommet), `plateau` (part du rayon en sommet plat), `tiers` (flanc en gradins
francs), `crater` (part du rayon creusée), `ramp` (direction d’une rampe laissée dans le flanc). Réglages dans `rules.mound`.

Le moyen : la scène dessine en **face franche** un ressaut de plus de 7 m entre deux sols ouverts (`cliffMeters`) ; en
dessous, c’est une pente. Il n’existe ni basalte ni obsidienne dans les genres de tuile ; `rail` sert de teinte sombre
(comme les pontons du lot AH), `snow` de couronne claire.

| Butte | Avant | Après |
| --- | --- | --- |
| Aiguille de basalte (PE.1) | dôme de roche, 9 m | `rail`, plateau 0,5, un gradin de 9 m, rampe à l’ouest |
| Bouche éteinte (CE.1) | dôme de roche, 7 m | `rail`, plateau 0,75, bouche 0,4 (fond à 3 m), deux gradins, rampe au sud |
| Rocher des nids (GR.1) | dôme de roche, 8 m | plateau 0,55, un gradin de 8 m, couronne `snow`, rampe au sud-est |
| Rocher du nord (BR.1) | dôme de roche, 6 m | **8 m**, plateau 0,5, un gradin, rampe au sud |
| Rocher du sud (BR.1) | dôme de roche, 4 m | `rail`, plateau 0,5, un gradin de 4 m, rampe au nord |

Toutes se gravissent (test : genre gravissable, ressaut dans la portée de l’escalade). Les trois perchoirs gardent leur
hauteur ; l’accès mesuré passe de « saut » à « escalade » pour l’aiguille et la bouche.

## 3. Épave et coques

- **Épave des Brisants** : `block` → `hull` marqué `wreck` (`rules.hull.wreck`) : coque cassée en deux moitiés décalées de
  2 m, une rangée d’eau entre elles, l’avant au ras de l’eau (0,5 m) sans pont, l’arrière à 1,5 m autour d’un reste de pont,
  un reste de passerelle à la hauteur écrite (2,5 m), pas de mât, genre `ruin`. Emprise 14 × 5 → 18 × 8 m, angle 30° → 0°.
- **Coques** : pavois `building` → `wall` : faces franches sans rangée de fenêtres. La passerelle reste un `building`.
- **Étrave non affinée** : à 2 m par tuile, elle reste un escalier de blocs.

## 4. Effet mesuré sur le monde généré

Avant = données du lot AH reconstruites. Carré de (portée de la zone + 60 m) autour de chaque ancre, tuile par tuile :

| Zone | Tuiles changées | Zone | Tuiles changées |
| --- | --- | --- | --- |
| PE.1 | 64 | 5.3 | 133 |
| CE.1 | 196 | 11.1 | 40 |
| GR.1 | 347 | 3.3 | 43 |
| BR.1 | 704 | 13.1 | 27 |

Toute tuile changée est dans l’emprise (à 2 m près) d’un lieu touché, ancienne ou nouvelle. Les 107 ancres gardent leur
position et leur altitude. Les trois repères ne posent aucune tuile.

## 5. Valeurs nouvelles, à faire valider

1. `rules.hull.side` : `wall` (était `building`). Teinte beige.
2. `rules.hull.wreck` : cassure de 56 % à 67 % de la longueur, décalage 2 m, avant 0,5 m, arrière 1,5 m, pont 1 m, genre `ruin`.
3. `rules.mound` : demi-largeur de rampe 25°, fond de bouche à 40 % de la hauteur.
4. Les réglages des cinq buttes (tableau ci-dessus), dont **le rocher du nord porté de 6 à 8 m** et trois buttes en `rail`.
5. Épave : emprise 18 × 8 m, angle 0°.
6. Déplacements : la Grande `[160, 150]`, le campanile de Solana `[116, -40]`.
7. Trois repères : `3.2-tours`, `13.2-dome`, `10.3-mats` (le bandeau de lieu les nomme).
8. Hauteurs écrites : cyprès doyen 20 m, baobab 18 m.

## 6. Vérifications

- `tests/isles-lot-aj-perchoirs-lisibilite.test.mjs` : 7 tests, 7 réussis (audit figé, forme `mound`, buttes dans le monde,
  épave, coques, effet borné).
- Deux tests adaptés : `isles-bible-world-zones` (coordonnées de la Grande) et `isles-lot-ah-ilots-bateaux` (liste des coques
  à quai : hors épave).
- `node --test tests/isles-*.test.mjs` : 2 402 tests, 2 394 réussis, 8 échecs, les mêmes qu’avant le lot.
- ESLint sans avertissement sur les fichiers touchés. Vérification de types non lancée ici.

## 7. Captures dans le navigateur

`node scripts/qa-isles-lot-aj-20261220.mjs` (Chromium sans écran, rendu logiciel, de jour) : 17 captures dans
`production/qa/evidence/isles-lot-aj-20261220/`, aucune erreur de page relevée. Onze ont été regardées :

- **Aiguille** : un prisme brun sombre à faces franches, avec son ombre. Lisible ; se lit comme un bloc, pas comme une aiguille.
- **Bouche éteinte** : de l’extérieur, une colline brune aux flancs dentelés ; depuis le fond, un cône au centre creusé, net.
- **Rocher des nids** : un bloc gris à falaises, sommet blanc, rampe grise qui y monte. Lisible ; un peu « bunker ».
- **Rocher du nord** : bloc gris à faces franches et ombre. Lisible (il ne l’était pas à 6 m en deux gradins : essai rejeté).
- **Rocher du sud** : butte basse brun sombre sur l’herbe ; se distingue par la teinte, pas par le relief.
- **Épave** : deux tronçons décalés dans l’eau près du rivage, l’un long avec un fond sombre, l’autre bas. Ce n’est plus un
  bloc à fenêtres ; la teinte sable fait penser à un mur de pierre autant qu’à une coque.
- **Caboteur** : pavois beige sans fenêtres, pont sombre, étrave en escalier. Plus de lecture « bâtiment » ; teinte claire.
- **Campanile** : on ne le voit pas dans le cadre (une grande ombre seulement). Sa présence est mesurée, pas vue.
- **Dôme radar** : le chasseur est posé sur le toit d’un grand bâtiment à fenêtres ; le « dôme » est un bloc.
- Non regardées : rampe de l’aiguille, sommet du rocher des nids, pont de l’épave, poupe du caboteur, chalutier, la Grande,
  mâts du Meridian.

## 8. Limites et reste à faire

- `10.4-guet` non tenable : la zone 10.4 ne bâtit aucun de ses lieux. Cause non établie.
- 19 perchoirs sans accès mesuré : paliers à écrire, ou grappin à modéliser dans l’audit.
- Perchoirs des îlots hors des points en jeu ; deux sorties sur un toit ; `rm-canyon` non relié.
- Aucun perchoir n’a été monté ni tenu en jeu : l’audit est une mesure sur les tuiles.
- `rail` et `snow` gardent leurs effets propres (son de pas, traces) sur les buttes : non vérifié.
- Statue du Navigateur : question du lot AG (perchoir sur un lieu de patrimoine) toujours ouverte.
- Culture yautja : rien d’ajouté ; fiche de relecture non remplie. Performance non mesurée.
- Dossier des captures hors de l’extraction partielle.
