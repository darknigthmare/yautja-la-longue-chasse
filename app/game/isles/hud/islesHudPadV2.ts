/**
 * Drawers of the Bio-mask HUD on the gamepad (ISLES-FINITIONS-IA-HUD).
 *
 * The pad already keeps a layer behind LB for the actions without a button of
 * their own (islesBibleSuiteSettingsV1: LB + ↑ zoom, LB + → rotate the view,
 * LB + Select the radial menu). The drawers take the two free directions of
 * that layer: LB + ↓ opens the next drawer, LB + ← closes it. This module reads
 * the Gamepad API snapshot only; it never writes game state. It also returns the
 * snapshot the game should read, with the drawer buttons hidden while LB is held
 * and LB kept held a little after a drawer chord, so the pad of the game neither
 * toggles the vision or the mask nor reads the release of LB as a tap (Scan).
 * Pure: same state and snapshot, same result.
 */
import {ISLES_HUD_DRAWERS_V2, type IslesHudDrawerV2} from "./islesHudLayoutV2";
import {ISLES_HUD_PAD_V2} from "./islesHudTokensV1";

/** The part of a Gamepad snapshot read here (the standard mapping). */
export interface IslesHudPadSnapshotV2 { axes: readonly number[]; buttons: readonly {pressed: boolean; value: number}[] }

/** What the drawer layer remembers between two polls. */
export interface IslesHudPadStateV2 {
  /** Buttons of the layer down at the last poll (rising edges fire once). */
  next: boolean; close: boolean;
  /** Seconds LB has been held (or kept held), and whether a drawer chord was used during this hold. */
  held: number; used: boolean;
}

/** What one poll asks of the HUD. */
export type IslesHudPadCommandV2 = "next" | "close" | null;

/** Tuning of the layer (ISLES_HUD_PAD_V2 of islesHudTokensV1). */
export interface IslesHudPadTuningV2 { modifier: number; next: number; close: number; guardSeconds: number }

/** A layer with nothing held. */
export const createIslesHudPadV2 = (): IslesHudPadStateV2 => ({next: false, close: false, held: 0, used: false});

const down = (pad: IslesHudPadSnapshotV2, index: number) => !!pad.buttons[index] && (pad.buttons[index].pressed || pad.buttons[index].value > 0.5);

/**
 * One poll of the pad. `dt`: seconds since the last poll. Returns the command of a fresh chord (LB held, then ↓ or ← pressed),
 * the new state, and the snapshot the game reads instead of `pad` (null stays null).
 */
export function stepIslesHudPadV2(state: IslesHudPadStateV2, pad: IslesHudPadSnapshotV2 | null, dt: number,
  tuning: IslesHudPadTuningV2 = ISLES_HUD_PAD_V2): {state: IslesHudPadStateV2; command: IslesHudPadCommandV2; pad: IslesHudPadSnapshotV2 | null} {
  if (!pad) return {state: createIslesHudPadV2(), command: null, pad};
  const step = Math.max(0, Number.isFinite(dt) ? dt : 0), modifier = down(pad, tuning.modifier);
  const next = modifier && down(pad, tuning.next), close = modifier && down(pad, tuning.close);
  const command: IslesHudPadCommandV2 = next && !state.next ? "next" : close && !state.close ? "close" : null;
  // LB released right after a drawer chord: kept held until `guardSeconds`, so the release is no tap of its own action.
  const guarding = !modifier && state.used && state.held < tuning.guardSeconds;
  const held = modifier || guarding ? state.held + step : 0;
  const used = (modifier || guarding) && (state.used || next || close);
  const hide = new Set<number>(modifier ? [tuning.next, tuning.close] : []);
  const masked = hide.size || guarding
    ? {axes: pad.axes, buttons: pad.buttons.map((button, index) => guarding && index === tuning.modifier ? {pressed: true, value: 1} : hide.has(index) ? {pressed: false, value: 0} : button)}
    : pad;
  return {state: {next, close, held, used}, command, pad: masked};
}

/** The drawer after `current` in rail order (État, Contrats, Saison et clan, Fil de chasse, Aide), then none. */
export function islesHudNextDrawerV2(current: IslesHudDrawerV2 | null): IslesHudDrawerV2 | null {
  const at = current === null ? -1 : ISLES_HUD_DRAWERS_V2.findIndex(item => item.id === current);
  return ISLES_HUD_DRAWERS_V2[at + 1]?.id ?? null;
}

/** The drawer open after a command of the pad. */
export function islesHudPadDrawerV2(current: IslesHudDrawerV2 | null, command: IslesHudPadCommandV2): IslesHudDrawerV2 | null {
  return command === "next" ? islesHudNextDrawerV2(current) : command === "close" ? null : current;
}
