# SPACE-13 — Occlusion réelle des gardes par les sas étanches

**Yautja — La Longue Chasse. PR #269 (branche de travail).**

## Problème de gameplay

Les combats d'abordage et l'évacuation V9–V12 avaient déjà un état de portes et une pression compartimentée, mais les gardes utilisaient encore **uniquement la distance horizontale** pour repérer ou blesser le chasseur. Un garde pouvait donc poursuivre et frapper à travers une cloison de secours pourtant verrouillée.

## Règles intégrées

- `shipEscapeBulkheadVisionV13.ts` évalue la ligne de vue entre les coordonnées du garde et du Yautja à partir des **véritables `plan.doorways` de la coque V5**. Seules les cloisons explicitement `locked` et situées entre les deux personnages peuvent faire obstacle.
- Une porte connue comme ouverte dans `openedGateIds` laisse passer la vision et les tirs. Un faux identifiant n'est jamais suffisant pour déclarer une cloison réellement franchissable.
- Les **détecteurs et les attaques** des doctrines coloniales, synthétiques et Bad Blood s'appuient maintenant sur cette même visibilité physique, **en plus** de leur portée et du niveau d'alerte. Un ennemi juste derrière une porte fermée ne peut plus infliger de dégâts à travers le mur.
- Le bruit du sprint conserve son influence sur l'alerte du vaisseau, mais ne fabrique pas une ligne de tir directe dans un compartiment inaccessible.
- `ShipBoardingEscapeV9.tsx` diminue fortement l'apparition visuelle des gardes masqués par les cloisons, tout en rétablissant leur présence lorsque le joueur ouvre réellement le sas.
- Aucune nouvelle capacité, propriété de vaisseau, monnaie, récompense ou sauvegarde n'est ajoutée par cette règle. Les portes héritées de l'état du combat (SPACE-12) utilisent exactement leurs identifiants V9.

Cette occlusion est une règle de combat **2D originale** du jeu. Elle ne revendique pas un moteur de vision volumétrique 3D ni la fidélité visuelle 1:1 à une scène de film.

## Tests et recette

`tests/ship-escape-bulkhead-vision-v13.test.mjs` vérifie : cloison opaque située entre deux personnages, porte débloquée, personnages du même côté, portée réelle, refus d'une fausse clé de porte et différence de dégâts/alerte porte fermée versus ouverte.

`npm run test:space:v13` agrège **18 fichiers de tests** V4–V13. Le workflow `.github/workflows/space-v11-boarding.yml` a été élargi avec le nouveau test et le lint du domaine.

**État QA :** fichiers committés et tests écrits, mais la réussite spécifique des nouveaux tests V13 et la validation TypeScript/lint dépendent encore de la complétion des checks GitHub sur le commit correspondant. Les anciens tests V9–V12 ont atteint 67/67 réussis dans une exécution réelle antérieure de cette PR.

## Manquants encore ouverts

Les lignes de vue à travers verre/transparences, grilles et fumées, camouflages optiques selon les types de biomask, capteurs thermiques de synthétiques, communications d'escouade, circulation des gardes par les ascenseurs, portes de plusieurs hauteurs et décors de films en sprites UHD 1:1 demanderont une nouvelle production et des tests propres.