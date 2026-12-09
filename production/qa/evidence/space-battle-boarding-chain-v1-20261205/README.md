# Space battle → boarding chain, and one field mission — browser QA, 2026-12-05

Story type: Integration (multi-system) — evidence here, gate level BLOCKING.
Branch `claude/funny-ride-njwojd`, Chromium headless (Playwright), 1440×900, deviceScaleFactor 2.

Script: `scripts/qa-space-battle-boarding-chain-v1.mjs`
Fixture: `tests/browser/space-battle-boarding-chain-v1.fixture.tsx`
Raw results: `report-chain.json`, `report-field.json`, `report-gamepad.json` (checks, timelines, observed values).

## How it was played

- Every input is a real Playwright keyboard event or a click on a real button. `pilotAssist` is not used.
- The script reads (never writes) React state to know what is on screen: the battle simulation state and
  the hunt HUD snapshot (position, health, objective text, wristcomp contacts, rite glyph). Level layout
  comes from the game's own generators.
- Difficulty lowered through the player's own setting: `save.settings.difficultyId = "young-blood"`
  (the game default is `hunter`). No game logic was patched to win. `hunter` was not tried.
- Host: `ClanShipSpaceEncounter` mounted directly with the props `ClanShipOperationsPanel` passes
  (`pilot`, `boardingHunter`, no `onBoarding`). The real operations panel was not mounted.
- The three scenarios were run one per process (`QA_ONLY=…`), not in a single process.
- Headless software rendering runs the hunt in slow motion: the assault took about 13 min 40 s of wall
  clock for 1 min 16 s of game clock (debrief « Durée 1 min 16 s »). Timings below are wall clock.

## Checks

### Chain (seed 1, interception) — `report-chain.json`

| Check | Result | Observed |
|---|---|---|
| Table offers « Piloter soi-même » and « Commander » | passed | both enabled, order buttons present |
| « Piloter soi-même » opens the battle briefing, piloting flag raised | passed | failed before the fix in `ClanShipSpaceEncounter.tsx` (flag reported `false` mid-battle), passed after |
| Piloted battle with real keyboard ends in a boarding result | passed | `boarding-attack` on Frégate Braise, 12 s, hull 100 %, 0 dishonour; keys W A S F G R Space |
| Hand-off mounts the boarding briefing of that ship | passed | direction `attack`, level `ship-boarding-attack-fregate-braise-1` |
| On-foot boarding won with real keyboard | passed | debrief `captured`, 0 retries, 5 kills, 1 dishonour mark; keys Q D Space J K V E; about 10 min 30 s wall clock |
| Outcome returns to the encounter | passed | encounter status `victory`; orders recorded `scan>manoeuvre>recharge>fire>recharge>fire>fire`, all accepted; « Combat piloté remporté… » |
| Piloting flag released, battle unmounted | passed | `onPilotingChange` = `[true, false]` |
| Boarding-defence branch (being boarded) | not attempted | |
| Real operations panel as host | not attempted | |
| 390×844 viewport | not attempted | |

### Field mission (assault, seed 7, volcanic) — `report-field.json`

| Check | Result | Observed |
|---|---|---|
| Briefing shows the generated level | passed | `cwfa-assault-volcano-00000007` |
| Assault won with real keyboard | passed | debrief `victory`, 4/4 objectives, 12 kills, 0 retries; keys Q D Space J K V E H |
| `onComplete` fires once with a victory | passed | `[{"outcome":"victory","dishonour":0}]` |
| Payload carries a numeric `dishonour` | passed | `0` |
| Front and stealth kinds | not attempted | |

An earlier attempt of this scenario, run in parallel with the chain, hit the script's 15-minute budget in
the boss fight (boss 120/765); it was rerun alone and won.

### Gamepad — MOCKED pad, not a device — `report-gamepad.json`

`navigator.getGamepads` is replaced in the page by a scripted standard-mapping pad.

| Check | Result | Observed |
|---|---|---|
| RT thrusts | passed | 1077 u in 5 s |
| Y scans | passed | scan level 0 → 1 |
| Left stick turns | passed | heading 1.43 → 3.51 rad |
| LB engages the cloak | passed | `cloaked=true` |
| Start pauses | passed | failed before the fix in `ClanShipSpaceBattleV1.tsx` (`data-paused=false`, clock 5.90 → 6.42 s), passed after (clock 6.50 → 6.50 s) |
| Start resumes | passed | |
| Back held: retreat jump | passed | outcome `retreat` |
| Retreat recorded at the table | passed | encounter status `withdrawn` |
| Mocked pad in the on-foot level | not attempted | |
| Real gamepad device | not attempted | |

No page error and no 404 in the three final runs.

## Bugs fixed (within the allowed files)

1. `app/game/ClanShipSpaceBattleV1.tsx` — a gamepad Start press paused then un-paused on the next frame:
   freezing replaced the input store, forgetting that Start was still down. The freeze now keeps the
   pad's edge memory (`padPause`, `padCloak`).
2. `app/game/ClanShipSpaceEncounter.tsx` — the unmount cleanup calling `onPilotingChange(false)` was keyed
   on the callback's identity, so an owner passing an inline callback was told `false` while the battle
   was running. It now runs on unmount only. The real panel passes a stable setter and was not affected.

Both were seen failing in this script before the fix and passing after. No unit test was added.

## Bugs and defects reported, not fixed

