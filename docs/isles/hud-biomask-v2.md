# HUD Bio-mask v2 de The Isles (ISLES-HUD-BIOMASK-V2)

Story : `ISLES-HUD-BIOMASK-V2` · suite du HUD biomasque contextuel (commit d166a096, `ISLES-HUD-AAA`).

## Intention

L’écran de jeu par défaut se lit comme la vue à travers un biomask : quelques
relevés toujours présents, des cartes qui n’apparaissent que lorsqu’elles
servent, et des tiroirs ouverts sur demande. **Rien n’est retiré du jeu** :
chaque élément garde sa place dans le DOM (mêmes `data-*`, mêmes textes) et
reste accessible par un tiroir, par une carte contextuelle ou par la
préférence « HUD complet ».

Le classement exécutable vit dans `app/game/isles/hud/islesHudLayoutV2.ts`
(`ISLES_HUD_ELEMENTS_V2`) ; les réglages (distances, nombre de cartes, durée
des notifications, touches) dans `islesHudTokensV1.ts`
(`ISLES_HUD_BIOMASK_V2`, `ISLES_HUD_KEYS_V2`). Tests :
`tests/isles-hud-biomask-v2.test.mjs`.

## Inventaire et classement

Relevé sur la capture Frost Isle 1280×720 (`isles-ia3-20261215/02-au-vent-arret.png`)
et dans `IslesModeV1.tsx`.

### Toujours visible (minimal)

| Élément | Source | Donnée | Pourquoi |
|---|---|---|---|
| Santé, énergie (camouflage), endurance, médicomps | `IslesBiomaskHudV1` `.vitals` (vue isométrique ; la vue subjective dessine ses jauges sur le canvas) | `health`, `actor.cloakEnergy`, `stamina`, `medicomps` | Survie ; atténué au calme (règle `islesHudContextV1` inchangée). |
| Arme active, chargeur, réserve, chaleur, réarmement | `.weapon` | `weapon`, `magazine`, `ammo`, `heat`, `reloading` | Décision de tir immédiate. |
| Boussole, cap, repère d’objectif, objectif | `.nav` | `feedV1.heading`, `wristcomp.pin`, mission | Orientation. |
| Situation (Calme, Alerte, Fouille, Engagé) | `.situation` | contexte HUD | La menace en un mot. |
| Alerte de l’île | barre du haut, `IslesAlertMarks` | `alert` | Pression humaine permanente. |
| Île · biome · zone | barre du haut `[data-isles-place]` | `world.island/biome/zone` | Repère court. |
| Heure (chasse libre), chrono et honneur (chasse inversée) | `[data-isles-clock]`, `[data-isles-timer]` | | Contrainte de temps. |
| Quitter, Pause, mode photo | barre du haut | | Indispensables au tactile. |
| Rail des tiroirs (État, Contrats, Saison et clan, Aide) | nouveau `[data-isles-hud-rail]` | | Accès souris/tactile aux tiroirs ; compact, bord droit. |

### Contextuel (apparaît quand il sert)

