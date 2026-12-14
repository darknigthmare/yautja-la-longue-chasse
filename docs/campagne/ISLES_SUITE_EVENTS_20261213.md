# The Isles — Suite de la Bible : épreuves, événements, Radio des Îles (13 décembre 2026)

Décisions de l'utilisateur, section B. Code : `app/game/isles/islesBibleSuiteTrialsV1.ts`,
`islesBibleSuiteEventsV1.ts`, `islesBibleSuiteRadioV1.ts`. Tests : `tests/isles-bible-suite-events-v1.test.mjs`.
Phase 1 : modules purs, non branchés au jeu (la boucle, la sauvegarde et l'interface viennent en phase 2).

## 1. Épreuves chronométrées (I-AN-44)

La Bible annonce 12 parcours. La canopée de Verdant (`canopee-verdant`, islesFreeHuntV1.json) existe ; les 11 autres :

| Id | Île · zone | Mode | Longueur | Or / argent / bronze (s) | Ouverture | Fenêtre |
| --- | --- | --- | --- | --- | --- | --- |
| toits-de-calder | Calder · 4.1 | toits | 566 m, +62 m | 132 / 182 / 248 | Calder visitée | 20 h – 5 h |
| canyons-de-redmesa | Redmesa · 1S.1 | canyon | 704 m | 138 / 190 / 259 | Redmesa visitée | clair, canicule, brouillard |
| telepherique-de-hollowpine | Hollowpine · 2.2 | câble | 649 m, +148 m | 183 / 252 / 344 | récompense de I-AN-23 | — |
| glacier-de-frost-isle | Frost Isle · 13.3 | glace | 630 m | 125 / 172 / 235 | Frost Isle visitée | clair, neige, brouillard |
| blizzard-de-frost-isle | Frost Isle · 13.1 | glace | 433 m | 92 / 127 / 173 | récompense de I-AN-26 | blizzard ou neige |
| passes-des-shallows | Shallows · 10.2 | nage | 327 m | 157 / 216 / 295 | récompense de I-AN-05 | 21 h – 5 h |
| toits-de-maple-hollow | Hollowpine · 2.4 | toits | 335 m | 65 / 90 / 122 | Hollowpine, réputation 2 | 22 h – 5 h |
| tribunes-des-jumelles | Calder · 4.17 | toits | 429 m | 89 / 123 / 167 | Calder, réputation 3 | 1 h – 5 h (jamais un soir de match) |
| ruines-de-solana | Solana · 11.4 | escalade | 270 m | 85 / 117 / 160 | Solana visitée | 19 h – 7 h |
| grande-roue-d-ashgrove | Grayhaven · 1N.4 | escalade | 150 m, +50 m | 76 / 105 / 143 | Grayhaven, réputation 9 | — |
| calanques-de-solana | Solana · 11.5 | canyon | 478 m | 117 / 161 / 220 | Solana, réputation 2 | clair, canicule |

**Formule.** `or = ⌈ longueur horizontale / vitesse(mode) + montée / 1,6 + anneaux × 1,5 ⌉`, `argent = ⌈ or × 1,375 ⌉`,
`bronze = ⌈ or × 1,875 ⌉`. Les deux facteurs sont ceux de la canopée (40 / 55 / 75 s), pour que tous les parcours
gardent le même écart entre médailles. Vitesses d'or (m/s) : toits 7, escalade 4,5, canyon 6,5, câble 8, glace 5,5,
nage 2,2 : un peu sous la course libre, car le parcours impose sa ligne. Honneur à la première médaille de chaque
rang : 150 / 100 / 50 (comme la canopée, dans la fourchette « épreuve : 50 à 150 » de Verdant). Course perdue au sol
sous `failBelow` ou après bronze × 1,5.

**Choix des lieux.** Les cinq cités par I-AN-44 (toits de Calder, canyons, téléphérique, glacier, et la canopée
existante), les trois ouvertes par les annexes (passes, téléphérique, blizzard), puis les épreuves que les zones
nomment : toits de maisons de Maple Hollow et toit de stade (extension métropole, sections 4 et 7), escalade des ruines
antiques (11.4) et de la grande roue d'Ashgrove (1N.4). Les calanques complètent Solana. Les anneaux sont placés en
mètres depuis l'ancre de la zone, en attendant un relevé en jeu.

## 2. Événements aléatoires (I-AN-43) et grande ville

Déjà présents (9) : évasion de Blackrock, éruption de l'Ember, trois battues, ouragan, mutinerie, incendie de
Grayhaven (`cendres`), réunion à la grande roue. L'évasion, l'incendie et le hold-up de la liste sont ainsi couverts
(le hold-up par le braquage de Calder). Les 11 ajoutés : trafic attaqué (Shallows), fusillade (Dustwater), animal en
ville (Maple Hollow), accident (Steelwater), braconniers (Tallgrass), contrôle de police (Eastbank), livraison de
drogue (Steelwater), noyade (Coral Key), chasseur en danger (Hollowpine), convoi (Route 9), poursuite (Saltmarsh).

Les 11 de la grande ville reprennent le tableau 7.1 des zones, une règle par événement : dealer, gang vaudou,
commissariat, braquage, ring de boxe, piège de l'OWLF, vente d'armes, punks du métro, otages du métro, otages des
bureaux, poursuite en voiture.

**Règle d'honneur commune.** Chaque participant a un rôle : *proie* (honneur du type + bonus de l'événement),
*interdit* (le tuer : faute, −60), *otage* (faute et événement perdu), *à sauver* (honneur s'il sort vivant, faute
s'il est tué). La récompense n'est donnée que si l'événement est réglé sans faute. Le chasseur blessé et désarmé, le
routier coincé : sans défense, donc jamais des proies. Aucun enfant ne prend part à un événement : le validateur le
refuse et un enfant touché compte toujours comme faute.

**Chances.** De 0,10 (otages, ring) à 0,35 (dealer) par jour de jeu, trois événements de la suite au plus en même
temps. Le tirage dépend de la graine et du jour ; l'heure de départ tombe dans la fenêtre de l'événement ; météo,
alerte et île visitée sont vérifiées au moment du départ.

**Ring de boxe.** Le jeune Yautja enchaîné est un individu de la scène : libéré, il choisit lui-même sa sortie ; le
journal ne lui prête ni gratitude ni dette. Ce que la scène doit encore nommer (clan, raison de sa capture) reste à
écrire avec la fiche de relecture avant la phase 2.

## 3. Radio des Îles

Bandeau texte, sans voix. C'est la radio humaine de l'archipel, captée par le masque : les animateurs ne disent que
ce que des humains ont pu voir (un corps, une silhouette, des traces en hauteur) et ne nomment jamais le chasseur.
Une ligne au plus toutes les 90 s de jeu, chaque sujet a son propre délai (5 à 20 min) ; noyade, braquage, otages et
civil tué passent outre le délai commun. Jamais deux fois de suite la même ligne d'un sujet. Ligne affichée 8 s.
