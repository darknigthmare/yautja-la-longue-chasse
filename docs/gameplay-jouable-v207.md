# V207 — Missions « à boutons » rendues jouables

> 1er décembre 2026. Principe : les règles, sauvegardes et validations restent celles des moteurs existants ; on ajoute la scène, le contrôle direct et la lecture des dangers. Ambiance et lore yautja (traque discrète, masque, tri-laser).

| Mission | Avant | Maintenant | Fichiers |
|---|---|---|---|
| R2-M017 Temple (V205) | grille de cases texte | scène animée : trio, Kainde Amedha, annonces charge/balayage, purge | `TempleArenaV205.tsx` |
| Warp — 9 scènes (V206) | un clic par pas | marche tenue A/D, E agir, C s'accroupir, HUD des touches | `useWarpPlayableV206.ts` |
| Warp — fjord, forteresse, guet, port 1715, Plaines 1719, crique de Greyback (V207) | aucun danger | obstacles à franchir (Espace), sentinelles humaines qui patrouillent avec cône de vision, jauge d'alerte (accroupi = 2× plus lent), repli au couvert si repéré | `systems/warpRealtimeV207.ts`, `WarpRealtimeV207.tsx` |
| T-CT-19A évasion ARGOS (V207) | liste de salles en boutons | plan de la base au masque : ZQSD/flèches pour changer de salle, E agir, C couvert, patrouille visible | `ArgosBaseSceneV207.tsx`, `systems/argosLayoutV207.ts` |
| Épreuve de la Black God (V207) | boutons d'actions | arène : reines, Ancienne (queue, acide, cri annoncés), avatar à points faibles ; Espace/F/G ou 1–3 | `BlackGodSceneV207.tsx` |

Les boutons restent disponibles (tactile, accessibilité, scripts de recette).

## Reste
- Sprites Codex des sentinelles d'époque (viking 841, vigie 1715, trappeur 1719, porteur de lanterne) et des acteurs du temple (`docs/art/v205-prompts-temple.md`).
- Autres panneaux encore « à boutons » relevés : retour M039 au monde natal, épreuve bonus de THE PIT, assemblée des Anciens (cérémonie, garder en menu), tribunal (garder en menu).
- 138 points transverses du suivi de la bible.

## V208
| Mission | Avant | Maintenant |
|---|---|---|
| M039 « Revenir chez les siens » | boutons Ajuster / Monter / Tester | cadran de précision du bracelet (E/Espace dans la zone, plusieurs gestes sous charge) |
| 47 contrats terrestres T-CT (01A → 18C) | « Chasse, combat et récompenses à raccorder » | chasse jouable par contrat : trace, engagement, affrontement lu par postures au clavier (F/G/Espace/R/T/E/X), trophée de la fiche ; Carver, Strand, son élève et Celle-des-Racines peuvent être épargnés |
| Épreuve bonus de THE PIT | — | déjà jouée dans le moteur de combat : aucun changement nécessaire |

Non couverts volontairement : T-CT-09C (vol d’un dossier ARGOS) et T-CT-15B (effacer des photos, Hanne Lund épargnée) n’ont pas de combat dans la fiche.