| Élément | Source | Règle d’apparition |
|---|---|---|
| Invites d’interaction : monter, descendre, entrer, fragment, lire les contrats, prendre le trophée | `[data-isles-riding]`, `[data-isles-doorway]`, `[data-isles-boardable]`, `[data-isles-altar-pickup]`, `[data-isles-hunt-read]`, footer `.prompts` | Quand l’action est possible ; jamais écartées par le plafond de cartes. |
| Cible : acquisition plasma, bond, garde frontale, visée stabilisée | `[data-isles-plasma-lock]`, `[data-isles-leap]`, `[data-isles-shield]`, `[data-isles-stabilizer]` | Pendant le geste. |
| Menace : boss, sabotage, Cordon fermé, chaleur de traque | `[data-isles-boss]`, `[data-isles-sabotage]`, cartes `cordon` et `heat` | Boss/sabotage présents ; île fermée ; chaleur ≥ `heatRatio` (50 %). |
| Mission, événements de l’archipel | `[data-isles-mission]`, `[data-isles-events]` | Tant qu’ils sont actifs. |
| Arrêt de transport proche | carte `stop` (le détail `[data-isles-stop]` reste dans État) | Distance ≤ `stopMeters` (150 m). |
| Prime à portée | carte `bounty` (le détail `[data-isles-bounty]` reste dans Contrats) | Distance ≤ `bountyMeters` (300 m). |
| Plongée | `[data-isles-dive]` | Sous l’eau. |
| Notifications (journal, avis du masque) | fil du HUD : `stepIslesHudNoticesV2` (`islesHudFeedV1`) appelé par `islesHudStateV1` | Nouvelle ligne de journal qui n’est pas une bannière, ou avis qui change ; fondu après `toastSeconds` (5 s), au plus `toastMax` (3). |
| Sous-titres, bannières, arcs de dégâts, marqueur d’impact | `IslesBiomaskHudV1` | Inchangés. |
| Scènes, choix de Grayhaven, bandeau de la suite (radio, objectif, chrono, boss) | `IslesBiblePanel` `.caption`/`.grayChoice`, `IslesBibleSuiteStrip` | Pilotés par le récit ; inchangés. |
| Barre d’aptitudes (Saut … Escouade, équipements, Voix et optiques) | `.fieldControls` `[data-isles-action]` | Tactile et manette : visible. Clavier : masquée, visible en **maintenant ²** (`Backquote`, `` ` `` en QWERTY). |
| Commandes tactiles de déplacement | `.touchMove` | Inchangées (écran tactile ou étroit). |

Les cartes sont triées par priorité (invite, cible, boss, sabotage, cordon,
chaleur, plongée, mission, événements, prime, arrêt) et plafonnées à
`maxCards` (4) ; l’invite d’interaction n’est jamais écartée.

### À la demande (tiroirs)

| Tiroir | Touche | Contenu (éléments inchangés, `data-*` conservés) |
|---|---|---|
| **État** | F2 | Panneau `aside[aria-label="État du chasseur"]` entier : minicarte, jauges, arme et chargeur, déplacement et hauteur, heure/météo/marée, Cordon d’ARGOS, chaleur, vie/honneur/réputation, citation de l’île (`data-isles-vie`), arrêt, trophées, salle et chat, zones en mémoire ; panneau du biomask ; coordonnées, vue et vision, réputation (puces de la barre du haut) ; journal complet. |
| **Contrats** | F3 | `aside` des objectifs : Contrats du jour, Prime, primes prises ; contrats de l’autel et épreuves (chasse libre) ; équipe et sortie (chasse inversée). |
| **Saison et clan** | F4 | `aside[data-isles-bible]` : saison, clan et fautes, missions annexes, choix, grappin, nage, vaisseau. |
| **Aide** | F1 | Ligne des raccourcis clavier + touches du HUD. |

Un seul tiroir ouvert à la fois ; la même touche le referme ; Échap ferme le
tiroir ouvert avant d’ouvrir la pause. Les touches F1 à F4 et ² ne sont
liées par aucune action des Îles (vérifié par le test).

## Identité visuelle

- Cadre de visière : quatre coins fins, vignette légère et lignes de scan
  (lentille existante), deux frises de glyphes **décoratifs** (formes
  géométriques originales, `aria-hidden`), réticule discret en anneau brisé au
  centre. Aucun design de la franchise n’est copié.
- Teinte : les tokens `--ih-*` existants ; la vision active (thermique, EM,
  UV) teinte la lentille et l’encre du HUD, cadres et tiroirs compris.
- Texte en français lisible ; chiffres en chiffres arabes.
- `prefers-reduced-motion` coupe le balayage et le fondu ; « Effets de
  lentille » désactive cadre et réticule ; style « classique » d’accessibilité
  inchangé.

## Préférence « HUD complet »

`IslesHudSettingsV1` (menu pause) propose « Bio-mask épuré » ou
« HUD complet ». Le choix est rangé dans le même objet de préférences locales
(`yautja.isles.hud.v1`, champ `layout`) ; aucun nouveau contrat de sauvegarde.
En HUD complet, l’écran revient à la disposition d’avant (panneaux ouverts,
boutons d’action, ligne de raccourcis, journal).

## Recette

`scripts/qa-isles-hud-biomask-v2.mjs` — captures dans
`production/qa/evidence/isles-hud-biomask-20261215/` à 1280×720, 1920×1080 et
844×390.

## Finitions IA et HUD (ISLES-FINITIONS-IA-HUD, 15 décembre 2026)

- **Manette** : les tiroirs prennent les deux directions libres de la couche
  LB de la manette (LB + ↑ zoom et LB + → rotation existaient déjà).
  **LB + ↓** ouvre le tiroir suivant (État, Contrats, Saison et clan, Aide,
  puis fermé), **LB + ←** le ferme, **Start** ferme un tiroir ouvert avant
  d'ouvrir la pause, comme Échap. Pendant que LB est tenu, ↓ et ← ne
  basculent ni la vision ni le masque ; après un accord, LB reste tenu
  `guardSeconds` pour que son relâchement ne déclenche pas le Scan. Règle
  pure : `app/game/isles/hud/islesHudPadV2.ts` ; réglages :
  `ISLES_HUD_PAD_V2` (`islesHudTokensV1.ts`). L'aide (F1) le rappelle.
- **Toast radio** : une ligne terminée reste `radioFadeSeconds` (0,9 s) et
  s'efface en fondu (`stepIslesHudRadioToastV2`) ; `prefers-reduced-motion`
  la retire sans animation.
- **844×390** : la ligne radio s'affiche en entier sur plusieurs lignes, le
  fil des notifications passe dessous, l'objectif se range à droite de la
  boussole et la boussole remonte : aucun élément ne traverse le centre
  (40 % × 40 %). La barre d'aptitudes ouverte devient une grille entre la
  colonne des invites et le rail : chaque bouton est visible, sans
  défilement ni libellé coupé. Elle couvre le centre tant qu'elle est
  ouverte (geste volontaire, refermée par son bouton).

Recette : `scripts/qa-isles-finitions-ia-hud.mjs`, captures dans
`production/qa/evidence/isles-finitions-ia-hud-20261215/`. Tests :
`tests/isles-hud-finitions-v1.test.mjs`.
