# SPEE : les dix bêtes de la campagne en 3D

Les dix espèces de `app/game/enemyRosterV7.ts` existent maintenant dans SPEE, sous leur nom et sous leurs couleurs.

| Bête | Biomes SPEE | Place | Attaque |
|---|---|---|---|
| Traqueur Hell-Hound | volcan, désert | traqueur | bond |
| Brute River Ghost | volcan, ruines | traqueur | griffes |
| Kalisk juvénile | glace, ruines | alpha | griffes |
| Cryostalker alpha | glace, océan | alpha | bond |
| Vermine ailée LV-1201 | glace, fongique | ciel | aucune |
| Brouteur dos-rasoir | glace, jungle | brouteur | charge |
| Rôdeur des tourbières d’ambre | marais, océan | traqueur | morsure |
| Ravageur à crête osseuse | jungle, ruines | alpha | charge |
| Razorwing de canopée | jungle, ruines | ciel | aucune |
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

## Interprétation

- Les planches montrent un seul profil : dos, dessous et face avant sont déduits.
- Les tailles en mètres, la répartition par biome et la part de 30 % sont des choix.
- La Vermine et le Razorwing volent en nuée et ne se chassent pas encore, comme les autres animaux du ciel.
- Le Kalisk ne se régénère pas et le Rôdeur ne s’enfouit pas encore : leurs corps sont faits, pas ces deux mécaniques.

## Contrôles

- Six des bêtes rencontrées en jeu, sur leur monde : `node scripts/qa-spee-exo-hunt.mjs campagne`.
- `tests/spee-campaign-beasts.test.mjs` : noms, corps sains, contact au sol, budgets, répartition.
- Planches : `node scripts/qa-spee-lineages.mjs campagne 0 10 3`. Captures dans `production/qa/evidence/spee-betes-20261227/`.
