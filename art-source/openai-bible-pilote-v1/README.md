# Pilote OpenAI fidèle à la Bible (v1)

Story : ART-OPENAI-BIBLE-PILOTE · 19 décembre 2026

## Objet

Premier lot de 50 images neuves (10 par famille : HUD du biomasque, UI, planètes,
trophées, illustrations) dessinées d'après la Bible de campagne, pour juger la
direction avant de lancer des vagues. Chaque image nomme l'asset runtime dont elle
serait l'homologue (`counterpartOf`) ; elle n'en reprend pas le dessin.

## Choix

- **Sources** : `docs/campagne/BIBLE_DE_CAMPAGNE.md` (rites L-01 à L-09, rangs,
  Bad Blood/Enforcer, interface), `planetes-tribus/PLANETES.md` (noms et biomes),
  `culture-yautja/RELECTURE_DES_CREATIONS.md` (scènes de direction, visuels en jeu)
  et `culture-yautja/PROVENANCE_DES_TROPHEES.md`.
- **Designs originaux** : chaque prompt exige un design qui ne reprend aucun film ni
  personnage de franchise. Après la première passe, les chasseurs des illustrations
  ressemblaient trop au masque en dôme et aux tresses autour du visage vus au cinéma.
  La v2 impose donc un design de chasseur propre au jeu : tentacules nouées en
  tresses derrière la tête, visière en pointe de flèche à fente unique, visage non
  humain à quatre mandibules courtes. **Cet écart est à valider par la direction
  artistique**, car la Bible prend les têtes de tournage de 1987 comme repères.
- **Code d'honneur** : aucun enfant (les jeunes du pack sont des adultes), aucune
  victime désarmée. Le seul trophée humain (TRO-06) est celui d'un soldat tombé
  armé, présenté avec son arme et son casque, sans chair. Les plaques d'unité sont
  illisibles. Aucun texte sauf la planche de glyphes HUD-05, faite de glyphes
  inventés.
- **Palette** : HUD en rouge-orangé #ff4a1c et ambre #ffb347, avec du cyan #4fd6e0
  réservé au scanner. UI en bronze noirci, os, cuir sombre et filets ambrés.
  Planètes selon la table « Direction visuelle » de PLANETES.md.
- **Modèles** : gpt-image-2 pour les images opaques (planètes, illustrations, deux
  fonds d'UI) et gpt-image-2.6-flare pour le fond transparent (HUD, icônes,
  trophées), que gpt-image-2 refuse. Qualité `high`, PNG n=1, puis WebP qualité 90
  et alphaQuality 100. Aucun repli vers gpt-image-1 n'a été nécessaire.
- **Requêtes API** : 62, dont 50 en première passe, 11 reprises et un refus du
  filtre de sécurité (ILL-05 v2, « violence »). Le refus est consigné dans `ledger.jsonl`.

## Fichiers

- `prompts.jsonl` : prompts finaux (champ `revision` sur les images reprises).
- `ledger.jsonl` : journal de chaque requête (modèle, taille, sha256 du PNG, octets, horodatage, erreurs).
- `provenance.json` : provenance par image, avec le sha256 du PNG source et du WebP.
- `<famille>/<id>.webp` : images finales. Les PNG bruts restent hors dépôt.
- `planches/planche-<famille>.webp` : planches contact relues.
- Générateur : `scripts/generate-openai-bible-pilote-v1.mjs`.

## Relecture par image