- Boarding shows « La fusée de Vey révèle ta signature. » while fighting « Capitaine de la Braise »:
  `HuntCanvas.tsx:10695` falls back to a hard-coded name because `systems/shipBoardingV1.ts:410` drops the
  host mission's `presentation`. Seen in the run log of an exploratory play (seed 1), no retained screenshot.
- Assault mission inherits the host mission's purge: « Interrompre la purge du sanctuaire »,
  « AUTODESTRUCTION : neutralise les trois consoles » on a clan-war glacis (`HuntCanvas.tsx:3269`, `:10755`).
  See `field-04-assault-purge-consoles.png`; the first « [E] PURGE » label is hidden behind the boss.
- At 1440×900 the hunt playfield sits below the HUD stack and is cut by the viewport until scrolled
  (boarding and field mission). The script scrolls the canvas into view before each in-level capture.
- After a won boarding the table records no `board` order and shows Formation 24/100, although the battle
  ended at hull 100 % by grapple: `ClanShipSpaceEncounter.tsx` `concludeBoarding` reports `victory`, so the
  board-preferring path of `spaceBattleEncounterOrdersV1` is never taken. Design decision needed.
- Battle hint reads « Grappin : Grappin en prise : maintenez. » (`ClanShipSpaceBattleV1.tsx` hint +
  grapple message). See `chain-05-battle-grapple.png`.
- Boarding briefing drops articles: « la coque de Frégate Braise », « affronte Capitaine de la Braise ».
  See `chain-07-boarding-briefing.png`.
- Touch buttons (◀ ⇧ ▶, Lames, Plasma…) are shown on a desktop viewport, and prompts show pad labels
  (« [V / LB] », « [E / B] ») with no pad connected.

## What the screenshots show

Chain
- `chain-01-table-choice.png` — order table, « Commander » selected, tactical projection, gauges. Clean.
- `chain-02-battle-briefing.png` — battle briefing over the table.
- `chain-03-battle-scan.png`, `chain-04-battle-lances.png` — battle in progress, both HUD panels, debris.
- `chain-05-battle-grapple.png` — grapple line and arc on the frigate, « Grappin en prise » bar; doubled word in the hint line.
- `chain-06-battle-debrief.png` — « À l’abordage », button « Lancer l’abordage »; the two grapple bars stay visible, dimmed, behind the card.
- `chain-07-boarding-briefing.png` — deck plan (7 decks), objectives, code, key list; large empty band under the card.
- `chain-08-boarding-opening.png`, `chain-09-boarding-insertion.png` — ship interior: very dark, flat panels and pillars; grey smoke discs at the spawn; one rifleman by a ladder.
- `chain-10-boarding-phase-target.png` — after the three traces.
- `chain-10-boarding-trophy-rite.png` — a secondary rite (« Masque de raid », glyph LAMES 1/3), not the captain's; the timing bar under the buttons is empty.
- `chain-10-boarding-boss-fight.png` — the captain is a dim, half-transparent figure behind the hunter inside a pale frame; plant-like tufts line the deck.
- `chain-10-boarding-phase-trophy.png`, `chain-10-boarding-phase-extraction.png` — « TROPHÉE REVENDIQUÉ »; a soldier still stands beside the pose; the empty boss bar stays on screen.
- `chain-12-boarding-debrief.png` — « Navire capturé », dishonour 1; card occupies the top third, rest empty.
- `chain-13-table-resolved.png` — « Opération réussie », contact « NEUTRALISÉ », Formation 24/100, Analyse 1/2.

Field
- `field-01-briefing.png`, `field-02-opening.png`, `field-03-insertion.png` — slate, opening, volcanic level.
- `field-04-assault-phase-target.png` — three enemies in yellow frames with red bars; a « REPOS » label is partly hidden by the hunter sprite; an alien-type creature on the right.
- `field-04-assault-boss-fight.png`, `field-04-assault-purge-consoles.png` — captain fight; three « [E] PURGE » consoles, « CROCHET · 240 kg » and « PRISE DISTANTE » labels over the scene.
- `field-04-assault-trophy-rite.png`, `field-04-assault-phase-trophy.png`, `field-04-assault-phase-extraction.png` — rite and extraction.
- `field-06-debrief.png` — « Mandat accompli », 12 kills, 4/4 objectives, « Durée 1 min 16 s ».
- `field-07-recorded.png` — fixture line after `onComplete`.

Gamepad (mocked)
- `gamepad-01-thrust-scan.png` — ship under way, scan running.
- `gamepad-02-pause.png` — pause banner, « Camouflage actif », clock frozen at 4:54.
- `gamepad-03-retreat-debrief.png` — « Contact rompu ».

## Rerun

```
node scripts/qa-space-battle-boarding-chain-v1.mjs                # gamepad, chain, field in sequence (about 25 min here)
QA_ONLY=chain   node scripts/qa-space-battle-boarding-chain-v1.mjs
QA_ONLY=field   node scripts/qa-space-battle-boarding-chain-v1.mjs
QA_ONLY=gamepad node scripts/qa-space-battle-boarding-chain-v1.mjs
```

Options: `QA_SEED` (battle, default 1), `QA_FIELD_SEED` (default 7), `QA_DIFFICULTY` (default `young-blood`),
`QA_HUNT_MS` (per-level budget, default 900000). Run one hunt at a time: two in parallel on this machine
slowed the game enough to exhaust the budget. The scripted play is not deterministic (real-time input);
seed 5 (Rôdeur Épine) was lost by the scripted helm in an exploratory run and is not a supported seed.
