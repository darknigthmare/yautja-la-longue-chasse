# The Isles — Fiches son du 13 décembre 2026 : musique, effets et voix du chasseur

**Statut :** fiches de production seulement (décision du 13 décembre 2026, réponse 48 : « audio : fiches seulement »). Aucun fichier son, aucun code audio. Rien ici n'est encore joué par le jeu.

**Ce que ces fiches couvrent :** les systèmes du chasseur écrits le même jour (modules `app/game/isles/islesHunter*V1.ts`) : statut Bad Blood et rachat, combat entre chasseurs, récompenses de réputation, salle des trophées du vaisseau, voyage rapide, agrippement aux véhicules, longue nage et grappin.

**Suite du catalogue :** [ISLES_PRODUCTION_COMPLETE_20261121.md](ISLES_PRODUCTION_COMPLETE_20261121.md), sections 2 (musique) et 3 (sons). Le catalogue s'arrêtait à MUS-128, I-SFX-18 et I-VO-09. Les numéros ci-dessous prennent la suite ; **à vérifier à l'intégration** : d'autres chantiers du 13 décembre peuvent avoir réservé les mêmes numéros.

**Règles communes**

- Tout est instrumental. Aucune mélodie, aucun son et aucune voix repris d'un film, d'une série ou d'un jeu : créations originales du projet.
- Les Yautja ne parlent pas une langue humaine. Leurs voix sont des clics, des trilles, des grondements et des souffles. Avant d'enregistrer, choisir la variante de référence de l'individu (mandibules, registre) dans [Gestes et voix](culture-yautja/GESTES_ET_VOIX.md) et passer la [fiche de relecture](culture-yautja/RELECTURE_DES_CREATIONS.md).
- Aucune voix d'enfant.
- Chaque fiche nomme l'événement du code qui déclenche le son. Le son s'ajoutera à l'étape d'intégration, sans changer la logique.
- Niveaux : les effets du chasseur restent sous les voix humaines proches ; un son qui signale un danger (prise qui lâche, souffle court) passe au-dessus de la musique.

---

## 1. Musique

| ID | Titre | Quand | Durée, tempo, ton | Prompt |
| --- | --- | --- | --- | --- |
| MUS-129 | La rayure | le chasseur est déclaré Bad Blood des Îles (`recordIslesHunterFaultV1`, verdict `declared`) ; reste en couche basse tant que le statut dure | 2:30 · 58 BPM · Do dièse mineur · boucle | `Instrumental loop for an alien hunter cast out by his own clan on a tropical archipelago. 58 BPM, C sharp minor. A single low frame drum struck off the beat, a scraped metal tone like a blade dragged across a mask, hollow wooden flute with no vibrato, long silences. No melody resolves. No choir, no vocals.` |
| MUS-130 | Le rachat | chasse de rachat en cours (`beginIslesHunterRedemptionV1` accepté) jusqu'au retour à l'autel | 3:00 · 72 BPM · Ré mineur · boucle, deux couches (traque, retour) | `Instrumental two-layer loop for a hunt of redemption. 72 BPM, D minor. Layer one: patient log drums, low marimba, breath-like pads, the island motif of MUS-96 played incomplete. Layer two, added when the trophy is carried home: the same motif completed by low strings. Restrained, never triumphant. No vocals.` |
| MUS-131 | La gravure de retour | rachat accompli (`completeIslesHunterRedemptionV1`, `redeemed`) | 0:20 · libre · Ré majeur · une fois | `Instrumental 20-second cue: a stone chisel rhythm, three strokes, then the full island motif on marimba and low strings, ending on an open fifth. No vocals.` |
| MUS-132 | Duel sanctionné | duel en cours (`answerIslesHunterDuelV1`, `started`) | 2:00 · 100 BPM · Mi phrygien · boucle | `Instrumental loop for a ritual duel between two alien hunters watched by their clan. 100 BPM, E Phrygian. Two hand drums answering each other left and right, bone rattles, a low drone that rises each time one is hurt. Ceremonial, not chaotic. No vocals.` |
| MUS-133 | La soute aux trophées | à bord du vaisseau, salle des trophées ouverte (`islesHunterShipOpenV1`) | 2:30 · 54 BPM · Sol mineur · boucle | `Instrumental ambient loop inside the hold of an alien hunting ship lined with trophies. 54 BPM, G minor. Deep engine hum as a pedal note, slow glassy tones, distant soft bone chimes, warm low pad. Calm, proud, intimate. No vocals.` |
| MUS-134 | La traversée | longue nage : entre quand le chasseur est fatigué (`stepIslesHunterSwimV1`, événement `tired`), se resserre à `exhausted` | 1:30 · 66 BPM · La mineur · boucle, deux couches | `Instrumental two-layer loop for a long exhausting swim between islands. 66 BPM, A minor. Layer one: muffled low pulse like a heartbeat under water, filtered pads. Layer two: the pulse quickens and a thin high string tone wavers. No vocals.` |

