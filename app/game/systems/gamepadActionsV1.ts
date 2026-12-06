/**
 * Gamepad actions V1 — pure, data-driven mapping and polling helpers shared by
 * the action scenes (HuntCanvas hunts, space battle in pilot mode, ship boarding)
 * and their pause / briefing menus. Standard Gamepad API layout (Xbox naming).
 *
 * Design source: user decision 2026-12-06 (« manette dans toutes les scènes
 * d'action, disposition Xbox, remappage plus tard ») and docs/MANETTE_20261206.md.
 * The hunt buttons stay owned by `DEFAULT_HUNT_GAMEPAD_V112` (accessibility
 * remapping); this table mirrors it so tests and docs read one source.
 *
 * No DOM access except the optional `sceneOwnsGamepadV1`, which only reads the
 * document passed in. Everything else is unit-testable in Node.
 */

/** Standard-mapping button indices (W3C "standard" gamepad). */
export const PAD_BUTTON_V1 = Object.freeze({
  A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, LS: 10, RS: 11,
  UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15,
});

/** Tuning knobs. Values match the thresholds already shipped in each scene. */
export const GAMEPAD_TUNING_V1 = Object.freeze({
  /** Radial deadzone of an analog axis for movement (hunt horizontal). */
  moveDeadzoneX: 0.25,
  /** Vertical threshold for the hunt (climb / crouch need a firmer push). */
  moveDeadzoneY: 0.3,
  /** Analog deadzone for the space battle helm. */
  helmDeadzone: 0.2,
  /** Stick threshold for a menu focus step. */
  menuDeadzone: 0.55,
  /** Analog trigger threshold (aim, thrust). */
  triggerThreshold: 0.25,
});

export type GamepadSceneV1 = "hunt" | "space-battle" | "menu";

/**
 * Per-scene button → action table. Hunt action ids are the HuntCanvas `Action`
 * ids; space battle ids are `SpaceBattleInputV1` keys; menu ids are the menu
 * intents used by `useMenuGamepad` and the hunt dialogs.
 */
export const GAMEPAD_MAPPING_V1 = Object.freeze({
  hunt: Object.freeze({
    jump: PAD_BUTTON_V1.A, interact: PAD_BUTTON_V1.B, melee: PAD_BUTTON_V1.X, cloak: PAD_BUTTON_V1.Y,
    scan: PAD_BUTTON_V1.LB, heal: PAD_BUTTON_V1.RB, aim: PAD_BUTTON_V1.LT, weapon: PAD_BUTTON_V1.RT,
    weaponNext: PAD_BUTTON_V1.BACK, pause: PAD_BUTTON_V1.START, gearOne: PAD_BUTTON_V1.LS, gearTwo: PAD_BUTTON_V1.RS,
  }),
  "space-battle": Object.freeze({
    firePlasma: PAD_BUTTON_V1.A, grapple: PAD_BUTTON_V1.B, fireLance: PAD_BUTTON_V1.X, scan: PAD_BUTTON_V1.Y,
    toggleCloak: PAD_BUTTON_V1.LB, thrustBack: PAD_BUTTON_V1.LT, thrustForward: PAD_BUTTON_V1.RT,
    retreat: PAD_BUTTON_V1.BACK, pause: PAD_BUTTON_V1.START,
  }),
  menu: Object.freeze({ confirm: PAD_BUTTON_V1.A, back: PAD_BUTTON_V1.B, pause: PAD_BUTTON_V1.START }),
} as const);

/** Space battle actions held while their button is down (the rest are edges or axes). */
export const SPACE_BATTLE_PAD_HOLDS_V1 = Object.freeze([
  [GAMEPAD_MAPPING_V1["space-battle"].firePlasma, "firePlasma"],
  [GAMEPAD_MAPPING_V1["space-battle"].fireLance, "fireLance"],
  [GAMEPAD_MAPPING_V1["space-battle"].scan, "scan"],
  [GAMEPAD_MAPPING_V1["space-battle"].grapple, "grapple"],
  [GAMEPAD_MAPPING_V1["space-battle"].retreat, "retreat"],
] as const);

/** Minimal structural view of a browser `Gamepad`, so tests can pass plain objects. */
export interface PadLikeV1 {
  readonly connected: boolean;
  readonly index: number;
  readonly id?: string;
  readonly axes: ReadonlyArray<number>;
  readonly buttons: ReadonlyArray<{ readonly pressed: boolean; readonly value?: number } | undefined>;
}

/** Axis value with deadzone applied; non-finite readings count as centred. */
export function padAxisV1(pad: PadLikeV1 | null | undefined, index: number, deadzone: number): number {
  const value = pad?.axes[index];
  return typeof value === "number" && Number.isFinite(value) && Math.abs(value) > deadzone ? Math.max(-1, Math.min(1, value)) : 0;
}

/** True when the button is down. Missing buttons are released. */
export function padPressedV1(pad: PadLikeV1 | null | undefined, index: number): boolean {
  return Boolean(pad?.buttons[index]?.pressed);
}

/** First connected pad, keeping `preferredIndex` while it stays connected. */
export function pickPadV1<T extends PadLikeV1>(pads: ReadonlyArray<T | null | undefined>, preferredIndex: number | null = null): T | null {
  const list = pads.filter((pad): pad is T => Boolean(pad?.connected));
  return list.find(pad => pad.index === preferredIndex) ?? list[0] ?? null;
}

