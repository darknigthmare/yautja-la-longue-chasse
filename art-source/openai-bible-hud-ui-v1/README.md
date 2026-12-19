# Vague HUD et UI — art fidèle à la Bible (OpenAI, v1)

## Objet

60 images neuves pour la famille HUD/UI, à la suite du pilote approuvé (PR #394,
`art-source/openai-bible-pilote-v1/`, dont les 20 images HUD/UI ne sont pas refaites).
Chaque image nomme son équivalent en jeu (`counterpartOf`) sur `origin/main`, ou `null`
quand le besoin vient de la Bible sans fichier existant (chevron de bord du Lot U,
surimpression thermique, fond d'options, fond du codex).

- `hud/` : 39 éléments du biomasque (HUD-11 à HUD-49), fond transparent, 1024x1024
  (cadres et surimpressions en 1536x1024, tiroir en 1024x1536).
- `ui/` : 21 éléments de menu (UI-11 à UI-31) : 5 fonds d'écran opaques 1536x1024,
  15 icônes transparentes 1024x1024, 1 cadre de dialogue transparent 1536x1024.
- `prompts.jsonl`, `ledger.jsonl`, `provenance.json`, `planches/planche-*.webp` (12 images
  au plus par planche, damier derrière l'alpha).
- Script : `scripts/generate-openai-bible-hud-ui-v1.mjs` (copie adaptée du pilote :
  2 requêtes en parallèle, arrêt sous 500 Mo libres, PNG brut supprimé après WebP,
  sha256 PNG + WebP, mesure d'alpha au bord, `--sheets`, `--provenance`).

## Choix

- **Deux identités conservées.** HUD : traits néon rouge-orangé #ff4a1c et ambre #ffb347,
  cyan #4fd6e0 seulement pour le scanner (HUD-35). UI : bronze noirci, os, cuir sombre,
  filets ambre.
- **Retours du pilote appliqués.**
  - Fonds de menu en plein écran 1536x1024 opaques (gpt-image-2), sujets dans la bande
    centrale pour un recadrage 16:9, tiers gauche plus calme pour le texte.
  - Icônes : consigne de transparence renforcée (ni tuile, ni disque, ni halo).
    Mesure dans le ledger (`alpha.border`) : 0 sur toutes les icônes.
  - Jauge d'énergie refaite sans cyan (HUD-12, ambre vers rouge-orangé).
  - Surimpression thermique refaite en voile semi-transparent couvrant tout l'écran
    (HUD-15, alpha réparti entre 25 % et 100 %).
- **Apparence des chasseurs.** Les chasseurs suivent les films (biomasque en dôme,
  appendices en tresses, quatre mandibules, filet, gantelet, canon d'épaule), décrits en
  mots, sans nom de film ni d'acteur. Les compositions sont neuves.
- **Armes du HUD.** Elles reprennent les armes de la Bible : canon à plasma, disque,
  combistick, lames de poignet, arc.
- **Règles respectées.**
  - Aucun texte réel.
  - Aucun humain sur les marques de cible (glyphes abstraits).
  - Aucun sang.
  - Aucun symbole médical réel : UI-18 a été refaite parce qu'elle portait une croix rouge.
- La flèche rituelle droite (`rite-right.webp`) s'obtient en retournant HUD-23
  horizontalement.

## Relecture par image

| Id | Titre | Équivalent en jeu | Verdict |
| --- | --- | --- | --- |
| HUD-11 | Cadre de lentille éteint | `public/game/hud/field/mask-off.webp` | Gardé |
| HUD-12 | Jauge d'énergie (sans cyan) | `public/game/hud/field/energy.webp` | Gardé, remplace HUD-06 du pilote |
| HUD-13 | Jauge d'endurance | `public/game/hud/field/endurance.webp` | Gardé |
| HUD-14 | Chronomètre | `public/game/hud/field/chronometer.webp` | Gardé |
| HUD-15 | Surimpression thermique riche | — | Refait une fois (v1 opaque). v2 semi-transparente gardée ; palette surtout orange, peu de violet ou de bleu froid |
| HUD-16 | Réticule en acquisition | `public/game/hud/field/target-acquiring.webp` | Gardé |
| HUD-17 | Réticule brouillé | `public/game/hud/field/target-jammed.webp` | Gardé |
| HUD-18 | Réticule manuel | `public/game/hud/field/target-manual.webp` | Gardé, très fin à petite taille |
| HUD-19 | Marqueur du chasseur (carte) | `public/game/hud/field/map-hunter.webp` | Gardé |
| HUD-20 | Épingle de carte | `public/game/hud/field/map-pin.webp` | Gardé |
| HUD-21 | Invite d'interaction rituelle | `public/game/hud/field/rite-interact.webp` | Gardé |
| HUD-22 | Invite de frappe rituelle | `public/game/hud/field/rite-melee.webp` | Gardé |
| HUD-23 | Flèche rituelle gauche | `public/game/hud/field/rite-left.webp` | Gardé (miroir pour la droite) |
| HUD-24 | Sentinelle : contact | `public/game/hud/field/sentinel-contact.webp` | Gardé |
| HUD-25 | Sentinelle : vibration | `public/game/hud/field/sentinel-vibration.webp` | Gardé |
| HUD-26 | Sentinelle : énergie | `public/game/hud/field/sentinel-energy.webp` | Gardé |
| HUD-27 | Sentinelle : rien à signaler | `public/game/hud/field/sentinel-clear.webp` | Gardé |
| HUD-28 | Chevron de bord d'écran | — (Lot U) | Gardé |
| HUD-29 | Roue des capacités | `public/game/interface/v200/wheel.webp` | Gardé, six segments au lieu de huit |
| HUD-30 | Tiroir latéral | `public/game/interface/v200/drawer.webp` | Gardé |
| HUD-31 | Objectif : éliminer | `public/game/hud/v202/objective-eliminer.webp` | Gardé |
| HUD-32 | Objectif : extraire | `public/game/hud/v202/objective-extraire.webp` | Gardé |
| HUD-33 | Objectif : récupérer | `public/game/hud/v202/objective-recuperer.webp` | Gardé |
| HUD-34 | Objectif : rite | `public/game/hud/v202/objective-rite.webp` | Gardé (trois cercles reliés) |
| HUD-35 | Objectif : scanner | `public/game/hud/v202/objective-scanner.webp` | Gardé, seul usage du cyan |
| HUD-36 | Objectif : duel | `public/game/hud/v202/objective-duel.webp` | Gardé |
| HUD-37 | Assaut : repéré | `public/game/interface/v208/assault/visible.webp` | Gardé |
| HUD-38 | Assaut : non repéré | `public/game/interface/v208/assault/undetected.webp` | Gardé |
| HUD-39 | Marque de cible principale | `public/game/interface/v212/earth-target-marks/principal.webp` | Gardé |
| HUD-40 | Marque de cible armée | `public/game/interface/v212/earth-target-marks/armed.webp` | Gardé |
| HUD-41 | Marque de cible incertaine | `public/game/interface/v212/earth-target-marks/uncertain.webp` | Gardé, peu « atténué » |
| HUD-42 | Givre en périphérie | `public/game/interface/v209/climat/givre-peripherique.webp` | Refait une fois (v1 : cadre brun opaque). v2 gardée ; un petit réticule central non demandé, frange blanche au bord |
| HUD-43 | Point d'extraction ouvert | `public/game/interface/v212/earth-extraction/ouverte.webp` | Gardé |
| HUD-44 | Dernier signe de la piste | `public/game/hud/v208/field-signs/trail-last-sign.webp` | Gardé |
| HUD-45 | Arme : canon à plasma | `public/game/interface/v209/climat/arme-plasma-caster.webp` | Gardé |
| HUD-46 | Arme : disque tranchant | `public/game/interface/v209/climat/arme-smart-disc.webp` | 1er envoi refusé (sécurité), prompt adouci une fois ; gardé, se lit comme un engrenage |
| HUD-47 | Arme : combistick | `public/game/interface/v209/climat/arme-combistick.webp` | Gardé |
| HUD-48 | Arme : lames de poignet | `public/game/interface/v209/climat/arme-wristblades.webp` | Gardé |
| HUD-49 | Arme : arc du clan | `public/game/interface/v209/climat/arme-yautja-bow.webp` | Gardé |
| UI-11 | Fond du menu principal | `public/game/main-menu/v1/mmb-001/l0-sky.webp` | Gardé, chasseur fidèle aux films vu de dos, navire de clan |
| UI-12 | Fond de l'écran d'options | — | Gardé |
| UI-13 | Fond de chargement : coursive | `public/game/backgrounds/ship-hub-v4.webp` | Gardé, trophées de bêtes seulement |
| UI-14 | Fond de l'armurerie | `public/game/backgrounds/armory-war-room-v6.png` | Gardé |
| UI-15 | Fond du codex du clan | — | Gardé |
| UI-16 | Station : armurerie | `public/game/interface/stations/armory.png` | Gardé |
| UI-17 | Station : salle des trophées | `public/game/interface/stations/trophy-hall.png` | Gardé |
| UI-18 | Station : infirmerie | `public/game/interface/stations/medbay.png` | Refait une fois (v1 : croix rouge). v2 gardée ; le glyphe latéral ressemble un peu à un « 8 » |
| UI-19 | Station : entraînement | `public/game/interface/stations/training.png` | Gardé, silhouette fine |
| UI-20 | Station : carte de la passerelle | `public/game/interface/stations/bridge-map.png` | Gardé |
| UI-21 | Station : archives | `public/game/interface/stations/archives.png` | Gardé |
| UI-22 | Station : hangar | `public/game/interface/stations/hangar.png` | Gardé |
| UI-23 | Action : parler | `public/game/interface/v200/actions/parler.webp` | Refait une fois (v1 : mâchoire animale à crocs). v2 gardée : quatre mandibules |
| UI-24 | Action : saluer | `public/game/interface/v200/actions/saluer.webp` | Gardé (poing au plastron) |
| UI-25 | Action : offrir | `public/game/interface/v200/actions/offrir.webp` | Gardé |
| UI-26 | Action : échanger | `public/game/interface/v200/actions/echanger.webp` | Gardé |
| UI-27 | Action : examiner | `public/game/interface/v200/actions/examiner.webp` | Gardé |
| UI-28 | Action : menacer | `public/game/interface/v200/actions/menacer.webp` | Refait une fois (v1 : poing levé entre deux lames, lecture ambiguë). v2 gardée |
| UI-29 | Action : suivre | `public/game/interface/v200/actions/suivre.webp` | Gardé |
| UI-30 | Action : partir | `public/game/interface/v200/actions/partir.webp` | Gardé |
| UI-31 | Cadre de dialogue | `public/game/interface/v200/frame.webp` | Gardé |

## Reste à produire

Inventaire HUD/UI de `origin/main` non couvert par cette vague (cap de 60) :

- `public/game/hud/field/rite-right.webp` : miroir de HUD-23.
- `public/game/hud/isles/*` : 52 icônes de l'île, sauf den-save, den-travel et
  den-trophies, faites dans le pilote. Familles : alertes, autel, tanière, sortie,
  chasse, carte, photo, pièces, progression, rôles, salons, saisons.
- `public/game/hud/v208/field-signs/*` : 9 icônes (hors trail-last-sign).
- `public/game/interface/` :
  - `companions/*` (6), `postes/*` (3), `triade/*` (3), `gestes/*` (6), `patient-argos/*` (7) ;
  - `v208` : assault (3 restantes), campaign-signals, clan-charter, pit-team, rts-pad ;
  - `v209/hydre`, `v210`, `v211`, `v212` (reste), `v213`, `v214` ;
  - `distinctions/*` : 18 bannières et palettes du Pit.
- `public/game/assets/v2/ui/customization/armor-scout.webp` et `armor-berserker.webp`.
- `public/game/ui/v112/field-harvest-symbols.svg`.
- Les 177 `roster-icons` du Pit, qui relèvent plutôt d'une famille portraits.
