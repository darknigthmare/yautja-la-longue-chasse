# SPEE · Saar et Vek à vos côtés

Système 2D porté : « Compagnons chasseurs » (P24, avec P6 pour la triade).

## Sources

- Apparence : planche 2D `public/game/youth/v48/mentor-left.png` (atlas `rival` de `youthArtManifest.ts`), la seule image de la cohorte. Peau ivoire tachée d'ocre, tresses noires à anneaux orange, tunique brune croisée, ceinture rouille, culotte courte, brassards et jambières de cuir et de bronze, pieds nus, visage nu.
- Rôles et phrases : `homeworldTriadM016.ts` (Saar tient le verrou, Vek lit la piste ; « Appui lourd repéré », « Déviation repérée », « Approche dégagée »).
- Ordres : `huntTacticalOrdersV25.ts` (suivre, tenir, couvrir, regrouper, extraction).

## Règles

| Ordre | Effet |
|---|---|
| Suivre | Ils marchent de part et d'autre du chasseur. |
| Pister | Vek lit trois appuis, mène à la bête adulte la plus proche et s'arrête sans l'alerter. |
| Contourner | L'un ferme la sortie, l'autre ouvre un flanc. La bête leur fait face et leur rend ses coups. Vingt secondes, puis ils soufflent. |
| Couvrir | Chacun brise une charge à son tour et en prend le coup. |
| Tenir, se regrouper, regagner la navette | Comme en 2D. |

- `I` enchaîne pister, contourner, se regrouper. `Maj + I` enchaîne couvrir, tenir, suivre. À la manette, l'appel du chien leur revient quand aucun chien n'accompagne. Au tactile, bouton « Ordres ».
- La première blessure, la prise et l'honneur restent au chasseur. Aucun coup des compagnons ne retire de vie à une bête.
- Jeunes, mères et faibles ne sont jamais pistés.
- Un défi se livre seul : ils s'écartent.
- À terre, un compagnon se relève avec un soin du chasseur, ou seul au bout d'une minute. Personne ne meurt.
- Ils viennent d'eux-mêmes à la première sortie guidée, puis sur demande : carnet, page « Chasseur ».
- Ils n'entrent ni dans la Fosse, ni dans la réserve, ni dans la cité natale, ni sous terre.
- Seul le choix des compagnons est enregistré (`spee.exo.party`). Un registre illisible est conservé tel quel.

## Interprétation

La planche ne montre qu'un seul corps pour toute la cohorte. Sont donc de notre main : les mèches grises de Saar, les tailles (2,32 m et 2,17 m, au rapport 113/106 de la 2D), la lance de Saar, la lame simple de Vek, les santés, les durées, les distances et les touches.

La mort d'un compagnon dans la lave (`companionDeathV4.ts`) n'est pas reprise.

## Contrôles

- `tests/spee-exo-party.test.mjs` : dix tests.
- Recette `node scripts/qa-spee-exo-hunt.mjs compagnons`, ordinateur et téléphone.
- Captures : `production/qa/evidence/spee-compagnons-20261227/`.
