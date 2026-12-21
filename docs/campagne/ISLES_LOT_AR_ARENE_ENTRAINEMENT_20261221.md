# The Isles — lot AR : arène des boss sans bêtes, réglage propre à l'entraînement (21 décembre 2026)

Story : `ISLES-LOT-AR`. Branche `claude/isles-lot-ar-arene-entrainement-1221`, depuis `main` (87a2ef2d63).
Décisions de l'utilisateur du 21 décembre : « Écarter les bêtes » (aucune bête n'entre dans l'arène d'un boss de mission
pendant le combat, valeurs de Hale inchangées) et « Réglage propre à l'entraînement » (multijoueur et
`islesReverseHuntV1.json` inchangés).

## 1. Aucune bête dans l'arène d'un boss de mission

### 1.1 Règle

`app/game/isles/islesBossArenaV1.ts`, module pur :

- `islesBossArenaV1(boss, def)` rend l'arène ou `null`. C'est un disque centré sur l'origine du boss, de rayon
  **laisse + plus longue portée d'attaque**, deux valeurs déjà dans les données des boss :
  - Kost : 26 + 35 = 61 m ;
  - Hale : 150 + 55 = 205 m ;
  - Mara : 40 m.
- Seuls les boss qui portent un champ `mission` ont une arène, et seulement tant qu'ils combattent ou attendent le choix
  final (statuts listés dans `app/game/data/islesBossArenaV1.json`). Le traqueur et les rivaux n'en ont pas.
- `islesBossArenaKeepOutV1` borne la position des bêtes :
  - une bête venue de dehors s'arrête au bord, avec une marge ;
  - une bête déjà dedans en sort en marchant, à 3 m/s au moins, sans téléportation.

### 1.2 Raccord dans le jeu

`IslesModeV1.tsx`, après le pas de la faune :

- la règle s'applique à toutes les bêtes de l'archipel et aux bêtes de quarantaine ;
- une attaque de bête ne blesse plus le chasseur qui se trouve dans l'arène. Les autres cibles ne changent pas.

Hors combat de boss, rien ne change. Les valeurs de Hale et des autres boss sont intactes, et un test les compare à
`main`.

### 1.3 Limites

- Ne sont pas couverts : les acteurs annexes des missions secondaires (requins), et les légendaires de type
  « personne », comme le Boucher.
- La position au bord n'est pas confrontée au terrain : une bête peut s'arrêter sur une case qu'elle ne franchirait pas.
- Les boss de #323 (pas encore dans `main`) recevront la règle s'ils portent un champ `mission`. L'utilisateur l'a
  décidé pour tous les duels de boss.

## 2. Réglage propre à l'entraînement

### 2.1 Cause

Une équipe que personne ne gêne trouve les pièces vers 60 s et s'enfuit entre 210 et 260 s. La durée d'une partie
d'entraînement dépend donc de la létalité et du rythme des engagements, pas du plafond de 900 s. Baisser seulement les
dégâts ne suffisait pas : avec un facteur 0,1, la médiane restait entre 150 et 350 s.

### 2.2 Surcouche

Bloc `match` de `app/game/data/islesReverseHuntTrainingV1.json` :

| Réglage | Valeur | Effet |
| --- | --- | --- |
| `damageToHunter` | 0,12 | facteur sur les dégâts reçus par le chasseur |
| `damageToHumans` | 0,35 | facteur sur la lame et le plasma |
| `arrivalSeconds` | 600 (au lieu de 120) | l'hydravion arrive vers 720 s, l'heure du « Dernier carré » de la Bible |
| `restSeconds` | 120 / 150 / 180 s (Jeune-sang / Chasseur / Ancien) | après chaque humain tombé, le chasseur rompt le contact ; il prend le trophée si la place est libre |

`islesReverseHuntTrainingV1.ts` (`reverseTrainingMatchRulesV1`, `reverseTrainingMatchLevelV1`) et
`islesReverseTrainingHostV1.ts` appliquent ces réglages, uniquement quand un niveau d'entraînement est choisi.
Pendant l'entraînement, le chasseur garde la vie du moteur (320).

Le moteur partagé et `islesReverseHuntV1.json` ne changent pas. Un test vérifie que les empreintes sha256 de l'état
final du multijoueur (graines 1, 2 et 3) sont identiques à celles de `main`.

### 2.3 Mesures

Verdant, 7 graines, pas de 0,05 s, simulation déterministe :

| Niveau | Avant : médiane (min) | Après : médiane (min) | Victoires du chasseur avant → après |
| --- | --- | --- | --- |
| Jeune-sang | 50 s (38) | 342 s (313) | 1/7 → 0/7 |
| Chasseur | 78 s (50) | 735 s (283) | 5/7 → 0/7 |
| Ancien | 134 s (75) | 702 s (256) | 5/7 → 3/7 |

Les parties durent désormais de 5 à 12 minutes, mais le chasseur gagne nettement moins souvent. Ces valeurs restent à
juger en jeu.

## 3. Vérification

- `tests/isles-lot-ar-arene-entrainement.test.mjs` (9 tests) et `tests/isles-lot-ai-entrainement-hote.test.mjs` :
  18 réussis sur 18. Deux assertions du lot AI suivent désormais le niveau avec son rythme.
- Tests d'entraînement des lots AF, AK, AM, AI et AR : 39 réussis sur 39.
- `tests/isles-reverse-hunt-cities-v1.test.mjs` (« the four established maps retain deterministic replays… ») échoue
  aussi sur `main` sans ce lot. L'échec est donc préexistant.
- ESLint `--max-warnings=0` sur les fichiers touchés : aucun message.
- Recette navigateur `node scripts/qa-isles-lot-ar-20261221.mjs` : combat de Hale sur le glacier (13.3), production
  `IslesModeV1` en Chromium (SwiftShader). Rapport et trois captures dans `production/qa/evidence/isles-lot-ar-20261221/`.
  Six contrôles sur six réussis :
  - aucune arène hors combat ;
  - Hale se montre et l'arène est active (205 m) pendant le combat ;
  - une hermine posée à 120 m du centre (crochet de recette `arenaProbe`) sort en marchant : 124 → 205 m en 13 s
    environ, à peu près 4 m/s, sans saut ;
  - le grand livre des dégâts ne compte aucun dégât de bête pendant les 20 s mesurées.
- **Non prouvé en jeu : une bête qui s'approche s'arrête au bord.** Le renne posé à 222 m, avec un but au cœur de
  l'arène, n'a pas bougé pendant la mesure. Le contrôle « reste dehors » est vrai, mais il ne prouve rien. Ce cas n'est
  couvert que par le test unitaire.
- Le réglage d'entraînement n'a pas de recette navigateur. Les mesures du § 2.3 sont des simulations déterministes.

## 4. Points ouverts

1. Rayon de l'arène : règle « laisse + portée » (205 m pour Hale) ou rayon fixé par boss dans les données.
2. Équilibre de l'entraînement : le chasseur gagne beaucoup moins souvent.
3. Vie du chasseur d'entraînement (320, celle du moteur). L'atténuation d'armure du joueur (`mitigateDamageV268`) n'a
   pas été mesurée dans le navigateur.
4. Arrivée de l'hydravion à 600 s pendant l'entraînement : cela change la structure de la partie.
