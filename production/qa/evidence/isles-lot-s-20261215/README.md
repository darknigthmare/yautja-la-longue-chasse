# Recette navigateur — lot S (campagne, contrats du clan, primes), 15 décembre 2026

Script : `scripts/qa-isles-lot-s-20261215.mjs` (IslesModeV1 empaqueté en mémoire, fixture `tests/browser/isles-hud-aaa.fixture.tsx`,
Chromium sans tête, SwiftShader, 1280 × 720). Données brutes : `verification.json` (`checks` : 5/5 vrais, 0 erreur de page).

| Capture | Ce qu'elle montre |
| --- | --- |
| `s1-ch10-ouvert.png` | Tiroir « Fil de chasse » (F5) : « Chapitre 10/15 · Les têtes nommées · fil Hale … 2/3 » après I-SG-01 accomplie et deux primes prises. |
| `s2-contrat-pris-highland.png` | Repaire de Highland (7.3, la crypte), touche G : quatre contrats lus dont « Le clan désigne : contrebandier des falaises, sans être vu. » (120). |
| `s3-contrat-rendu.png` | Le contrat du clan rempli (`done`), honneur 1 → 121. |
| `s4-prime-rendue-ch11-ouvert.png` | Prime « Le Guetteur de la lande » prise (`bountiesClaimed`), honneur + 300 ; la troisième prime clôt CH-10, le tiroir affiche « Chapitre 11/15 · Le Banni des collines · 0/1 ». |

## Vérifié
- CH-10 s'ouvre puis se clôt dans le jeu, CH-11 s'ouvre (texte lu dans le DOM du tiroir et visible sur les captures).
- Un contrat du clan propre à une île est tiré au repaire à la touche G, pris, puis rendu ; récompense créditée.
- Une prime du clan (nouvelle, Highland) est listée par `huntBounties()`, prise une fois et rendue ; récompense créditée.
- Aucune erreur de page ni de console.

## Partiel
- La progression de campagne (I-SG-01, deux primes) est posée par le crochet QA `profilePatch`, pas jouée.
- Les mises à mort passent par le crochet QA `qaHuntKill` (même file `huntKills` que les tirs du monde), pas par un combat ; la prime n'a pas été vue debout dans sa zone (7.1).
- La mise à mort de la prime remplit aussi le contrat « à la lame » ouvert (honneur + 120) : comportement existant du tableau de chasse.
- Le panneau du repaire (Bible de la chasse) s'ouvre avec G et recouvre une partie de l'écran sur les captures 2 à 4.

## Non observable ici
- CH-12 à CH-15 et le dénouement : couverts par `tests/isles-lot-s-campagne-contrats.test.mjs`, pas joués.
- Les treize autres îles : tirage couvert par les tests, pas parcouru.
- Performance : SwiftShader, aucune mesure joueur.
