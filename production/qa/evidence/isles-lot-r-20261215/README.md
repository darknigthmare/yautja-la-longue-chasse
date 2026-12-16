# Recette navigateur · lot R · missions scénarisées par île (15 décembre 2026)

Script : `scripts/qa-isles-lot-r-20261215.mjs` (IslesModeV1 de production, esbuild en mémoire, fixture
`tests/browser/isles-hud-aaa.fixture.tsx`, Chromium sans tête SwiftShader, 960×540). Données relevées dans
`verification.json`.

Préparation par crochets QA : honneur élevé, missions des autres données marquées faites (pour qu’aucune mission
plus ancienne ne démarre à l’arrivée), `cordonRefresh` (le cordon d’ARGOS passe à l’étape 4 : Grayhaven, Blackrock et
Ironhook restent fermées), midi, météo forcée selon la mission.

| Mission | Île | Repère vu au Bio-mask | Lancée avec G | Dénouement |
|---|---|---|---|---|
| I-IL-TG-02 Le safari-camp | tallgrass | oui, ligne HUD « Repère Bio-mask · Têtes coupées sous une bâche · 5 m (G) » | oui (1 essai) | cible nommée placée (`m:I-IL-TG-02:1`), mission accomplie, honneur + 1520, 3 objectifs tenus, codex « Le chasseur sans honneur » |
| I-IL-HL-01 Le grand cerf de la lande | highland (brouillard) | oui | oui | mission accomplie, honneur + 980, 2 objectifs tenus |
| I-IL-CA-02 Le puma du barrage | calder | oui | oui | mission accomplie, honneur + 1050, 2 objectifs tenus |

Captures : `<id>-1-repere.jpg` (repère au balayage, avant G), `<id>-2-lancee.jpg` (mission lancée, ligne HUD de
l’étape), `I-IL-TG-02-3-cible.jpg` (la cible placée), `<id>-4-denouement.jpg` (« Mission accomplie »).

## Vérifié

- Le repère n’apparaît qu’avec le Bio-mask porté et une vision active ; la ligne HUD le nomme avec sa distance.
- G au repère démarre la mission (événement `started` marqué `discovered`) ; l’étape suivante s’affiche dans la carte
  « Mission » existante ; la fin passe par la bannière « Mission accomplie », l’honneur et le codex du profil.
- Le Fil de chasse ouvre et clôt la chasse de la mission (« Chasse engagée … 20–40 min », « Chasse close »).
- Une île fermée par le cordon d’ARGOS ne montre aucun repère (premier passage : Calder et Highland fermées à
  l’étape 1, aucun repère, aucune mission ; corrigé pour que le repère suive le cordon).
- Aucune erreur de page.

## Partiel

- La mise à mort de la proie (puma, cerf) et de la cible (chasseur de trophées) est signalée au moteur par les crochets
  `missionKillPrey` / `missionKillTarget` (à la lame), pas obtenue au combat dans Chromium : le chemin réel
  (`missionPrey` alimenté par les coups sur la faune, `missionKills` par ceux sur les personnes) est couvert par les tests
  unitaires, pas par la recette.
- Les étapes `reach` sont validées en plaçant le chasseur (`travel`/`place`), sans marche.
- Le marqueur 3D du repère (couleur `discovery.color`) est posé dans la liste de rendu ; vu du dessus en SwiftShader il
  reste peu lisible sur les captures, la ligne HUD est la preuve visible.
- La durée GD7 n’est pas jouée : la recette ferme les chasses en moins d’une minute (« plus courte que prévu »).

## Non observable ici

- Performance joueur (rendu logiciel).
- Ressenti de traque, lecture des pistes à l’œil, sons.
- 21 fichiers d’actifs absents du dépôt partiel (`missingAssets`), sans effet sur les missions.