/** Safe `navigator.getGamepads()` read: a policy denial or missing API yields no pad. */
export function readPadsV1(nav: { getGamepads?: () => ReadonlyArray<PadLikeV1 | null> } | undefined): (PadLikeV1 | null)[] {
  try { return Array.from(nav?.getGamepads?.() ?? []); } catch { return []; }
}

export interface PadDirectionsV1 { left: boolean; right: boolean; up: boolean; down: boolean }

/** Left stick plus d-pad as four digital directions. */
export function padDirectionsV1(pad: PadLikeV1 | null | undefined, deadzoneX = GAMEPAD_TUNING_V1.moveDeadzoneX,
  deadzoneY = GAMEPAD_TUNING_V1.moveDeadzoneY): PadDirectionsV1 {
  if (!pad?.connected) return { left: false, right: false, up: false, down: false };
  const x = padAxisV1(pad, 0, deadzoneX), y = padAxisV1(pad, 1, deadzoneY);
  return {
    left: x < 0 || padPressedV1(pad, PAD_BUTTON_V1.LEFT), right: x > 0 || padPressedV1(pad, PAD_BUTTON_V1.RIGHT),
    up: y < 0 || padPressedV1(pad, PAD_BUTTON_V1.UP), down: y > 0 || padPressedV1(pad, PAD_BUTTON_V1.DOWN),
  };
}

/** Single menu focus direction (d-pad wins over the stick, dominant stick axis otherwise). */
export function padMenuDirectionV1(pad: PadLikeV1 | null | undefined, deadzone = GAMEPAD_TUNING_V1.menuDeadzone): "up" | "down" | "left" | "right" | null {
  if (!pad?.connected) return null;
  if (padPressedV1(pad, PAD_BUTTON_V1.UP)) return "up";
  if (padPressedV1(pad, PAD_BUTTON_V1.DOWN)) return "down";
  if (padPressedV1(pad, PAD_BUTTON_V1.LEFT)) return "left";
  if (padPressedV1(pad, PAD_BUTTON_V1.RIGHT)) return "right";
  const x = padAxisV1(pad, 0, 0), y = padAxisV1(pad, 1, 0);
  if (Math.max(Math.abs(x), Math.abs(y)) < deadzone) return null;
  return Math.abs(x) > Math.abs(y) ? (x < 0 ? "left" : "right") : (y < 0 ? "up" : "down");
}

/** Edge-detection memory: buttons seen down last frame, and whether a full release is still required. */
export interface PadEdgeStateV1 { previous: boolean[]; padKey: string | null; needsNeutral: boolean }
export const freshPadEdgeStateV1 = (): PadEdgeStateV1 => ({ previous: [], padKey: null, needsNeutral: true });

export interface PadFrameV1<A extends string> {
  /** Actions whose button went down this frame. */
  pressed: Set<A>;
  /** Actions whose button is down (including this frame's presses). */
  held: Set<A>;
  directions: PadDirectionsV1;
  state: PadEdgeStateV1;
}

/**
 * One poll of a scene mapping. A new pad, or a pad first seen with a control
 * already down, must return to neutral before any press counts: a held button
 * on reconnect, focus or resume never becomes a fresh action.
 */
export function stepPadActionsV1<A extends string>(state: PadEdgeStateV1, pad: PadLikeV1 | null | undefined,
  mapping: Readonly<Record<A, number>>): PadFrameV1<A> {
  const directions = padDirectionsV1(pad);
  const pressed = new Set<A>(), held = new Set<A>();
  if (!pad?.connected) return { pressed, held, directions, state: freshPadEdgeStateV1() };
  const padKey = `${pad.index}:${pad.id ?? ""}`;
  const current = pad.buttons.map(button => Boolean(button?.pressed));
  let needsNeutral = state.needsNeutral || state.padKey !== padKey;
  if (needsNeutral) {
    const neutral = !current.some(Boolean) && !directions.left && !directions.right && !directions.up && !directions.down;
    if (neutral) needsNeutral = false;
    return { pressed, held, directions: neutral ? directions : { left: false, right: false, up: false, down: false },
      state: { previous: current, padKey, needsNeutral } };
  }
  for (const action of Object.keys(mapping) as A[]) {
    const index = mapping[action];
    if (!current[index]) continue;
    held.add(action);
    if (!state.previous[index]) pressed.add(action);
  }
  return { pressed, held, directions, state: { previous: current, padKey, needsNeutral: false } };
}

/**
 * Elements that own the pad for their whole lifetime (hunt canvas, space battle,
 * boarding, clan-war real-time layer, portalled to `document.body`). A menu
 * controller whose root is not inside one of them must stay idle, or B would
 * run that menu's Back (for example, leave clan war) behind the action scene.
 */
export const GAMEPAD_SCENE_OWNER_SELECTOR_V1 = "[data-gamepad-scene-v1],[data-war-realtime-run]";

/** True when an action scene other than `root` (or one of its ancestors) owns the pad. */
export function sceneOwnsGamepadV1(doc: Pick<Document, "querySelectorAll"> | null | undefined, root: Element | null): boolean {
  if (!doc) return false;
  for (const owner of Array.from(doc.querySelectorAll(GAMEPAD_SCENE_OWNER_SELECTOR_V1))) {
    if (!root || !owner.contains(root)) return true;
  }
  return false;
}
