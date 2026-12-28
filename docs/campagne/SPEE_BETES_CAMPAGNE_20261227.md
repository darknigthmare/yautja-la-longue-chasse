# SPEE : les dix bêtes de la campagne en 3D

Les dix espèces de `app/game/enemyRosterV7.ts` existent maintenant dans SPEE, sous leur nom et sous leurs couleurs.

| Bête | Biomes SPEE | Place | Attaque |
|---|---|---|---|
| Traqueur Hell-Hound | volcan, désert | traqueur | bond |
| Brute River Ghost | volcan, ruines | traqueur | griffes |
| Kalisk juvénile | glace, ruines | alpha | griffes |
| Cryostalker alpha | glace, océan | alpha | bond |
| Vermine ailée LV-1201 | glace, fongique | traqueur et ciel | plongeon, morsure |
| Brouteur dos-rasoir | glace, jungle | brouteur | charge |
| Rôdeur des tourbières d’ambre | marais, océan | traqueur | morsure |
| Ravageur à crête osseuse | jungle, ruines | alpha | charge |
| Razorwing de canopée | jungle, ruines | traqueur et ciel | passage plané, griffes |
| Gueule-cendre volcanique | volcan, autres | traqueur | morsure |

## Références

- Modèle suivi : la première pose de chaque planche `public/game/sprites/v7/enemies/fauna/<id>-sheet.png`, comparée côte à côte avec le corps en 3D (profil, trois quarts).
- Noms : fiche de l’espèce, vérifiés par le test. Mœurs : phrases reprises et resserrées.

## Fonctionnement

- Données : `app/game/spee/data/exoCampaignBeasts.json` (mesures, couleurs, biomes, attaque, part des mondes).
- Corps : `app/game/spee/exoCampaignBeasts.ts`, un modèle propre par espèce, avec trois niveaux de détail et le squelette commun du bestiaire (marche, tête, mâchoire, queue, ailes).
- Sur 30 % des mondes d’un biome compatible, une seule de ces bêtes prend une place de la faune. Elle garde ses couleurs. Le tirage des autres espèces ne change pas.
- La fiche, le viseur et les trophées portent le nom de la campagne quand la bête est l’une des dix.
- Au moins un monde du catalogue porte chacune d’elles ; le test l’exige.
- L’ombre de contact des bêtes, du chasseur et des stations a maintenant un bord fondu (`contactShade.ts`), au lieu d’un disque à facettes visible en qualité économe.
- Rites, trophées, montures, combat et sons passent par les règles existantes du bestiaire.

## Vol, enfouissement, régénération

Les gestes suivent la fiche 2D de chaque bête (`exoGifts.ts`).

- **Vermine et Razorwing** : tournent à 6,5 m, montent à l’annonce, plongent sur le masque puis restent au sol 1,65 s. En l’air, seuls le tir et l’explosif les atteignent ; piège et chien ne les prennent que près du sol. Au repos, elles sont posées et se laissent surprendre. Une bête abattue en vol tombe.
- **Rôdeur et Gueule-cendre** : tournent sous terre, visibles seulement par une levée de terre. Ni œil ni tir ne passent ; un coup qui étourdit, le chien ou un compagnon les atteignent. Un piège les prend quand ils ressortent. Enfouies, elles ne perçoivent que les pas : immobile, le chasseur leur échappe.
- **Kalisk** : à sa retraite, ses plaies se referment jusqu’à 85 % de sa vie, puis il revient une fois plus dur. Une plaie qui saigne, un coup récent ou un piège arrêtent la guérison.
- Ces bêtes comptent comme les autres traqueurs et alphas pour l’honneur, les rites et les trophées.

## Interprétation

- Les planches montrent un seul profil : dos, dessous et face avant sont déduits.
- Les tailles en mètres, la répartition par biome et la part de 30 % sont des choix.
- Hauteurs, durées, vitesses et part de vie reprise (`data/exoGifts.json`) sont des choix ; l’équilibrage n’a pas été joué à la main.

## Contrôles

- Six des bêtes rencontrées en jeu, sur leur monde : `node scripts/qa-spee-exo-hunt.mjs campagne`.
- Vol et enfouissement en jeu : `node scripts/qa-spee-exo-hunt.mjs dons`. Captures dans `production/qa/evidence/spee-betes-dons-20261227/`. La guérison du Kalisk est vérifiée par test, pas photographiée.
- `tests/spee-beast-gifts.test.mjs` : portée, plongeon, pièges, terre, guérison.
- `tests/spee-campaign-beasts.test.mjs` : noms, corps sains, contact au sol, budgets, répartition.
- Planches : `node scripts/qa-spee-lineages.mjs campagne 0 10 3`. Captures dans `production/qa/evidence/spee-betes-20261227/`.