**Total : 6 pistes (MUS-129 → MUS-134).** L'exil et l'Enforcer de la campagne (MUS-17 et MUS-18 de la Bible de campagne) restent propres à la campagne ; MUS-129 est la couleur des Îles.

---

## 2. Effets

### I-SFX-19 — Statut et jugement

| Son | Déclencheur | Durée | Description |
| --- | --- | --- | --- |
| `fault-blame` | verdict de gravité `blame` | 0,8 s | un coup sec de pierre contre pierre, mat |
| `fault-grave` | verdict de gravité `judgement` | 1,2 s | deux coups de pierre, le second plus grave, suivi d'un souffle |
| `fault-unseen` | verdict non établi (ni témoin ni trace) | 0,6 s | un seul clic étouffé, très bas : seul le chasseur l'entend |
| `mask-scored` | verdict `declared` (masque rayé) | 2,0 s | lame tirée lentement sur du métal, puis silence d'une demi-seconde |
| `mark-seen` | un autre chasseur voit la marque pour la première fois (message `standing`) | 0,7 s | trille court et descendant, côté observateur |
| `redemption-named` | reddition acceptée à l'autel | 1,5 s | armes posées sur la pierre (deux chocs), puis burin : un trait |
| `redemption-prey` | la proie du rachat est prise | 1,0 s | pulsation grave unique, comme un tambour sous l'eau |
| `redemption-lost` | faute pendant le rachat | 1,2 s | le motif de `redemption-named` coupé net |
| `mask-regraved` | rachat accompli | 2,5 s | burin : trois traits réguliers par-dessus un frottement de métal |
| `bounty-paid` | prime versée (`fellIslesHunterBadBloodV1`) | 1,0 s | osselets jetés sur la pierre |
| `enforcer-call` | arrivée d'un Enforcer (`stepIslesHunterEnforcerV1`, `spawn`) | 2,0 s | appel grave en deux temps, lointain, avec écho de relief |

### I-SFX-20 — Entre chasseurs

| Son | Déclencheur | Durée | Description |
| --- | --- | --- | --- |
| `duel-challenge` | défi lancé | 0,9 s | lames de poignet sorties d'un coup, tenues |
| `duel-accept` | défi accepté | 0,9 s | la même sortie de lames, en réponse, un ton plus bas |
| `duel-refuse` | défi refusé ou expiré | 0,5 s | lames rentrées, sans éclat |
| `duel-yield` | un duelliste met genou à terre | 1,0 s | genou sur le sol, souffle long |
| `duel-broken` | duel rompu (distance, temps, départ) | 0,8 s | deux tambours qui s'arrêtent l'un après l'autre |
| `hunter-hit-blade` | coup de lame reçu d'un chasseur (`resolveIslesHunterHitV1`, dégâts > 0) | 0,4 s | impact sur armure, plus sourd que sur un humain |
| `hunter-hit-plasma` | tir de plasma reçu d'un chasseur | 0,5 s | impact d'énergie sur armure, crépitement bref |
| `hit-refused` | coup refusé (terrain commun, sanctuaire, protection) | 0,2 s | cliquetis léger, côté attaquant seulement |
| `room-rule` | le doyen change le réglage du tir ami | 0,8 s | un coup de gong de pierre ; deux coups quand le tir ami s'ouvre |

### I-SFX-21 — Réputation

| Son | Déclencheur | Durée | Description |
| --- | --- | --- | --- |
| `reputation-up` | niveau gagné (`advanceIslesHunterReputationV1`, `unlocked` non vide) | 1,5 s | burin : un trait, puis résonance de pierre |
| `cosmetic-earned` | une ligne « Gagné : … » | 0,4 s | osselet posé |
| `slot-lost` | un emplacement de trophée repris par une faute | 0,8 s | crochet qui se décroche et retombe |

