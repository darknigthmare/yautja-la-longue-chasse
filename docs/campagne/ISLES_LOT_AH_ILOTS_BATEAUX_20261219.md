# The Isles — lot AH : lieux des îlots dessinés, bateaux à quai (19 décembre 2026)

Story : `ISLES-LOT-AH`. Suite du lot AG (`ISLES_LOT_AG_PORTS_ILOTS_20261219.md`, section 6 et captures), qui laissait
deux limites : les lieux des cinq îlots ne posaient aucune tuile, et les bateaux à quai se lisaient comme des bancs de sable.

Données : `islesArchipelagoV1.json`, `islesBibleWorldV1.json`, `islesAltarFragmentsV211.json`.
Code : `islesBibleWorldZonesV1.ts` (forme `hull`, sol d’un `deck`, liste des zones nivelées), `islesArchipelagoGenV1.ts`
(nivellement, une dizaine de lignes). `IslesModeV1.tsx` n’est pas touché.
Tests : `tests/isles-lot-ah-ilots-bateaux.test.mjs` (7 tests). Recette : `scripts/qa-isles-lot-ah-20261219.mjs`.

## 1. Les cinq îlots

### Ce qui a été fait

1. **Une zone par îlot dans les données de l’archipel** (`islets[].zones`) : `NV.1`, `BR.1`, `GR.1`, `CE.1`, `PE.1`, au
   centre de l’îlot, genre `none` (aucun lieu nommé). L’identifiant et l’ancre sont ceux du plan de `islesBibleWorldV1.json`.
   Le générateur a maintenant une ancre : les lieux sont posés.
2. **Les données seules ne suffisaient pas.** Avec une zone `none`, le générateur pose les lieux au niveau de la mer mais
   laisse le relief naturel de l’îlot (3 à 6 m) : l’esplanade du Navigateur se retrouvait au fond d’une fosse de 6 m, et un
   perchoir de 7 m ne dominait que de 4 m. Ajout au générateur : le sol d’une zone d’îlot (rôle `islet` du monde) est
   nivelé jusqu’à son lieu de terre le plus lointain, puis rejoint le relief naturel sur `rules.isletBlendMeters` (120 m).
   Rien d’autre n’est nivelé : les autres zones `none` du monde ne changent pas.
3. **Trois lieux « en mer » étaient à l’intérieur des terres.** Les plans ont été écrits pour des îlots de 200 m de rayon ;
   à l’échelle du monde (× 4) le rivage est à 400–1 200 m de l’ancre. Le débarcadère du Navigateur, l’épave des Brisants
   et la cale du Rocher aux Mouettes ont été déplacés au rivage mesuré dans le monde généré (voir section 3).
4. **Fragments d’autel F46 à F50** : leur champ `zone` portait l’identifiant de l’îlot (`navigator`…) ; il porte maintenant
   celui de la zone (`NV.1`…), que `placeAt` renvoie désormais. Positions inchangées.

### Effet mesuré sur le monde généré (avant = données du lot AG)

Carré de (rayon de l’îlot + 600 m) autour de chaque îlot, tuile par tuile :

| Îlot | Tuiles changées | Jusqu’à (terre) | Dont lieux | Sol dans l’anneau 0–240 m |
| --- | --- | --- | --- | --- |
| Navigateur | 63 341 | 284 m | dalle 1 040, bâti 116, pilier 4, boue 161, ponton 40 (en mer, à 590 m) | 0 m, puis 3 à 6 m |
| Brisants | 52 999 | 260 m | buttes, boue 289, herbe 212, bâti 18 (épave, en mer, à 650 m), pilier 4 | 0 m hors buttes |
| Rocher aux Mouettes | 36 614 | 216 m | buttes, boue 296, sable 36, caisses 10, bâti 8, ponton 19 (en mer, à 408 m) | 0 m hors buttes |
| Cendres | 42 937 | 249 m | lave → roche 1 224, bâti 54, caisses 31, pilier 4 | 0 m hors lieux |
| Petite Ember | 32 167 | 209 m | lave → jungle 2 619, palmiers 841 | 0 m hors lieux |

