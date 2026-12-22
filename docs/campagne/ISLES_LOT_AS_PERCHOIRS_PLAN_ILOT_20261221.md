# The Isles — lot AS : les trois derniers perchoirs montables, le plan d'un îlot avec sa côte (21 décembre 2026)

Story : `ISLES-LOT-AS`. Branche `claude/isles-lot-as-perchoirs-plan-ilot-1221`, depuis `main` (87a2ef2d63). Suite du lot AQ
(`ISLES_LOT_AQ_PHARE_CADRE_20261220.md`, § 3 et § 2). Décisions de l'utilisateur du 21 décembre : « Nouvelles zones de
Bible » pour `hp-tour`, `eb-parking` et `sh-phare`, et « Îlot entier avec côte » pour le plan de chasse.

## 1. Trois zones de la Bible, trois volées

`app/game/data/islesBibleWorldV1.json` passe de 68 à 71 zones. Chaque nouvelle zone a le rôle `plan` et un seul lieu : un
repère `existing` avec `stair`, qui ne pose que les paliers de sa volée par-dessus le lieu nommé. C'est le même schéma que
les bassins de Northwick et du Vieux Port. Aucun `point`, aucune `light`, aucun `people`.

| Zone | Lieu | Perchoir | Habillage | Côté de la volée | Paliers (m au-dessus de la terrasse) |
| --- | --- | --- | --- | --- | --- |
| 2.2 | `2.2-tour-escalier` | `hp-tour` (24 m) | passerelle | nord : la piste 2.5 → 2.2 occupe le sud-ouest | 15, 9, 3 |
| 6.6 | `6.6-parking-escalier` | `eb-parking` (15 m) | béton | est : redans dans la façade sur rue, 20 m à l'est de l'ancre | 9, 3 |
| 10.5 | `10.5-phare-degres` | `sh-phare` (33 m) | pierre | sud : le gué 9.4 → 10.5 occupe tout le nord | 27, 21, 15, 9, 3 |

Les positions ont été mesurées dans le monde généré. Un premier essai côté est ou nord tombait sur les routes, qui
l'emportent sur la Bible.

**Effet sur le monde** (`node scripts/mesure-isles-lot-aq-v1.mjs effet HEAD`) : sur 23 748 059 tuiles comparées autour
des 107 ancres, seules 10 changent, et ce sont toutes des paliers (3 en 2.2, 2 en 6.6, 5 en 10.5). Les 139 routes sont
identiques.

**Audit des perchoirs** (`node scripts/audit-isles-perchoirs-v1.mjs`) : 61 tenables sur 61.

| Accès | Avant | Après |
| --- | --- | --- |
| À pied | 11 | 11 |
| Saut | 6 | 6 |
| Escalade | 41 | 44 |
| Aucun | 3 | 0 |

`hp-tour` est atteint à 24 m sur 24, `eb-parking` à 15 sur 15, `sh-phare` à 33 sur 33.

**Effets de bord.** Les rivaux et Thar-Kesh (`islesBibleSuiteZonesV1`) tirent leurs points de passage parmi toutes les
zones de la Bible, comme pour les zones `plan` déjà en place. Ils peuvent donc passer par 2.2, 6.6 et 10.5, et le tirage
change sur Hollowpine, Eastbank et les Shallows. Le phare des Shallows (33 m) peut devenir un repère dessiné au loin.
Aucun de ces deux effets n'a été mesuré.

## 2. Le plan d'un îlot montre l'îlot entier et sa côte

- `islesLevelDesignPlayMapV1.json` reçoit une clé `cadre.terre` : étendue maximale 3 000 m, pas de 20 m, 64 cellules,
  couleurs.
- `islesLevelDesignPlayMapV1.ts` :
  - `islesLevelDesignPlayMapLandV1` suit la terre case par case à partir des ancres. Il rend `null` si la terre dépasse
    3 km ou touche le bord : les quinze îles gardent donc le cadre du lot AQ.
  - `islesLevelDesignPlayMapGroundV1` produit le masque terre et mer.
  - Avec une terre, le cadre l'englobe. Une marque à plus de `horsTerre.metres` reste accrochée au bord, avec sa
    distance.
- `islesLevelDesignPlayHostV1.ts` lit la terre dans le monde généré (`placeAt`). Il la garde en cache par terre et ne
  rééchantillonne le masque que quand le cadre bouge. `IslesModeV1.tsx` lui passe `archipelago` (une ligne).
- `IslesLevelDesignPlayMapV1.tsx` dessine la terre, la mer et la côte, et pose l'attribut `data-isles-grille-terre`.

Îlot du Navigateur : la terre lue fait 1 680 × 1 660 m. Le cadre l'englobe, et le débarcadère (602 m à l'ouest de la
statue) est dans le plan au lieu d'être accroché au bord.

## 3. Vérification

- `tests/isles-lot-as-perchoirs-plan-ilot.test.mjs` (4 tests). Les tests des lots AJ, AL, AN, AQ, AM, AP et AS passent :
  61 sur 61. Les chiffres figés des lots AJ, AL, AN et AQ suivent les trois nouvelles volées : 41 → 44 accès par
  escalade, 3 → 0 perchoirs sans accès, 16 → 19 volées.
- `tsc --noEmit` : 31 erreurs, comme sur la base, aucune dans les Îles. ESLint `--max-warnings=0` propre sur les
  fichiers touchés.
- Recette navigateur `node scripts/qa-isles-lot-as-20261221.mjs [--avant]` (production `IslesModeV1`, SwiftShader).
  Avant le lot : 6 contrôles sur 6. Après le lot : 11 sur 11. Rapports et captures dans
  `production/qa/evidence/isles-lot-as-20261221/`.
  - Les trois volées sont lues dans le jeu avec 3, 2 et 5 paliers espacés de 6 m ; il n'y en avait aucun avant le lot.
    En 2.2, sur la pente, les hauteurs se lisent 6, 12 et 18 m au-dessus de la tuile la plus basse, soit 3 m sous la
    terrasse.
  - Le plan de l'îlot : il s'ouvre, la côte est dessinée, le cadre mesure au moins 1 660 m, aucune marque n'est hors
    cadre, et la statue comme le chasseur sont à plus de 5 % du bord.
  - Le plan de Halcyon Cay : chaque marque est à sa place d'avant le lot.
- **Non fait** : la montée jouée au clavier jusqu'au sommet des trois perchoirs (l'audit la calcule), la revue
  artistique des couleurs de la côte, et le coût de `placeAt` à l'ouverture de la carte (environ 5 µs par appel, mesuré
  hors navigateur).
- `tests/isles-reverse-hunt-cities-v1.test.mjs` échoue aussi sur `main` sans ce lot : l'échec est préexistant.