| id | famille | titre | counterpartOf | Bible | modèle | verdict |
| --- | --- | --- | --- | --- | --- | --- |
| HUD-01 | HUD | Cadre de lentille du biomasque | `public/game/hud/field/mask-on.webp` | `BIBLE_DE_CAMPAGNE.md#Pack, Harek, O1, interface`<br>`culture-yautja/RELECTURE_DES_CREATIONS.md#Visuels en jeu` | gpt-image-2.6-flare | Gardé |
| HUD-02 | HUD | Réticule en recherche | `public/game/hud/field/target-searching.webp` | `BIBLE_DE_CAMPAGNE.md#Pack, Harek, O1, interface`<br>`culture-yautja/RELECTURE_DES_CREATIONS.md#Visuels en jeu` | gpt-image-2.6-flare | Gardé |
| HUD-03 | HUD | Réticule verrouillé | `public/game/hud/field/target-locked.webp` | `BIBLE_DE_CAMPAGNE.md#Pack, Harek, O1, interface`<br>`culture-yautja/RELECTURE_DES_CREATIONS.md#Visuels en jeu` | gpt-image-2.6-flare | Gardé |
| HUD-04 | HUD | Surimpression de vision thermique | — | `BIBLE_DE_CAMPAGNE.md#Pack, Harek, O1, interface`<br>`culture-yautja/RELECTURE_DES_CREATIONS.md#Visuels en jeu` | gpt-image-2.6-flare | Gardé — vignette sombre opaque aux bords, à vérifier en jeu |
| HUD-05 | HUD | Planche de glyphes de compte à rebours | `public/game/assets/badlands/recovery-20261204/black-red-glyph-display.png` | `BIBLE_DE_CAMPAGNE.md#Pack, Harek, O1, interface`<br>`culture-yautja/RELECTURE_DES_CREATIONS.md#Visuels en jeu` | gpt-image-2.6-flare | Gardé |
| HUD-06 | HUD | Jauge d'énergie | `public/game/hud/field/energy.webp` | `BIBLE_DE_CAMPAGNE.md#Pack, Harek, O1, interface`<br>`culture-yautja/RELECTURE_DES_CREATIONS.md#Visuels en jeu` | gpt-image-2.6-flare | Gardé — cyan dominant, réservé normalement au scanner |
| HUD-07 | HUD | Jauge d'intégrité | `public/game/hud/field/integrity.webp` | `BIBLE_DE_CAMPAGNE.md#Pack, Harek, O1, interface`<br>`culture-yautja/RELECTURE_DES_CREATIONS.md#Visuels en jeu` | gpt-image-2.6-flare | Gardé |
| HUD-08 | HUD | Icônes de camouflage actif / coupé | `public/game/hud/field/cloak-on.webp` | `BIBLE_DE_CAMPAGNE.md#Pack, Harek, O1, interface`<br>`culture-yautja/RELECTURE_DES_CREATIONS.md#Visuels en jeu` | gpt-image-2.6-flare | Refait une fois (v1 : silhouette encapuchonnée hors sujet). v2 gardée, silhouette à tresses à surveiller (proche du profil filmique) |
| HUD-09 | HUD | Icône du medicomp | `public/game/hud/field/medicomp.webp` | `BIBLE_DE_CAMPAGNE.md#Pack, Harek, O1, interface`<br>`culture-yautja/RELECTURE_DES_CREATIONS.md#Visuels en jeu` | gpt-image-2.6-flare | Gardé |
| HUD-10 | HUD | Marqueurs d'objectifs | `public/game/hud/v202/objective-traquer.webp` | `BIBLE_DE_CAMPAGNE.md#Pack, Harek, O1, interface`<br>`culture-yautja/RELECTURE_DES_CREATIONS.md#Visuels en jeu` | gpt-image-2.6-flare | Gardé |
| UI-01 | UI | Panneau de menu principal | `public/game/assets/v135/gauntlets/city-hunter/03-panel.svg` | `BIBLE_DE_CAMPAGNE.md#L-08 — Les trois voies du clan`<br>`BIBLE_DE_CAMPAGNE.md#L-09 — Navire de clan et guerre` | gpt-image-2.6-flare | Gardé |
| UI-02 | UI | Boutons trois états | `public/game/assets/v135/gauntlets/dek/03-panel.svg` | `BIBLE_DE_CAMPAGNE.md#L-08 — Les trois voies du clan`<br>`BIBLE_DE_CAMPAGNE.md#L-09 — Navire de clan et guerre` | gpt-image-2.6-flare | Gardé |
| UI-03 | UI | Icône d'armure | `public/game/assets/v2/ui/customization/armor-hunter.webp` | `BIBLE_DE_CAMPAGNE.md#L-08 — Les trois voies du clan`<br>`BIBLE_DE_CAMPAGNE.md#L-09 — Navire de clan et guerre` | gpt-image-2.6-flare | Gardé — icône à fond carré plein malgré l'alpha |
| UI-04 | UI | Icône de voyage | `public/game/hud/isles/den-travel.png` | `BIBLE_DE_CAMPAGNE.md#L-08 — Les trois voies du clan`<br>`BIBLE_DE_CAMPAGNE.md#L-09 — Navire de clan et guerre` | gpt-image-2.6-flare | Gardé |
| UI-05 | UI | Icône des trophées | `public/game/hud/isles/den-trophies.png` | `BIBLE_DE_CAMPAGNE.md#L-08 — Les trois voies du clan`<br>`BIBLE_DE_CAMPAGNE.md#L-09 — Navire de clan et guerre` | gpt-image-2.6-flare | Gardé |
| UI-06 | UI | Icône de sauvegarde | `public/game/hud/isles/den-save.png` | `BIBLE_DE_CAMPAGNE.md#L-08 — Les trois voies du clan`<br>`BIBLE_DE_CAMPAGNE.md#L-09 — Navire de clan et guerre` | gpt-image-2.6-flare | Gardé |
| UI-07 | UI | Fond d'écran du conseil du clan | `public/game/clan-ship/interiors/conseil-v1.webp` | `BIBLE_DE_CAMPAGNE.md#L-08 — Les trois voies du clan`<br>`BIBLE_DE_CAMPAGNE.md#L-09 — Navire de clan et guerre`<br>`BIBLE_DE_CAMPAGNE.md#Clans, pyramide, guerre, contrats, vieillissement` | gpt-image-2 | Gardé |
| UI-08 | UI | Fond d'écran du navire de clan | `public/game/clan-ship/interiors/hangar-v1.webp` | `BIBLE_DE_CAMPAGNE.md#L-08 — Les trois voies du clan`<br>`BIBLE_DE_CAMPAGNE.md#L-09 — Navire de clan et guerre` | gpt-image-2 | Gardé |
| UI-09 | UI | Médaillon des trois cercles | `public/game/interface/distinctions/pit-title-trophy-keeper.webp` | `BIBLE_DE_CAMPAGNE.md#L-03 — La cérémonie du masque`<br>`BIBLE_DE_CAMPAGNE.md#L-08 — Les trois voies du clan`<br>`BIBLE_DE_CAMPAGNE.md#L-09 — Navire de clan et guerre` | gpt-image-2.6-flare | Gardé |
| UI-10 | UI | Insignes de rang | `public/game/interface/distinctions/pit-title-trophy-keeper.webp` | `BIBLE_DE_CAMPAGNE.md#Échelle des rangs (note du 27 juin 2022, complétée)` | gpt-image-2.6-flare | Gardé — léger halo rouge résiduel dans l'alpha |
| PLA-01 | Planètes | Monde natal des chasseurs | `public/game/assets/v37/tribes/v2/homeworld-darkjungle-v2--fbc392bc9618642d.webp` | `BIBLE_DE_CAMPAGNE.md#Monde natal et hub`<br>`BIBLE_DE_CAMPAGNE.md#Monde natal — reprise orientée action V245` | gpt-image-2 | Gardé |
| PLA-02 | Planètes | Mycora-Nox | `public/game/planets/v10/planet-mycora-nox.webp` | `planetes-tribus/PLANETES.md#Direction visuelle et usages préparés`<br>`planetes-tribus/PLANETES.md#Concordance des noms et des identifiants` | gpt-image-2 | Gardé |
| PLA-03 | Planètes | Serekh-9 | `public/game/planets/v10/planet-serekh-9.webp` | `planetes-tribus/PLANETES.md#Direction visuelle et usages préparés`<br>`planetes-tribus/PLANETES.md#Concordance des noms et des identifiants` | gpt-image-2 | Gardé |
| PLA-04 | Planètes | Nivalis-K | `public/game/planets/v10/planet-nivalis-k.webp` | `planetes-tribus/PLANETES.md#Direction visuelle et usages préparés`<br>`planetes-tribus/PLANETES.md#Concordance des noms et des identifiants` | gpt-image-2 | Gardé |
| PLA-05 | Planètes | Kaail-Prime | `public/game/planets/v10/planet-kaail-prime.webp` | `planetes-tribus/PLANETES.md#Direction visuelle et usages préparés`<br>`planetes-tribus/PLANETES.md#Concordance des noms et des identifiants` | gpt-image-2 | Gardé |
| PLA-06 | Planètes | Oseris-IV | `public/game/planets/v10/planet-oseris-iv.webp` | `planetes-tribus/PLANETES.md#Direction visuelle et usages préparés`<br>`planetes-tribus/PLANETES.md#Concordance des noms et des identifiants` | gpt-image-2 | Gardé |
| PLA-07 | Planètes | Umbra-Terminus | `public/game/planets/v10/planet-umbra-terminus.webp` | `planetes-tribus/PLANETES.md#Direction visuelle et usages préparés`<br>`planetes-tribus/PLANETES.md#Concordance des noms et des identifiants` | gpt-image-2 | Gardé |
| PLA-08 | Planètes | Cinder-12 | `public/game/planets/v10/planet-cinder-12.webp` | `planetes-tribus/PLANETES.md#Direction visuelle et usages préparés`<br>`planetes-tribus/PLANETES.md#Concordance des noms et des identifiants` | gpt-image-2 | Gardé |
| PLA-09 | Planètes | Pelagos-M | `public/game/planets/v10/planet-pelagos-m.webp` | `planetes-tribus/PLANETES.md#Direction visuelle et usages préparés`<br>`planetes-tribus/PLANETES.md#Concordance des noms et des identifiants` | gpt-image-2 | Gardé |
| PLA-10 | Planètes | Xeno Prime | — | `planetes-tribus/PLANETES.md#Xeno Prime et les autres annexes`<br>`BIBLE_DE_CAMPAGNE.md#L-07 — La reine` | gpt-image-2 | Gardé |
| TRO-01 | Trophées | Crâne à quatre narines | `public/game/assets/v17/enemy-trophies/enemy-trophy-crane-a-quatre-narines.webp` | `culture-yautja/PROVENANCE_DES_TROPHEES.md#Le manteau osseux de Killer of Killers`<br>`BIBLE_DE_CAMPAGNE.md#Honneur, Bad Blood et Enforcer` | gpt-image-2.6-flare | Gardé |
| TRO-02 | Trophées | Crâne canin à crête | `public/game/assets/v17/enemy-trophies/enemy-trophy-crane-canin-a-crete.webp` | `culture-yautja/PROVENANCE_DES_TROPHEES.md#Le manteau osseux de Killer of Killers`<br>`BIBLE_DE_CAMPAGNE.md#Honneur, Bad Blood et Enforcer` | gpt-image-2.6-flare | Gardé |
| TRO-03 | Trophées | Crâne écholocateur | `public/game/assets/v17/enemy-trophies/enemy-trophy-crane-echolocateur.webp` | `culture-yautja/PROVENANCE_DES_TROPHEES.md#Le manteau osseux de Killer of Killers`<br>`BIBLE_DE_CAMPAGNE.md#Honneur, Bad Blood et Enforcer` | gpt-image-2.6-flare | Gardé |
| TRO-04 | Trophées | Mâchoire en scie | `public/game/assets/v17/enemy-trophies/enemy-trophy-machoire-en-scie.webp` | `culture-yautja/PROVENANCE_DES_TROPHEES.md#Le manteau osseux de Killer of Killers`<br>`BIBLE_DE_CAMPAGNE.md#Honneur, Bad Blood et Enforcer` | gpt-image-2.6-flare | Gardé |
| TRO-05 | Trophées | Crâne du Quatza-Rij | `public/game/assets/v17/enemy-trophies/enemy-trophy-double-machoire-fossilisee.webp` | `BIBLE_DE_CAMPAGNE.md#L-02 — Le Quatza-Rij à trois`<br>`BIBLE_DE_CAMPAGNE.md#L-05 — Le Quatza-Rij seul` | gpt-image-2.6-flare | Gardé |
| TRO-06 | Trophées | Crâne d'un guerrier armé | `public/game/assets/v14/hunter-kit/trophies/trophy-human-skull-spine-badlands.webp` | `culture-yautja/PROVENANCE_DES_TROPHEES.md#Le manteau osseux de Killer of Killers`<br>`BIBLE_DE_CAMPAGNE.md#Honneur, Bad Blood et Enforcer`<br>`culture-yautja/RELECTURE_DES_CREATIONS.md#Décision de relecture` | gpt-image-2.6-flare | Gardé — guerrier armé, arme et casque présents, sans chair : conforme au code |
| TRO-07 | Trophées | Plaques d'unité | `public/game/assets/v17/enemy-trophies/enemy-trophy-plaque-d-unite.webp` | `culture-yautja/PROVENANCE_DES_TROPHEES.md#Le manteau osseux de Killer of Killers`<br>`BIBLE_DE_CAMPAGNE.md#Honneur, Bad Blood et Enforcer` | gpt-image-2.6-flare | Gardé — plaques illisibles, pas de texte |
| TRO-08 | Trophées | Crâne de bête de ruche | `public/game/assets/v16/franchise-trophies/franchise-comic-big-mama-xeno-warrior-skull-pair.webp` | `BIBLE_DE_CAMPAGNE.md#L-04 — La pyramide des Kainde Amedha`<br>`BIBLE_DE_CAMPAGNE.md#L-07 — La reine` | gpt-image-2.6-flare | Gardé, à surveiller — carapace côtelée originale mais d'esprit proche des créatures de ruche filmiques |
| TRO-09 | Trophées | Crête de reine de ruche | — | `BIBLE_DE_CAMPAGNE.md#L-07 — La reine` | gpt-image-2.6-flare | Gardé |
| TRO-10 | Trophées | Masque brisé d'un Bad Blood | `public/game/assets/v16/franchise-trophies/franchise-kok-warlord-yautja-skull-mask.webp` | `BIBLE_DE_CAMPAGNE.md#La voie Bad Blood`<br>`BIBLE_DE_CAMPAGNE.md#La voie Enforcer` | gpt-image-2.6-flare | Gardé, à surveiller — masque anguleux original, lecture générale proche d'un biomasque classique |
| ILL-01 | Illustrations | Le camp du pack | `public/game/cinematics/batch-01-20261105/arrival-ship-ground-wash-ruins.webp` | `BIBLE_DE_CAMPAGNE.md#L-01 — Le pack` | gpt-image-2 | Refait une fois (v1 trop proche du masque et des tresses filmiques). v2 gardée |
| ILL-02 | Illustrations | Le trio sur la piste du Quatza-Rij | — | `BIBLE_DE_CAMPAGNE.md#L-02 — Le Quatza-Rij à trois` | gpt-image-2 | Refait une fois (v1 trop proche du masque et des tresses filmiques). v2 gardée — carcasse ensanglantée discrète |
| ILL-03 | Illustrations | La cérémonie du masque | — | `BIBLE_DE_CAMPAGNE.md#L-03 — La cérémonie du masque` | gpt-image-2 | Refait une fois (v1 trop proche du masque et des tresses filmiques). v2 gardée |
| ILL-04 | Illustrations | La pyramide sous la glace | — | `BIBLE_DE_CAMPAGNE.md#L-04 — La pyramide des Kainde Amedha`<br>`culture-yautja/EPREUVE_DE_BOUVETOYA.md` | gpt-image-2 | Refait une fois (v1 trop proche du masque et des tresses filmiques). v2 gardée |
| ILL-05 | Illustrations | Le Quatza-Rij seul | — | `BIBLE_DE_CAMPAGNE.md#L-05 — Le Quatza-Rij seul` | gpt-image-2 | Refait une fois : la v2 a été refusée par le filtre de sécurité (violence), v2b à la formulation adoucie gardée |
| ILL-06 | Illustrations | Un Ancien reçoit le vainqueur du duel | — | `culture-yautja/RELECTURE_DES_CREATIONS.md#Un Ancien reçoit le vainqueur du duel` | gpt-image-2 | Refait une fois (v1 trop proche du masque et des tresses filmiques). v2 gardée |
| ILL-07 | Illustrations | La piste s'interrompt au bord de l'eau | — | `culture-yautja/RELECTURE_DES_CREATIONS.md#Une piste s’interrompt au bord d’eau` | gpt-image-2 | Refait une fois (v1 trop proche du masque et des tresses filmiques). v2 gardée |
| ILL-08 | Illustrations | La chasseuse à la forge | — | `culture-yautja/RELECTURE_DES_CREATIONS.md#Une chasseuse entre à la forge avec une prothèse` | gpt-image-2 | Refait une fois (v1 : visages humains, masque filmique). v2 gardée — visages non humains à mandibules |
| ILL-09 | Illustrations | Le navire de clan | `public/game/ships/v12/bullet-ship.webp` | `BIBLE_DE_CAMPAGNE.md#L-09 — Navire de clan et guerre` | gpt-image-2 | Refait une fois (v1 trop proche du masque et des tresses filmiques). v2 gardée |
| ILL-10 | Illustrations | Le rite du Puits de Résine | — | `culture-yautja/RELECTURE_DES_CREATIONS.md#Visuels en jeu` | gpt-image-2 | Refait une fois (v1 trop proche du masque et des tresses filmiques). v2 gardée |

## Ce qui n'est pas fait

- Aucune intégration dans `public/` ni dans le code : rien n'est branché en jeu,
  aucun manifeste runtime n'est modifié et rien n'est redimensionné aux formats runtime.
- Aucune capture en jeu ni mesure de performance. La relecture artistique s'est
  limitée aux planches contact.
- La validation de la direction artistique n'est pas faite, notamment sur l'écart
  entre le design de chasseur v2 et les repères filmiques de la Bible.
- Les vagues suivantes (sprites, reste des familles) n'ont pas été lancées.
