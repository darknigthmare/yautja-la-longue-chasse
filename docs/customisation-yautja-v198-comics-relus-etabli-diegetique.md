# Bible V198 — Comics relus et établi du clan diégétique

> Suite de [V197](customisation-yautja-v197-verification-comics-concepts.md). Date : 30 novembre 2026.

## 1. Comics : relecture et séries regroupées

- **Relecture des phrases extraites automatiquement** : sur 336 phrases « Texte », **99 conservées** (elles décrivent bien l'apparence de la pièce : couleur, matière, forme, présence ou absence) et **237 retirées** (récit sans description : coups, morts, déplacements). Règle : le mot-clé de la pièce doit être proche d'un indice d'apparence. Les cases retirées repassent « à relever ».
- Avec les 91 cases issues des fiches (rubriques Armes / Armure), **190 cases documentées** sur 46 Yautja.
- Exemples gardés : Dachande au **masque doré** et au **brûleur à main** qui remplace le canon ; Big Game au **visage d'insecte, mandibules rentrées, cheveux à perles** ; Big Mama aux **yeux rouges** et **crânes à la ceinture** ; Captain Hunter et sa **cape fixée par un fermoir-crâne sur l'épaule gauche** ; Hishinde au **masque pâle à trois entailles**, **mantelet de fourrure**, **zigzags orange sous les yeux** ; Hornhead à la **peau marron** ; Springheeled Jack au **canon à double lentille** et **anneaux de dreads** ; le **Prince** (Marvel) né **avec une seule jambe**, porteur d'une **prothèse** ; l'**Infected Predator** avec un **troisième bras** et des défenses supplémentaires.
- **Séries regroupées relevées** : la ligne Dark Horse 1991–2010 liste désormais 12 Yautja (Primal, Gollywomp, Homeworld Elder, Sea Hunter, Ozarks, Hook et Pig Iron, Splitter, Djinn, Forest Devil, Lefty, Three-Mandibled, Two Stripes) ; la ligne Marvel liste Predator X, Predator Prince, Skinner, Graveyard, Hishinde, Lucky Boy. Seuls *Cold War, Race War, Kindred, Xenogenesis, Prey to the Heavens* n'ont pas de Yautja nommé dans les sources consultées.

## 2. Établi du clan : interface diégétique

L'atelier de personnalisation (`HunterLookBasics.tsx`) n'est plus une grille de blocs avec de longs paragraphes :

- **Console du clan** : en-tête « Établi du clan » avec glyphes, fond de grille gravée, accents rouge plasma.
- **Puces de résumé** (dreads, peau, masque, armure) au lieu d'une ligne de texte.
- **Tiroirs** : rail latéral de 10 tiroirs (Corps, Lignée, Dreads, Peau, Visage, Masque, Armure, Dos, Prothèses, Pièces) ; **un seul tiroir ouvert à la fois**, avec une animation d'ouverture (désactivée si l'utilisateur réduit les animations). Sur mobile, le rail devient une barre horizontale défilante.
- **Pastille rouge** sur les tiroirs modifiés.
- **Bulles d'aide « ⓘ »** (pop-up natif) : tous les longs textes d'explication y sont rangés.
- **Actions en pastilles** : « Crâne sans masque », « Fixations dorsales », « Examiner le visage sans masque ».
- **Fiche de référence repliable** pour les morphologies.
- **Pièces composées en sous-sections** : Tri-laser, Canon, Lames, Sac, Masque, Ceinture, Dreads ; couleurs en **pastilles rondes**.
- **Accessibilité** : rôles `tablist/tab/tabpanel`, navigation au clavier (flèches, Début, Fin), focus visible, état « modifié » annoncé.

Vérifié dans Chromium (390 px et 1440 px) : 10 tiroirs, changement de tiroir au clic et aux flèches, sous-section « Sac » et case « Ouvert », ouverture de la bulle d'aide, aucune erreur de page.
