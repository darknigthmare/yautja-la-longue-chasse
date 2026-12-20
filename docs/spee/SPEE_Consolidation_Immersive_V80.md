# SPEE V8.0 — Consolidation du gameplay immersif
18 décembre 2026 — spécification, non implémentée.

## Révisions contrôlées
- Yautja Base : `32018b8d4240b2ec550cffc3c40d43a3d111c01f`.
- La Longue Chasse : `d9d23e0ecc69d9c695de9da8afa4c85cd1298189`.
- Aucun changement détecté par rapport à V7.9 dans les résultats de recherche de commits. Excel natif non lu ; aucune exécution du jeu.

## Index du cycle
- [Pilotage Immersif V71](SPEE_Pilotage_Immersif_V71.md)
- [Cockpits V72](SPEE_Cockpits_V72.md)
- [Exploration Predkour V73](SPEE_Exploration_Predkour_V73.md)
- [Exploration Aquatique V74](SPEE_Exploration_Aquatique_V74.md)
- [Pistage Chasse V75](SPEE_Pistage_Chasse_V75.md)
- [Vie Civilisations V76](SPEE_Vie_Civilisations_V76.md)
- [Vie Bord V77](SPEE_Vie_Bord_V77.md)
- [Survie V78](SPEE_Survie_V78.md)
- [Evenements V79](SPEE_Evenements_V79.md)

## Parcours de référence P0
Vaisseau V21/V22 → navigation → Terre → entrée atmosphérique → Verdant → atterrissage → sortie du même appareil → exploration FPS/TPS → bâtiment → observation d'une proie admissible → retour au même appareil → orbite → rapport au clan. Aucun combat obligatoire. Voyage rapide conservé. Le point géographique de The Isles reste à valider.

| Étape | Entrée | Sortie / preuve |
|---|---|---|
| Préparation | inventaire campagne | équipement unique, état sauvegardé |
| Pilotage | siège réservé | autorité de pilotage unique |
| Approche | destination autorisée | terrain et collision prêts |
| Atterrissage | pose et vitesse valides | appareil persistant |
| Débarquement | accès et support sûrs | même avatar, inventaire intact |
| Exploration | cellule active | transitions FPS/TPS sans duplication |
| Reconnaissance | indices observés | rapport avec provenance et incertitude |
| Extraction | appareil accessible | transfert atomique |
| Retour | orbite et navigation | rapport crédité une seule fois |

## Contrats transverses
WorldKey et EntityId stables ; repères locaux ENU et globaux ECEF ; horloge de jeu monotone ; aucun progrès hors session par défaut. Les modes PIT et RTS gardent leurs domaines de sauvegarde indépendants. Une représentation 2D et une représentation 3D peuvent partager une identité sans partager une géométrie. Les commandes de cockpit, l'IA et l'autopilote passent par une autorité unique. Les changements de perspective ne modifient pas les statistiques. Les transactions d'équipement, de récompense et de déplacement sont idempotentes. Les événements éloignés évoluent par agrégats pendant le temps de jeu actif ; matérialisation unique à l'approche. Les civils ne deviennent pas des cibles automatiques ; préserver les règles natives d'honneur. Les limites physiologiques inconnues restent inconnues, les adaptations sont étiquetées originales.

## Lots et dépendances
| Lot | Dépendances | Résultat attendu |
|---|---|---|
| I00 | audit G00 | snapshot Base, Excel, licences, inventaire et tests natifs |
| I01 | I00 | globe, streaming, collisions et repères |
| I02 | I01 | pilotage et cockpit, vaisseau traversable |
| I03 | I02 | débarquement, Jungle Hunter, Predkour |
| I04 | I03 | Verdant, bâtiment, reconnaissance et retour |
| I05 | I04 | sauvegarde, reprise, performance et QA visuelle |
| I06 | I05 | Shallows, Calder, Ember, événements et survie |
| I07 | I06 | Yautja Prime, réserves, civilisations et DLC |

## Critères d'acceptation — tous ouverts
- IMM-01 — Identité avatar et appareil inchangée sur le parcours P0. **Ouvert.**
- IMM-02 — Aucune duplication de siège, cargo ou récompense. **Ouvert.**
- IMM-03 — Navigation rapide et manuelle compatibles. **Ouvert.**
- IMM-04 — Terrain et collisions prêts avant débarquement. **Ouvert.**
- IMM-05 — Reprise après interruption à chaque transfert. **Ouvert.**
- IMM-06 — Perspectives FPS/TPS cohérentes. **Ouvert.**
- IMM-07 — Morphologie et équipements sans intersections majeures. **Ouvert.**
- IMM-08 — Predkour et supports stables malgré LOD. **Ouvert.**
- IMM-09 — Transitions aquatiques et pression par profil. **Ouvert.**
- IMM-10 — Rapport de chasse sans combat obligatoire. **Ouvert.**
- IMM-11 — Code d’honneur natif préservé. **Ouvert.**
- IMM-12 — Événements déterministes et résolution unique. **Ouvert.**
- IMM-13 — Simulation distante sans progression hors session par défaut. **Ouvert.**
- IMM-14 — Budgets 30/60 FPS évalués sur appareils réels, non garantis. **Ouvert.**
- IMM-15 — Non-régression des modes natifs, preuves visuelles et documentation. **Ouvert.**

## Reprise Codex
Lire la Bible, le prompt maître, la roadmap et les annexes. Actualiser les deux dépôts et épingler leurs commits. Lire l’Excel natif, comparer les branches, auditer les assets existants, puis établir une matrice de réutilisation. Implémenter derrière un feature flag, par petites PR réversibles. Ne pas remplacer les modes existants. Exécuter les suites natives et les tests nouveaux, produire des captures réelles et distinguer documentation, fichiers, raccordement, tests et fidélité. Aucun critère ne peut être fermé par la seule rédaction.

## Blocages et décisions proposées
Excel non inspecté ; ébauche Earth dans Base à retrouver ; ancrage Isles, licences, inventaire physique, moteur et budgets à valider. Aucun test ni modèle généré dans cette passe. Ordre des lots proposé, pas une décision irréversible. Prochaine étape recommandée : V8.1 audit de préparation exécutable et plan de migration, plutôt qu'une extension indéfinie du périmètre.
