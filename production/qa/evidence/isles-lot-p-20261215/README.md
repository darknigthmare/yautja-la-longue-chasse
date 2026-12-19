# Recette navigateur du lot P — The Isles (15/12/2026)

- **Story** : ISLES-LOT-P-FINITIONS · **Type** : UI + Intégration (preuve retenue) · **Gate** : BLOCKING (UI)
- **Script** : `scripts/qa-isles-lot-p-20261215.mjs` (montage esbuild en mémoire de `tests/browser/isles-hud-aaa.fixture.tsx`,
  Chromium headless SwiftShader, `NEXT_PUBLIC_ISLES_V1_QA=1`, ressources `/game` et `/audio` servies en lecture seule depuis
  `/home/user/yautja-la-longue-chasse/public`). Branche `claude/isles-lot-p-finitions-1215`, base f6a3754f.
- **Fenêtre** : 960×540 (deviceScaleFactor 1), sauf `a3` en 1280×720.
- **Mesures brutes** : `verification.json` (lectures des crochets `window.__islesV1`, boîtes DOM, recouvrements calculés, fichiers manquants).
- Aucune simulation : seuls les crochets QA existants et les touches/clics du joueur sont utilisés. Aucune mesure de performance
  (rendu logiciel). 0 erreur de page ; 21 textures de tenue du chasseur absentes du dossier servi (`outfits-fitted/classic/*`), sans effet sur ces points.
- Les images ont toutes été regardées une à une ; le tableau décrit ce qu'on y voit.

## Captures

| Capture | Ce qu'on voit | Statut |
|---|---|---|
| `a1-scene-fil-de-chasse-960.png` | Dialogue I-SC-01 « Arrivée aux Îles » à gauche (x 18–460), texte entier sur deux lignes, barre et « / passer » visibles ; tiroir « Fil de chasse » à droite (x 478–948). Aucun recouvrement entre les deux ni avec la carte « G lire les contrats gravés ici ». | Vérifié |
| `a2-scene-armurerie-960.png` | F4 puis clic réel (Playwright, sans `dispatchEvent`) sur « Armurerie » : le clic passe, `aria-expanded=true`. Panneau « Armurerie et échanges » à droite, dialogue I-SC-01 entier à gauche, sans recouvrement. | Vérifié (défaut mineur D2) |
| `a3-scene-fil-de-chasse-1280.png` | 1280×720 : dialogue I-SC-01 (réplique de Sœur-de-Pierre puis narration) sur une ligne dans la bande libre (x 121–678), tiroir Fil de chasse à droite (x 798–1268). Aucun recouvrement. | Vérifié |
| `b1-bandeau-interieur-lycee-hollowpine.png` | Entrée par la porte `interieur-lycee-hollowpine` (G via `doorway()`). Bandeau : « **Hollowpine · intérieur · 2.5 Zone du lycée** ». `interiorOrigin()` : fait-main, `islesBuiltInteriorsV1.json`, school, graine 11. Salle de classe (pupitres, casiers) visible. | Vérifié (défaut mineur D1) |
| `b2-bandeau-souterrain-grotte.png` | Grottes de Verdant (`verdant-caves`, kind cave). Bandeau : « **Verdant · souterrain · 9.8 La canopée** » ; carte « Sous terre · Grottes karstiques · conseil : vision thermique » et « G sortir » en bas à gauche, entières. | Vérifié |
| `c1-reactions-civiles-maple-hollow.png` | Maple Hollow, zone résidentielle, 11 h. Alerte 4, marqueurs « FOUILLE » (battue de Hollowpine en cours), sous-titre de Sœur-de-Pierre au centre bas. Aucun civil visiblement tourné vers le chasseur. | Partiel (voir ci-dessous) |
| `d1-entaille-affut-biomask.png` | Chasseur à 2,8 m de l'affût `chasse-2.3` (premier de `perches()`), vision thermique (`data-isles-vision=thermal`) : véhicules en orange, fond bleu. Aucune entaille identifiable à l'œil à cette échelle. | Partiel |
| `d2-entaille-affut-vision-normale.png` | Même point en vision normale : rue résidentielle de Maple Hollow, une petite structure filaire sous le chasseur (probablement l'affût) ; entailles non identifiables à l'œil. | Partiel |

## Statut par point

- **a) Dialogue de scène + tiroirs — vérifié.** Dialogue entier, non coupé (`scrollHeight` = `clientHeight`), aucun recouvrement calculé
  avec le tiroir, l'armurerie ni les cartes de contexte, en 960×540 et 1280×720. Les panneaux latéraux « coupés » en bas
  (rubrique « Campagne », ligne « Cape : rien ») le sont par leur propre défilement, ce qui est attendu.