- La grande majorité des tuiles changées sont de la roche qui reste de la roche, plus basse (nivellement).
- **Rivage inchangé** : le nombre de tuiles de terre ne change que par les trois lieux en mer (+40, +18, +19).
- **Ailleurs : rien.** 4 042 918 tuiles échantillonnées (une sur 12 dans chaque sens, hors îlots et hors des deux ports) :
  0 changée. Les 102 ancres d’avant gardent leur position et leur altitude ; 5 ancres nouvelles (107).
- Hauteurs relevées : statue 30 m, balise 14 m, rocher des nids 8 m, bouche éteinte 7 m, aiguille de basalte 9 m, mât des
  capteurs 6 m, rocher du nord 6 m ; le cairn (8 × 8 m, 3 m écrits) culmine à 2,5 m (échantillonnage par tuile).
- Un disque de boue de 20 m de rayon est posé à l’ancre de chaque zone `none` (règle existante du générateur), là où aucun
  lieu ne le couvre : visible autour de la balise des Brisants et de la cabane du pêcheur.

## 2. Les bateaux à quai

### Pourquoi ils se lisaient comme des bancs

Une forme `mast` en mer est un pilier sur une dalle `road` posée à 0 m. `road` est un sol ouvert : la scène le dessine en
pente douce jusqu’au fond de l’eau, dans une teinte proche du sable. Seuls les genres bâtis (`building`, `wall`, `pillar`…)
ont des faces franches ; `building` a en plus une rangée de fenêtres.

### Ce qui a été fait

- **Forme nouvelle `hull`** (une douzaine de lignes dans `islesBiblePlaceTileV1`, décrite dans `shapes.hull`) : coque qui se
  resserre vers l’étrave (extrémité +u), pavois à faces franches autour d’un pont, passerelle à l’arrière, mât de `h` mètres
  au milieu si le lieu a une hauteur, une coupée d’une tuile dans le pavois côté +v. Réglages dans `rules.hull`.
- **Caboteur (3.3) et chalutier (13.1)** : `mast` → `hull`, pont `rail` (teinte sombre). Le caboteur est décalé d’un mètre
  vers l’est (`at` 290 → 291) pour tomber sur la grille des tuiles (coque symétrique). Mâts inchangés : 16 m et 14 m.
- **Forme `deck`** : elle lit maintenant `ground` quand il est écrit (dalle `road` sinon : aucun ponton existant ne
  l’écrivait, aucun ne change). Les deux pontons flottants des ports, le débarcadère du Navigateur et la cale du Rocher aux
  Mouettes ont le sol `rail`.

Effet mesuré aux ports (carré de 600 m autour de l’ancre) : Vieux Port 253 tuiles changées, Northwick 182 (dalle → pont,
pavois, passerelle, et de l’eau rendue autour de l’étrave).

## 3. Valeurs nouvelles, à faire valider

1. `rules.isletBlendMeters` : **120 m**.
2. `rules.hull` : franc-bord **2,5 m**, pont **1,5 m**, pavois `building`, étrave sur **30 %** de la longueur, passerelle de
   **8 % à 32 %** de la longueur depuis la poupe, haute de **6 m**, coupée de **2 m**.
3. Pont des bateaux et sol des pontons flottants : `rail`.
4. Positions déplacées : débarcadère du Navigateur `[-200, 60]` → `[-590, 0]` ; épave du caseyeur `[90, 120]` →
   `[244, 603]` ; cale du Rocher aux Mouettes `[60, 70]` → `[288, 288]`, tournée de 45° ; caboteur `[290, -130]` →
   `[291, -130]`. Les points de jeu (transport, couvert) suivent leur lieu.
5. Le sol des îlots descend à 0 m autour de leurs lieux (il était à 3 ou 6 m).
6. Cinq zones nouvelles dans le monde : le bandeau de lieu affiche « NV.1 Îlot du Navigateur », etc.

## 4. Vérifications

- `tests/isles-lot-ah-ilots-bateaux.test.mjs`, 7 tests : zone de chaque îlot, lieux posés (aucun avant, tous après),
  perchoirs à leur hauteur écrite sur un sol à 0 m, lieux en mer sur l’eau au bord du rivage, effet borné (rivage, ancres,
  rien au-delà du nivellement), forme `hull` pilotée par les données, coques et pontons dans le monde généré.
- `tests/isles-lot-ag-ports-ilots.test.mjs` adapté : sa liste des îlots était « ceux sans zone » ; elle est « ceux dont
  la seule zone est sans lieu nommé ». Aucune autre assertion modifiée.
