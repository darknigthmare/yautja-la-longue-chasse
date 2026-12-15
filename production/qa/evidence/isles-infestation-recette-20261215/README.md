# Recette navigateur — mode « Infestation » des Îles après les lots I1–I6

- Story : `ISLES-INFEST-RECETTE` · base : `759eeb6d` (branche `codex/retour-du-chasseur-20261215`)
- Script : `scripts/qa-isles-infestation-recette-20261215.mjs`
  (`node scripts/qa-isles-infestation-recette-20261215.mjs --public <checkout>/public`)
- Rendu : Chromium headless, WebGL2 via SwiftShader (logiciel), 1280 × 720, deviceScaleFactor 1.
  Les cadences d'images ne sont pas celles d'un joueur ; aucune mesure de performance ici.
- Stockage : le vrai `window.localStorage` de la page (`yautja.isles.profile.v1`), vidé au départ ; le rechargement est réel.
- Données brutes : `verification.json` (verdict par point, mesures, empreintes SHA-256 des captures, erreurs de page : 0).

## Ce qui a été accéléré (à lire avant les verdicts)

La partie n'a pas été jouée au clavier. Les crochets QA de `window.__islesV1` l'ont menée :
`infestation.fast` jusqu'à la ponte, `infestation.purge` (œufs et Semeur), quatre formes adultes posées par
`infestation.spawnAdult` à 7 m du chasseur, frappées au plasma par `infestation.clearNear`, puis la fin rendue par le pas
de la page (`advance`). Le foyer de chasse libre est **forcé** (`forceInfestationEvent`) et l'horloge sautée (`clock`).
La chronologie est le panneau de la campagne rendu seul (sauvegarde par défaut passée au rang « blooded »).

## Verdicts

| # | Point | Verdict | Mesures |
|---|---|---|---|
| 1 | Mode lancé du menu des Îles, écran de fin | vérifié (partie accélérée) | Halcyon Cay, Apprenti ; « Victoire », raison `purge` ; registre : créatures × 4 = 66, œufs × 4 = 8, île purgée × 1 = 150 ; sous-total 224 × 0,75 = **+168 honneur** ; 1 trophée « Crâne — Marcheur de souche touriste · pris à Halcyon Cay » ; cosmétique `mark-semis` ; bestiaire « palier Maîtrise » |
| 2 | Profil enregistré une fois | vérifié | après la fin : honneur 168, 1 trophée, `infestationRitesClosedV1 = ["<runId>"]` ; après rechargement puis ouverture de l'archipel : identique (168, 1, runId une seule fois), pas de reprise proposée |
| 3 | Carnet du bestiaire dans le panneau Bio-mask | vérifié | « 1/137 · 1 % », ligne des paliers Silhouette (1) · Lignée (3) · Habitudes (6) · Maîtrise (10) ; fiche `adn-touriste` au palier 3 (vue 1, pistée 2, tuée 3, crâne 1) |
| 4 | Armurerie : 9 parures, une portée | vérifié | 9 parures listées avec progression (« Îles purgées : 0 / 1 »…), `mark-semis` gagnée et portée ; le Bio-mask affiche « Parures du rite : Marque du Semis » ; profil `infestationWornV1 = {blood-mark: mark-semis}` |
| 5 | Jauges HUD, recharge au repaire seulement | vérifié (lance-braise) / non observé (lame, armure) | 3 jauges ; lance-braise 24 → 20,82 après 3 s de tir, 20,82 après 20 s loin du repaire (`forge` off) ; au repaire « la grotte derrière les chutes » : 20,82 à l'arrivée, 23,55 après le premier pas (`forge` on), 24 après 8 s. Lame et armure restées à 100 % : aucune usure provoquée, leur réparation n'est pas observée ici |
| 6 | Foyer de chasse libre : nuit, aube, pas de défaite par la résine | partiel | foyer **forcé** à 22 h 16 sur Verdant (3 œufs, HUD « vies : aucune ») ; le Semeur roule puis repart, 3 œufs, aucun résultat de partie pendant la nuit observée (≈ 1 h 30 de jeu) ; à 4 h 09 le foyer a disparu, HUD retiré, journal « L'aube se lève : le foyer s'est éteint, il n'en reste rien. » Le tirage nocturne réel (3 %/nuit) n'est pas observé ; la résine n'a pas eu le temps de couvrir l'île |
| 7 | Chronologie galactique | vérifié | `data-isles-infestation-rite-done="yes"`, drapeau `isles-infestation-rite` lu dans le profil, « Le rite a été tenu : l'entrée est close. » |
| 8 | Un enfant n'est jamais cible ni hôte | vérifié | partie relancée sur Eastbank, 13 h (Halcyon Cay n'a aucune zone plage, parc, village ou parc aquatique ; village de Verdant : 0 enfant ; parc aquatique d'Eastbank : 2) : deux œufs QA à 1 m d'un enfant, chasseur à ~4 m ; les œufs s'ouvrent, les parasites visent le chasseur puis un touriste, jamais l'enfant ; aucun hôte enfant sur 10 s |

