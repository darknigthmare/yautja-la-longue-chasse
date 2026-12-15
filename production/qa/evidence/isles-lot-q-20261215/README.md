# Recette navigateur du lot Q — 15 décembre 2026

Story : ISLES-LOT-Q · branche `claude/isles-lot-q-raccords-1215` (PR #374) · script `scripts/qa-isles-lot-q-20261215.mjs`
(même banc que le lot P : jeu monté en mémoire par esbuild, Chromium sans tête, SwiftShader, `/game` servi en lecture seule).
Mesures brutes : `verification.json` (dernier passage). Aucun crochet QA ajouté : `entrances()` liste déjà les portes générées.

| # | Point | Verdict | Mesure |
|---|---|---|---|
| 1 | Intérieur généré (LD4) franchi | vérifié | 49 portes `interieur-genere:*` sur 113 entrées ; `interieur-genere:8013:10804` (« Porte · cabane ») franchie, `inside()` vrai, `interiorOrigin()` = `genere`, bandeau « Verdant · intérieur · 9.1 L’autel yautja » — `q1-interieur-genere-1.png` |
| 2 | Dialogue / sous-titre hors des cartes de contexte | vérifié (dialogue) ; sous-titre non observé | Maple Hollow, cartes « En cours : battue », « Cordon d’ARGOS », « Arrêt » : 960×540 dialogue x426–782 / cartes x12–312, 0 recouvrement ; 1280×720 dialogue x531–998 / cartes x12–312, 0 recouvrement — `q2c`, `q2d` ; au départ `q2a`, `q2b` aussi sans recouvrement. Aucun `[data-isles-suite-subtitle]` affiché pendant la recette. |
| 3 | Armurerie ouverte → tiroir Clan masqué | vérifié | F4 : panneau Clan 326×180 visible (`q3a`) ; clic réel « Armurerie » : armurerie 470×336, panneau Clan `display:none` (`q3b`) ; armurerie refermée : Clan revient (x558) |
| 4 | Marqueur du monde près du bord gauche | non observable | aucun marqueur (`div[aria-hidden] > span[data-tone]`) affiché dans les scènes échantillonnées (départ, Maple Hollow, 8 pas) ; le bornage reste couvert par le test unitaire de `spreadLabelsV1` |
| 5 | Affûts de Maple Hollow hors rue/bâtiment | **défaut** | `chasse-2.3` à 198 m de l’ancre (17302, 17371) : 2 entailles, sols `grass` et **`road`** — une entaille reste posée sur une route |
| 6 | Mémoire / temps | partiel | monde prêt 600–612 ms après le clic ; tas JS (`performance.memory`) 153–162 Mo au départ, 188–221 Mo en fin de recette. Pas de comparaison avec la tête du lot P (non mesurée). SwiftShader : indicatif. |
| — | Sortie asymétrique sur la terre ferme | non observé | demande deux clients |

Défauts : D-Q1 (point 5) l’affût `chasse-2.3` garde une entaille sur une tuile `road` ; le filtre du lot Q porte sur le lieu,
pas sur chaque entaille. Remarque : le bandeau d’un intérieur généré garde le nom de la zone de la porte (« 9.1 L’autel yautja »).
Aucune erreur de page.
