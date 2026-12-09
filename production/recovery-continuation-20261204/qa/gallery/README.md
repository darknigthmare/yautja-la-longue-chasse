# Galerie — contrôle combiné du 4 décembre 2026

Le [résultat navigateur](result.json) porte sur le vrai composant `RecentSpriteLibraryV85` après les deux ajouts de cette continuation : **32 sources RTS V238 déjà publiées**, réparties en sept originaux et vingt-cinq images extraites, et **deux études nouvelles de luminaires Badlands**. Il ne valide aucun gameplay externe ni animation. Les deux luminaires restent explicitement de nouvelles productions, sans original historique retrouvé ni certification artistique humaine ou canonique 1:1.

**52 contrôles passent**, avec 34 images natives décodées, les liens vers leurs sources, les deux photos de plateau, les compteurs des anciennes sélections, la pagination et les filtres. Les 32 entrées effectivement compilées sont empreintées dans le résultat et correspondent aux fichiers présents. Aucune erreur JavaScript ou HTTP n’a été observée.

Les **neuf tests ciblés** contrôlent les octets et identités des deux lots, les références photographiques et la conservation des 2 760 enregistrements antérieurs complets, ordre compris. Les images Badlands précédentes et les deux originaux V15 conservent leurs fiches. Le [reçu technique](verification.json) distingue ces contrôles de la revue visuelle assistant.

## Captures

- [RTS V238 — filtre et sources](rts-v238-source-gallery.png).
- [U17 — pose à gauche et planche originale](u17-carry-source-comparison.png).
- [Panneau de relais brisé — objet et six états source](relay-panel-source-comparison.png).
- [Badlands — les deux luminaires](badlands-lighting-gallery.png).
- [Indicateur à sept cellules — étude et photo de plateau](interior-seven-cell-indicator-source-comparison.png).
- [Plafonnier ambré — étude et photo de plateau](trophy-room-amber-ceiling-lamp-source-comparison.png).
- [Sept originaux RTS et deux luminaires composés sur trois fonds](rts-and-lighting-alpha-three-backgrounds.png).

Les captures ont été produites par le navigateur à partir des fichiers natifs, sans modification de ces fichiers. Les comparaisons conservent le dessin et la référence dans le même cadre. La planche sur fonds clair, sombre et magenta rend la transparence vérifiable visuellement ; elle ne constitue pas une preuve de fidélité artistique pixel pour pixel.

## Reproduction

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/rts-v238-source-recovery-20261204.test.mjs tests/badlands-lighting-studies-20261204.test.mjs
CHROMIUM_EXECUTABLE=/tmp/chromium node scripts/qa-rts-v238-source-gallery-20261204.mjs /tmp/yautja-recovery-continuation-gallery-20261204 --with-lighting
```

Le chemin du navigateur et le dossier temporaire peuvent être adaptés à l’environnement. Le banc utilise uniquement le composant de galerie et un serveur local d’images ; aucun serveur RTS externe ni progression de partie n’est requis.
