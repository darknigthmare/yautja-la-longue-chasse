# Preuves QA — lot W « relier proies et légendaires » (16 décembre 2026)

Recette : `node scripts/qa-isles-lot-w-20261216.mjs` (IslesModeV1 de production, esbuild + Chromium SwiftShader,
960×540). Aucune mesure de performance (rendu logiciel). Deux passes ont été lancées ; `verification-passe2.json`
est le rapport brut de la seconde.

| Mission | Légendaire (lot) | Passe | Résultat |
|---|---|---|---|
| I-IL-HL-01 Le grand cerf de la lande | Le Seize-Cors (T) | 1 | découverte au repère Bio-mask (G), étape `legendary`, légendaire appelé par l'étape (`leg:seize-cors` paru sans `forceLegendary`), ligne HUD, mission accomplie (+980, 2 objectifs). Passe 2 : repère introuvable (voir ci-dessous). |
| I-IL-EB-01 Le fauve de l'orage | Sultane (T) | 2 | découverte, Sultane appelée par l'étape (état `hunt`, elle engage le chasseur : santé 54 %), ligne HUD, mission accomplie. Passe 1 : repère introuvable. |
| I-IL-SO-01 Le loup de la garrigue | Le Solitaire des Garrigues (T) | 2 | étapes `prey` puis `legendary`, Solitaire appelé par l'étape, mission accomplie (+1050) ; le chasseur tombe juste après, sous la charge du légendaire (écran « Le chasseur est tombé » sur la capture 3). |

Captures : `<mission>-1-decouverte.jpg`, `-2-legendaire.jpg` (ligne HUD « Mission … · Affronter le Seize-Cors, à l'aube. · 42 m »,
« Chasse engagée : Le Seize-Cors »), `-3-denouement.jpg`. Les captures HL-01 viennent de la passe 1.

## Statut

- **Vérifié** : découverte d'une mission liée à un légendaire et sa ligne HUD (trois missions) ; l'étape `legendary`
  fait paraître le légendaire à son heure sans attendre son jour ; la mission se termine à sa prise.
- **Partiel** : la prise du légendaire est *signalée* par le crochet QA `missionKillLegendary` (lame), pas obtenue au combat ;
  le repère d'une mission n'est pas trouvé à chaque passe (une passe sur deux pour HL-01 et EB-01) — cause non établie
  (cordon d'ARGOS / météo forcée au moment du tirage), à suivre.
- **Non observable ici** : la silhouette du légendaire à l'écran (brouillard, vision du masque, SwiftShader) ; le ressenti du combat.
