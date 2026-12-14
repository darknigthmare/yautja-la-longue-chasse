/**
 * The Isles V1 · the gamepad of the archipelago with the Bible suite (phase 2b, 13 December 2026).
 *
 * Two paths, like the keyboard:
 * - while the player has not edited the pad bindings of the suite, the mode's own pad path stays in charge
 *   (islesGamepadCodesV268 with the player's hunt-accessibility button assignment), and the suite only adds its LB layer
 *   (chords) and its radial menu for the actions that path has no button for (run, parry, dodge, trophy, technique,
 *   rotate, zoom; map, field, squad, ship). While a layer modifier is held, that button and the chord buttons pressed with
 *   it are hidden from the old path; a short tap of the modifier with no chord fires the old path's action of that button
 *   (Scan on LB by default) for one frame;
 * - once edited, the suite's bindings drive the pad (stepIslesGamepadV1).
 * In both paths the codes are logical keyboard codes, so the hold/toggle preferences (grip, aim) of hunt accessibility,
 * applied downstream by the mode, still hold; dead zone and stick look are the same in both.
 */
import {islesGamepadCodesV268, type IslesGamepadV268} from "./islesInputV268";
import type {HuntAccessibilityV112} from "../systems/huntAccessibilityV112";
import {
  ISLES_ACTIONS_V1, ISLES_PAD_TAP_SECONDS_V1, createIslesPadLayerStateV1, defaultIslesBindingsV1, isIslesPadChordV1, stepIslesGamepadV1,
  type IslesBindingsV1, type IslesPadLayerStateV1,
} from "./islesBibleSuiteSettingsV1";

/** What the pad remembers between frames. */
export interface IslesSuitePadStateV1 {
  layer: IslesPadLayerStateV1;
  /** Old path: seconds each layer modifier has been held, and whether a chord or the radial used it during this press. */
  held: Record<string, {seconds: number; used: boolean}>;
}

export function createIslesSuitePadV1(): IslesSuitePadStateV1 {
  return {layer: createIslesPadLayerStateV1(), held: {}};
}

/** Whether the player edited the pad part of the suite's bindings (buttons, chords or radial). */
export function islesSuitePadCustomV1(bindings: IslesBindingsV1): boolean {
  const base = defaultIslesBindingsV1();
  return JSON.stringify(bindings.gamepad) !== JSON.stringify(base.gamepad) || JSON.stringify(bindings.gamepadChords ?? base.gamepadChords) !== JSON.stringify(base.gamepadChords)
    || JSON.stringify(bindings.radial ?? base.radial) !== JSON.stringify(base.radial);
}

const down = (pad: IslesGamepadV268, button: number) => { const b = pad.buttons[button]; return !!b && (b.pressed || b.value > 0.5); };
const STICK = new Set(["KeyW", "KeyA", "KeyS", "KeyD"]);

/** One frame of the pad. `access` is the player's hunt accessibility (its button assignment is the old path's). */
export function stepIslesSuitePadV1(state: IslesSuitePadStateV1, pad: IslesGamepadV268 | null, bindings: IslesBindingsV1, access: HuntAccessibilityV112 | undefined, dt: number):
  {state: IslesSuitePadStateV1; codes: Set<string>; radial: ReturnType<typeof stepIslesGamepadV1>["radial"]} {
  if (islesSuitePadCustomV1(bindings)) {
    const stepped = stepIslesGamepadV1(state.layer, pad, bindings, dt, "libre");
    return {state: {layer: stepped.state, held: {}}, codes: new Set(stepped.codes), radial: stepped.radial};
  }
  // The layer alone: no single buttons, only the chords and the radial of the suite.
  const layerOnly: IslesBindingsV1 = {...bindings, gamepad: Object.fromEntries(ISLES_ACTIONS_V1.map(action => [action.id, null]))};
  const stepped = stepIslesGamepadV1(state.layer, pad, layerOnly, dt, "libre");
  if (!pad) return {state: {layer: stepped.state, held: {}}, codes: new Set(stepped.codes), radial: stepped.radial};
  // Buttons hidden from the old path: a held modifier, and the chord buttons (and the radial opener) pressed with it.
  const hidden = new Set<number>(), held: IslesSuitePadStateV1["held"] = {}, taps: number[] = [];
  const chords = Object.values(bindings.gamepadChords ?? {}).filter(isIslesPadChordV1);
  const open = bindings.radial?.open, openChord = open !== undefined && typeof open !== "number" && isIslesPadChordV1(open) ? open : null;
  const modifiers = new Set<number>([...chords.map(chord => chord.modifier), ...(openChord ? [openChord.modifier] : [])]);
  for (const modifier of modifiers) {
    const key = String(modifier), before = state.held[key];
    if (down(pad, modifier)) {
      hidden.add(modifier);
      let used = false;
      for (const chord of chords) if (chord.modifier === modifier && down(pad, chord.button)) { hidden.add(chord.button); used = true; }
      if (openChord && openChord.modifier === modifier && down(pad, openChord.button)) { hidden.add(openChord.button); used = true; }
      held[key] = {seconds: (before?.seconds ?? 0) + dt, used: (before?.used ?? false) || used};
    } else if (before && !before.used && before.seconds <= ISLES_PAD_TAP_SECONDS_V1) taps.push(modifier);
  }
  const masked: IslesGamepadV268 = hidden.size ? {axes: pad.axes, buttons: pad.buttons.map((b, i) => hidden.has(i) ? {pressed: false, value: 0} : b)} : pad;
  const codes = islesGamepadCodesV268(masked, access);
  for (const code of stepped.codes) codes.add(code);
  // A tap of a modifier: the old path's action of that button alone, for one frame.
  for (const button of taps) {
    const only: IslesGamepadV268 = {axes: [], buttons: pad.buttons.map((_, i) => i === button ? {pressed: true, value: 1} : {pressed: false, value: 0})};
    for (const code of islesGamepadCodesV268(only, access)) if (!STICK.has(code)) codes.add(code);
  }
  return {state: {layer: stepped.state, held}, codes, radial: stepped.radial};
}
