import { controlActionShortcut } from "../controlBindingLabels";
import type { ControlBindings } from "./controlBindings";
import { HUNT_GAMEPAD_ACTIONS_V112, HUNT_GAMEPAD_LABELS_V112, type HuntGamepadActionV112, type HuntGamepadButtonsV112 } from "./huntAccessibilityV112";

export const RESERVE_HUNT_ACTIONS_V3 = {
  left: "hunt.moveLeft", right: "hunt.moveRight", up: "hunt.moveUp", down: "hunt.moveDown",
  jump: "hunt.jump", dodge: "hunt.useGearOne", stun: "hunt.melee", lethal: "hunt.weaponPrimary",
  interact: "hunt.interact", cloak: "hunt.toggleCloak", scan: "hunt.scan", mount: "hunt.useGearTwo",
  order: "hunt.houndOrder", pause: "hunt.pause",
} as const;
export type ReserveHuntControlV3 = keyof typeof RESERVE_HUNT_ACTIONS_V3;
export type ReserveHuntHeldControlV3 = Exclude<ReserveHuntControlV3, "pause">;
export type ReserveHuntInputModalityV3 = "keyboard" | "gamepad" | "touch";
const PAD_ACTION: Partial<Record<ReserveHuntControlV3, HuntGamepadActionV112>> = {
  jump: "jump", dodge: "gearOne", stun: "melee", lethal: "weapon", interact: "interact",
  cloak: "cloak", scan: "scan", mount: "gearTwo", order: "weaponNext", pause: "pause",
};
const TOUCH_ACTION: Record<ReserveHuntControlV3, string> = {
  left: "Gauche", right: "Droite", up: "Haut", down: "Bas", jump: "Sauter", dodge: "Esquiver",
  stun: "Neutraliser", lethal: "Attaquer", interact: "Interagir", cloak: "Camouflage", scan: "Scanner",
  mount: "Monture", order: "Ordre", pause: "Pause",
};
const DIRECTIONS = { left: "←", right: "→", up: "↑", down: "↓" } as const;

/** Presentation follows the same action mapping as gameplay; no bindings are
 * changed by connecting a pad or touching the screen. */
export function reserveHuntControlPromptV3(action: ReserveHuntControlV3, modality: ReserveHuntInputModalityV3,
  bindings: ControlBindings, buttons: HuntGamepadButtonsV112): string {
  if (modality === "touch") return TOUCH_ACTION[action];
  if (modality !== "gamepad") return controlActionShortcut(RESERVE_HUNT_ACTIONS_V3[action], bindings);
  if (action in DIRECTIONS) return `Stick ${DIRECTIONS[action as keyof typeof DIRECTIONS]}`;
  const mapped = PAD_ACTION[action];
  return mapped ? HUNT_GAMEPAD_LABELS_V112[buttons[mapped]] : TOUCH_ACTION[action];
}

type Pad = Pick<Gamepad, "id" | "index" | "connected" | "mapping" | "axes" | "buttons">;
export interface ReserveHuntGamepadSampleV3 {
  held: Set<ReserveHuntHeldControlV3>;
  pressed: Set<ReserveHuntHeldControlV3>;
  pausePressed: boolean;
  changed: boolean;
  connected: boolean;
  activity: boolean;
}

/** Poll at render frequency, then buffer `pressed` until the next physics tick.
 * It deliberately owns neither physics nor persistence. A controller identity
 * or mapping change cannot turn an already-held button into a fresh action. */
export function createReserveHuntGamepadV3() {
  let identity: string | null = null, mapping = "", armed = false, previousPause = false;
  let previous = new Set<ReserveHuntHeldControlV3>();
  return {
    suspend() { armed = false; },
    poll(candidate: Pad | null | undefined, buttons: HuntGamepadButtonsV112, acceptingGameplay: boolean): ReserveHuntGamepadSampleV3 {
      const pad = candidate?.connected && candidate.mapping === "standard" ? candidate : null;
      const nextIdentity = pad ? `${pad.index}:${pad.id}` : null;
      const nextMapping = HUNT_GAMEPAD_ACTIONS_V112.map(action => buttons[action]).join(",");
      const identityChanged = nextIdentity !== identity;
      const changed = identity !== null && (identityChanged || nextMapping !== mapping);
      const remapped = mapping !== "" && nextMapping !== mapping;
      const pressedButton = (index: number) => pad?.buttons[index]?.pressed === true;
      const axis = (index: number) => Number.isFinite(pad?.axes[index]) ? pad!.axes[index] : 0;
      const physical = new Set<ReserveHuntHeldControlV3>();
      if (pressedButton(14) || axis(0) < -.35) physical.add("left");
      if (pressedButton(15) || axis(0) > .35) physical.add("right");
      if (pressedButton(12) || axis(1) < -.35) physical.add("up");
      if (pressedButton(13) || axis(1) > .35) physical.add("down");
      for (const [action, mapped] of Object.entries(PAD_ACTION)) {
        if (action !== "pause" && pressedButton(buttons[mapped])) physical.add(action as ReserveHuntHeldControlV3);
      }
      const pause = pressedButton(buttons.pause);
      const pausePressed = !identityChanged && !remapped && pause && !previousPause;
      const edges = new Set([...physical].filter(action => !previous.has(action)));
      const activity = !!pad && !identityChanged && !remapped && (edges.size > 0 || pausePressed);
      const neutral = !pad || (Math.abs(axis(0)) < .25 && Math.abs(axis(1)) < .25
        && pad.buttons.every((button, index) => !button.pressed || index === buttons.pause));
      if (identityChanged || remapped || !acceptingGameplay) armed = false;
      if (acceptingGameplay && neutral) armed = true;
      identity = nextIdentity; mapping = nextMapping; previousPause = pause; previous = physical;
      return { held: armed && acceptingGameplay ? physical : new Set(),
        pressed: armed && acceptingGameplay ? edges : new Set(), pausePressed, changed, connected: !!pad, activity };
    },
  };
}