### I-SFX-22 — Vaisseau et voyage (complète I-SFX-07)

| Son | Déclencheur | Durée | Description |
| --- | --- | --- | --- |
| `ship-call` | appel accepté (`callIslesHunterShipV1`) | 0,8 s | séquence de touches du bracelet, trois tons montants |
| `ship-refused` | appel refusé | 0,3 s | un ton descendant |
| `ship-approach` | pendant l'attente, sur les 6 dernières secondes | 6,0 s | souffle grave qui grossit, presque sans aigu (vaisseau camouflé) |
| `ship-land` | événement `landed` | 2,5 s | air chassé au sol, rampe qui s'ouvre |
| `ship-leave` | événement `left` | 2,5 s | rampe qui se ferme, souffle qui s'éloigne |
| `ship-flight` | phase `flying` | boucle | bourdon de soute, vibration lente |
| `ship-arrive` | événement `arrived` | 2,0 s | décélération, rampe, puis l'ambiance du repaire |

### I-SFX-23 — Salle des trophées

| Son | Déclencheur | Durée | Description |
| --- | --- | --- | --- |
| `trophy-hang` | trophée exposé au mur | 0,7 s | os contre crochet de métal |
| `trophy-pedestal` | trophée posé sur un socle | 0,9 s | os posé sur pierre, court grondement de fierté (voir I-VO-12) |
| `trophy-down` | trophée décroché | 0,5 s | crochet libéré |
| `trophy-arrange` | rangement automatique | 1,5 s | suite rapide de trois accrochages |
| `plaque-read` | plaque de provenance affichée | 0,3 s | gravure qui s'éclaire : tintement cristallin très doux |
| `reliquary-open` | reliquaire regardé | 1,0 s | verre épais qui coulisse |

### I-SFX-24 — S'agripper à un véhicule (complète I-SFX-03)

| Son | Déclencheur | Durée | Description |
| --- | --- | --- | --- |
| `cling-roof` | prise sur le toit (`grabIslesHunterClingV1`) | 0,5 s | choc sourd sur tôle, griffes qui mordent |
| `cling-flank` | prise sur le flanc | 0,5 s | choc latéral, frottement d'armure contre carrosserie |
| `cling-under` | prise sous le châssis | 0,6 s | main sur longeron, cliquetis de métal chaud |
| `cling-noticed` | le conducteur a senti le poids (`noticed`) | 0,4 s | suspension qui s'écrase, vu de l'intérieur (voir I-VO-13) |
| `cling-shift` | changement de prise (début, puis événement `shifted`) | 1,2 s | griffes qui glissent, nouvelle prise |
| `cling-wind` | agrippé, selon la vitesse du véhicule | boucle | vent sur le masque, hauteur liée à la vitesse ; sous le châssis : roulement et gravier |
| `cling-warn` | événement `warn` (prise sous le seuil) | 0,8 s | griffes qui crissent sur le métal, deux fois |
| `cling-fall` | événement `fell` | 1,5 s | prise arrachée, roulé-boulé sur le sol du lieu (route, ballast, eau) |
| `cling-leap` | saut volontaire (`release`) | 0,7 s | poussée, atterrissage maîtrisé |