## Captures

`01-menu-carte-infestation` · `02-hud-jauges` · `03-hud-au-repaire-recharge` · `04b-formes-adn-pres-du-chasseur` ·
`05-ecran-de-fin-bilan` · `06-biomask-carnet-bestiaire` · `07-armurerie-parures` · `08-biomask-parure-portee` ·
`09-foyer-nuit-hud` · `10-aube-foyer-eteint` · `11-chronologie-rite-clos` · `12-enfant-pres-des-oeufs`

## Remarques

- Écran de fin (`05`) : le dialogue est posé sur le panneau du HUD d'Infestation et la carte de quête « I-SC-01 » ;
  les boutons « Rejouer / Quitter » recouvrent cette carte. Lisible, mais à relire en revue artistique.
- Crochets QA : `infestation.fast` ne passe aucun être vivant au jeu (`live: []`), les parasites n'y trouvent pas d'hôte ;
  dans nos passages, une ruche née d'œufs restés dormants a retiré du terrain les adultes posés loin d'elle, et `purge`
  n'a plus amené la victoire. Une fin obtenue par `fast` (hors du pas de la page) ne clôt pas le rite : la clôture
  (`closeInfestationRite`, `app/game/IslesModeV1.tsx`) n'est appelée que lorsque le pas de la page voit la partie finir.
  Ce sont des limites des crochets de recette, pas des défauts observés en jeu ; elles expliquent l'ordre suivi ci-dessus.

## Recette antérieure rejouée

`scripts/qa-isles-infestation-v1.mjs` (inchangé : il ne suppose aucune recharge passive du lance-braise) rejoué le
2026-12-15 sur cette base, sorties hors dépôt : 10 étapes passées, ruche `ruche-1` (45 cellules de résine, 8 formes ADN),
pisteur « 9 hôtes pris · piste fraîche · résine proche », fin « victoire / purge » à 1 440 s de jeu, aucune erreur de page.
- Revue artistique et performance mesurée : non faites.

## Correctif de l'écran de fin (second passage)

La première passe montrait l'écran de fin sous le panneau HUD d'Infestation et sous la carte de quête « I-SC-01 »
(`05-ecran-de-fin-bilan.png`). Le correctif fait trois choses dans `IslesInfestationV1.module.css` :

- il passe l'écran de fin au-dessus du HUD (`z-index` 60 au lieu de 5) ;
- il fonce le voile (opacité 0,92 au lieu de 0,78) ;
- il rend opaque le registre du rite.

La capture `05b-ecran-de-fin-au-dessus-du-hud.png` vient d'un second passage du script, fait après le correctif.
Le bilan est au premier plan, rien ne le chevauche, et Rejouer et Quitter sont dégagés.

Ce second passage n'a pas abattu les formes posées par le crochet QA : son bilan ne compte que les œufs et l'île purgée,
et le point 1 y est noté en échec. C'est la limite des crochets décrite plus haut, pas un défaut de jeu. Les autres
fichiers et `verification.json` restent ceux de la première passe.
