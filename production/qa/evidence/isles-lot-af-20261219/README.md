# Preuves au navigateur — lots AD et AF (19 décembre 2026)

Recette : `node scripts/qa-isles-lot-af-20261219.mjs [--only syringe,solvent,griffe,hale,boucher]`. Le vrai
`IslesModeV1` (archipel), Chromium sans écran, rendu logiciel SwiftShader, 960 × 540. Les gestes sont au clavier
(9, 0, E, F, T, G) ; les crochets QA ne font que la mise en place, listés dans chaque fichier `verification*.json`.
Aucune mesure de performance.

Trois passes sont gardées, toutes sans erreur de page :

| Fichier | Passe | Scènes réussies |
|---|---|---|
| `verification.json` | les cinq scènes à la suite | seringue, Vieille-Griffe ; dissolvant et Hale bloqués ; Boucher sans la rupture |
| `verification-solvent.json` | dissolvant seul | dissolvant |
| `verification-boucher.json` | Boucher seul | Boucher, les trois phases |

Les images `a-*`, `c-*` et `d-*` viennent de la première passe, `b-*` de la deuxième, `e-*` de la troisième.

## Ce que montre chaque image

| Image | Ce qu'on y voit | Ce qu'on n'y voit pas |
|---|---|---|
| `a-seringue-prelevement.jpg` | journal : « Signature calibrée : chauves-souris. Le masque relève sa piste pendant 45 s. », après la touche 9 sur une trace de l'écosystème (Verdant, 9.2) | la trace elle-même ; aucune animation propre |
| `a-seringue-piste.jpg` | tiroir « État » : « Piste : Signature de Wolf · chauves-souris · piste à 4 m · cap ouest · 40 s » | — |
| `b-dissolvant-1-refus-trophee.jpg` | braconnier armé abattu à la lame (4 coups) ; touche 0 : « Dissolvant de Wolf : prenez d'abord le trophée de cette proie. Charge conservée. » | la dépouille : elle est cachée par le chasseur et le toit voisin |
| `b-dissolvant-2-depouille-reglee.jpg` | « Trophée pris : braconnier. » (T maintenu) | idem |
| `b-dissolvant-3-dissoute.jpg` | « La dépouille se dissout. Personne ne la trouvera. » ; le corps n'est plus dans la liste des personnes (`bodyGoneFromView`) | la disparition à l'image : la dépouille n'était déjà pas visible |
| `c-vieille-griffe-tiroir.jpg` | tiroir « Contrats » et bandeau « Mission engagée » : l'étape « … abattre Vieille-Griffe, qui fouille les berges du lac en fin de journée. » ; journal : « Une présence rôde : Vieille-Griffe. » | la mission jouée jusque-là : elle est ouverte à sa dernière étape par `missionStart`. L'écran est rouge : la scène I-SC-02 (cordon) s'est ouverte au même moment |
| `c-vieille-griffe-lac.jpg` | le même écran rouge, l'étape dans la liste | Vieille-Griffe : elle est appelée par l'étape (`legendCalledByStep: true`), mais pas visible |
| `d-hale-absent.jpg` | **échec** : le glacier sans Hale | le combat. Voir plus bas |
| `e-boucher-1-radio-troisieme-crime.jpg` | de nuit à Calder : « Mission annexe · Le Boucher — La radio a signalé trois crimes. La police ne trouve pas le tueur. » | la ligne de radio du troisième crime et « Trois crimes signalés… » : dites par le jeu (`thirdCrime.count: 3`), elles étaient déjà sorties du journal (4 lignes) et le bandeau portait une autre dépêche |
| `e-boucher-2-filature.jpg` | « Le Boucher de Calder t'a vu. » ; il reste à 9 m (`shadow`, `mode: shadow`) | sa silhouette se distingue mal dans la nuit |
| `e-boucher-3-hachoir.jpg` | « Le Boucher de Calder sort son hachoir et vient au contact. » ; il est au contact du chasseur, repère « Engagé » | — |
| `e-boucher-4-rompt.jpg` | « … une ruse : se fond dans la ville dès qu'il est blessé », « … rompt et se fond dans la ville. », repère « Blessé · 44 % » ; il s'éloigne (`mode: vanish`, 9,4 m) | — |

Trace du Boucher (`verification-boucher.json`, `trace`) : apparu de lui-même après le troisième crime, absent avant ;
`suit` de 0 à 14 s à 9 m sans coup ; `hachoir` à 14 s ; `fond` à 21,8 s après les coups de lame du chasseur.

## Ce qui n'a pas pu être capturé

- **Hale, un coup enregistré (lot AD).** Non capturé. À la station polaire, G est pris par un motoneige (« Agrippé : le
  flanc ») au lieu de fouiller la salle radio ; ouvrir l'étape du combat par `missionStart` n'a pas fait venir Hale au
  glacier. Cause non cherchée. Le combat de Hale reste prouvé par les tests du lot AD et par la capture du lot AB, pas
  par ce lot.
- **Dissolvant dans la passe complète.** Après la scène de la seringue, la cible n'est pas tombée en 90 coups ; seule,
  la scène réussit. Cause non cherchée.
- **La dépouille et sa disparition à l'image**, et **Vieille-Griffe à l'image** : voir le tableau.

## Défaut vu pendant la recette

« Radio : « Contact ! » L'escouade de Le Boucher de Calder converge. » : le module des escouades (`islesSquadsV1`) prend
le Boucher pour un chef d'escouade et lance l'appel radio ; l'alerte de l'île monte (« Renforts : 2 (police) »). Sa
conduite ne donne pas l'alerte, mais les escouades le font pour lui. Non corrigé dans ce lot.