Variantes par famille de transport : rail (ballast, caténaire), route (asphalte, piste), mer (coque, embruns), air (patin d'hélicoptère, rotor au-dessus), câble (cabine, galets du téléphérique).

### I-SFX-25 — Longue nage

| Son | Déclencheur | Durée | Description |
| --- | --- | --- | --- |
| `swim-stroke` | nage en surface | boucle | brasses lourdes, armure dans l'eau |
| `swim-sprint` | nage forcée (`sprinting`) | boucle | brasses rapprochées, souffle marqué |
| `swim-dive` | événement `dived` | 0,8 s | plongeon court, monde assourdi (filtre passe-bas sur tout le mixage) |
| `swim-under` | sous la surface | boucle | bulles du masque, battement lent |
| `swim-surface` | événement `surfaced` | 0,8 s | sortie de l'eau, retour du mixage normal |
| `swim-tired` | événement `tired` | 1,0 s | souffle rauque en deux temps |
| `swim-exhausted` | événement `exhausted` | 1,2 s | brasse manquée, eau avalée |
| `swim-gasp` | événement `gasp` | 0,6 s | alerte du masque : trois bips sourds |
| `swim-drowning` | événement `drowning`, puis chaque seconde de dégâts | 1,0 s | toux noyée, battement de cœur |

### I-SFX-26 — Grappin (complète I-SFX-02)

| Son | Déclencheur | Durée | Description |
| --- | --- | --- | --- |
| `grapple-fire` | tir accepté (`fireIslesHunterGrappleV1`) | 0,4 s | détente pneumatique, câble qui file |
| `grapple-refused` | tir refusé | 0,2 s | clic à vide |
| `grapple-hook` | événement `hooked`, selon la matière (pierre, tôle, bois, béton) | 0,4 s | crochet qui mord |
| `grapple-reel` | phase `reeling` | boucle | treuil, câble tendu qui chante |
| `grapple-arrive` | événement `arrived` | 0,5 s | rétablissement, crochet rappelé |
| `grapple-release` | événement `released` | 0,4 s | câble qui claque et rentre |
| `grapple-ready` | fin du délai de réarmement | 0,2 s | cran du treuil |
| `grapple-water-exit` | tir depuis l'eau, à l'arrivée | 0,8 s | corps qui sort de l'eau, ruissellement |

**Total : 8 familles (I-SFX-19 → I-SFX-26), 62 sons.**

---

## 3. Voix

| ID | Qui | Contenu | Lignes |
| --- | --- | --- | --- |
| I-VO-10 | **Sœur-de-Pierre**, gardienne de l'autel (très âgée, ne chasse plus) | clics et trilles lents, graves, espacés : elle nomme une faute, déclare un Bad Blood, nomme la chasse de rachat, reçoit le trophée, regrave le masque. Aucun mot humain ; le sens passe par le sous-titre et le geste (le burin). | 12 |
| I-VO-11 | **Enforcer du clan** | appel de traque en deux temps, grondement de mise en garde, clic d'identification avant le combat, souffle à la mort. Registre plus lourd que celui du chasseur. | 10 |
| I-VO-12 | **Le chasseur** (efforts) | prise qui tient (grognement bref), prise qui glisse, chute, saut ; nage : souffle régulier, souffle court, eau avalée ; grappin : effort du rétablissement ; duel : défi (rugissement court), genou à terre (souffle long) ; fierté devant un socle (grondement bas). À décliner pour chaque variante de voix du créateur de chasseur. | 16 par variante |
| I-VO-13 | **Humains à bord d'un véhicule** (conducteurs de pick-up, de motoneige, de petit bateau) | réactions au poids ressenti (`noticed`) : surprise, regard dans le rétroviseur, coup de frein, appel radio. Exemples : « T'as senti ça ? », « Y a quelque chose sur le toit. », « Arrête-toi, j'te dis. », « Central, j'ai un truc accroché à la benne. » Jamais de description du Yautja : ils ne savent pas ce que c'est. | 24 |
| I-VO-14 | **Humains à un arrêt** (voyageurs, dockers) | réactions à un chasseur aperçu sur un flanc ou un toit à l'arrêt : doute, peur, appel à la police. Exemples : « Regarde le toit du bus… », « L'air bouge, là. » | 20 |
| I-VO-15 | **Chasseurs de la salle** (autres joueurs) | réactions non verbales à la marque d'un Bad Blood (trille d'alerte), salut de duel (clic double), salut à un visiteur dans la soute (clic bref). | 6 par variante |

**Total : 6 ensembles (I-VO-10 → I-VO-15).** Les voix humaines suivent les règles de I-VO-01 à I-VO-05 (langue, registre par île).

---

## 4. Ce qui reste à décider

1. Numéros : confirmer MUS-129 → MUS-134, I-SFX-19 → I-SFX-26 et I-VO-10 → I-VO-15 contre les autres chantiers du 13 décembre.
2. Variante de voix de Sœur-de-Pierre et de l'Enforcer (fiche de relecture culturelle).
3. MUS-129 en couche permanente ou seulement à la déclaration : à essayer en jeu, une boucle d'exil peut lasser sur une longue session.
4. Le filtre de mixage sous l'eau (`swim-dive`) touche tout le moteur audio : à voir avec l'auteur de `islesAudioEngineV1.ts` à l'intégration.