- `node --test tests/isles-*.test.mjs` : 2 380 tests, 2 372 réussis, 8 échecs, les mêmes qu’avant le lot.
- ESLint sans avertissement sur les fichiers touchés. Vérification de types non lancée.

## 5. Captures dans le navigateur

`node scripts/qa-isles-lot-ah-20261219.mjs` (Chromium sans écran, rendu logiciel, de jour). 19 captures dans
`production/qa/evidence/isles-lot-ah-20261219/` ; `verification.json` ne relève aucune erreur de page.

Ce qu’on y voit :

- **Caboteur** (`3.3-caboteur`, `3.3-caboteur-poupe`) : une coque grise à faces franches, percée d’une rangée de fenêtres
  sombres, un pont sombre à l’intérieur, une étrave en pointe, le mât et la passerelle à l’arrière. Ce n’est plus un banc
  de sable. Ce n’est pas un bateau convaincant non plus : l’étrave est un escalier de blocs de 2 m, le pavois est épais
  de 2 m, et les fenêtres du genre `building` font penser à un bâtiment long.
- **Chalutier** (`13.1-chalutier`, `-poupe`) : même lecture, plus petit ; la tuile de pointe a un toit clair.
- **Barge** (`3.3-barge`) : la cabine est inchangée ; le ponton est une bande brun sombre, distincte du sable, mais toujours
  à bords doux (sol ouvert), pas des planches.
- **Navigateur** : le panneau est un petit bloc gris sur la roche plate ; l’esplanade est une dalle brune, l’ombre de la
  statue la traverse (le pilier est hors cadre) ; le débarcadère est une bande brune du rivage vers le large.
- **Brisants** : l’épave est un bloc gris à fenêtres dans l’eau, près du rivage : construite, pas lisible comme une épave.
  La balise : disque de boue et ombre du pilier.
- **Rocher aux Mouettes** : les casiers sont des caisses de bois, bien lisibles ; la cale est une bande brune dans l’eau.
- **Cendres** : la station d’ARGOS est bâtie (blocs gris, gardes présents, qui engagent le chasseur) à côté de la lave.
- **Petite Ember** : le cratère est une palmeraie dense sur l’ancienne lave.
- **Buttes** (`BR.1-rocher-nord`, `GR.1-rocher`, `CE.1-bouche`, `PE.1-aiguille`) : **on ne les distingue pas.** Une butte
  est de la roche en pente douce sur de la roche ; vue de dessus, seule la bordure d’herbe de l’emprise se voit (Brisants,
  Mouettes), et rien pour la bouche éteinte ni pour l’aiguille. Leur hauteur est mesurée dans le monde généré, pas vue.

## 6. Limites et reste à faire

- **Buttes illisibles à l’écran** (ci-dessus). Y remédier demande un genre de sol ou un rendu propre aux buttes ; une
  aiguille en pilier (`mast`) se lirait mieux mais ne se gravit plus à pied : à trancher.
- **Coques** : teinte de coque limitée aux genres de tuile existants (pas de teinte par lieu) ; pas de proue arrondie.
- **Monter** au mât, sur le pont (par la coupée) ou sur une butte n’a pas été joué. Le pavois est un genre bâti : on ne le
  franchit pas à pied ailleurs qu’à la coupée.
- **Épave des Brisants** : toujours un `block`. Elle est trop petite (14 × 5 m) pour la forme `hull`.
- **Cinq ancres nouvelles** : elles entrent dans `sites` du monde (carte, lignes, gens par zone). Seul l’affichage du
  bandeau a été vu ; la carte et les tables de gens n’ont pas été vérifiées en jeu. Les gardes vus aux Cendres n’ont pas
  été comparés à l’état d’avant.
- **Statue du Navigateur** : question du lot AG (perchoir de 30 m sur un lieu de patrimoine) toujours ouverte.
- **Culture yautja** : aucun geste, rite ni objet yautja ajouté ; fiche de relecture non remplie.
- **Performance** : non mesurée. 29 lieux d’îlots de plus sont dessinés.
- **Dossier des captures** : `production/qa/evidence/` est hors de l’extraction partielle du dépôt de travail.
- Document du lot AG non modifié : sa section 6 décrit encore les îlots comme non dessinés.