- **b) Bandeau intérieur / souterrain — vérifié.** « intérieur » au lycée, « souterrain » dans la grotte, lus dans `[data-isles-place]`.
- **c) Réactions civiles — partiel.** `qaReveal()` a bien découvert le chasseur (`cloaked: false`) mais a renvoyé `turned: []` :
  aucun adulte non armé à moins de 40 m (rayon par défaut). Distances relevées : commerçant 52 m, enfant 58 m, villageois 90–109 m,
  facteur 122 m, commerçant 129 m ; les 12 militaires et argos à 29–64 m sont armés, donc exclus par conception. États sur 5 s :
  `idle`/`walk` pour les civils, `search` pour les 20 militaires/argos (alerte 4 déjà présente **avant** l'appel, due à la battue ;
  lors d'un premier passage identique, l'alerte était 0 et aucun militaire n'était présent : l'état du bourg n'est pas déterministe).
  Aucune réaction de fuite, d'appel ou de film observée. Pour conclure, il faudrait se placer près d'un civil non armé ou passer un
  rayon plus grand (`qaReveal(80)`), non fait dans ce lot.
- **d) Entaille d'affût — partiel.** `perches()` renvoie l'affût `chasse-2.3` avec deux entailles (hauteurs 0,94 m et 1,31 m) ;
  le chasseur est placé à 2,8 m, les deux visions sont capturées, mais à ce zoom l'entaille n'est pas distinguable sur l'image,
  ni en Bio-mask ni en vision normale. Non prouvé visuellement.
- **e) Écosystème — mesuré.** `vie()` avant : `days` 1, 20 pistes, 20 animaux (19 idle, 1 rest). `qaAdvanceEcoDays(3)` →
  `{days: 3, popDaysBefore: 1}`. Après 5 s : `days` 4, 13 pistes, 20 animaux (mêmes états). Seules les mesures sont relevées.

## Défauts vus

- **D1 (mineur, b1)** : le dialogue de scène I-SC-02 (x 247–714, y 367–436) recouvre le bord droit de la carte de contexte
  « En cours : battue de Hollowpine » (x 12–278, y 417–445), 589 px² ; le texte de la carte reste lisible, seule la bordure est sous la ligne « / passer ».
- **D2 (mineur, a2)** : sous le panneau Armurerie, le tiroir Clan (F4) reste ouvert derrière ; un bouton « Appeler le vaisseau »
  dépasse sous le bord inférieur du panneau (y ≈ 395–420). Deux panneaux empilés au même endroit.
- **D3 (mineur, c1)** : le sous-titre de Sœur-de-Pierre (x ≈ 240–720, y ≈ 383–436) recouvre la fin des cartes « En cours : battue de Hollowpine »
  et touche « Cordon d'ARGOS · étape 1/6 » en bas à gauche (sous-titre non compté dans la mesure automatique, vu sur l'image).
- **D4 (mineur, c1)** : marqueur « FOUILLE » coupé au bord gauche de l'écran (x 0).
- **Observation (d)** : l'affût `chasse-2.3` est placé dans une rue de la zone résidentielle de Maple Hollow, entre maisons et véhicules ;
  à confirmer par le level design.
- La touche « / » n'a pas fait passer la scène pendant la boucle d'attente ; la scène I-SC-01 s'est terminée seule, puis I-SC-02 a démarré
  pendant les captures b (non bloquant ici, à vérifier séparément).

## Limites

- Rendu SwiftShader, une seule exécution capturée (la seconde ; la première a servi à corriger le relevé de `vie()` et des distances).
- L'état du bourg (battue, alerte) varie d'une exécution à l'autre.
- Aucune performance joueur mesurée ; aucun test sur matériel cible.
