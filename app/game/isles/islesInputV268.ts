import { DEFAULT_CONTROL_BINDINGS, type ControlActionId, type ControlBindings } from "../systems/controlBindings";
import { normalizeHuntAccessibilityV112, type HuntAccessibilityV112 } from "../systems/huntAccessibilityV112";

/** Isles keeps its published defaults; deliberate rebindings in Settings override the matching action. */
const KEY_ACTIONS: readonly [ControlActionId, string, readonly string[]][] = [
  ["hunt.moveLeft", "KeyA", ["ArrowLeft"]], ["hunt.moveRight", "KeyD", ["ArrowRight"]],
  ["hunt.moveUp", "KeyW", ["ArrowUp"]], ["hunt.moveDown", "KeyS", ["ArrowDown"]],
  ["hunt.jump", "Space", []], ["hunt.leap", "KeyB", []], ["hunt.melee", "KeyE", ["KeyJ"]],
  ["hunt.weaponPrimary", "KeyF", []], ["hunt.nextWeapon", "KeyU", []],
  ["hunt.aim", "KeyK", []], ["hunt.toggleMask", "KeyO", []],
  ["hunt.cycleVision", "KeyX", []], ["hunt.scan", "KeyN", []], ["hunt.toggleCloak", "KeyC", []],
  ["hunt.heal", "KeyH", []], ["hunt.useGearOne", "Digit9", []], ["hunt.useGearTwo", "Digit0", []],
  ["hunt.interact", "KeyG", []], ["hunt.pause", "Escape", []],
];

export function islesKeyboardCodesV268(code: string, bindings: ControlBindings): readonly string[] {
  const changed = KEY_ACTIONS.filter(([id]) => JSON.stringify(bindings[id]) !== JSON.stringify(DEFAULT_CONTROL_BINDINGS[id]));
  const matches = changed.filter(([id]) => bindings[id]?.includes(code)).map(([, logical]) => logical);
  if (matches.length) return matches;
  if (changed.some(([, logical, aliases]) => code === logical || aliases.includes(code))) return [];
  return [code];
}

export interface IslesGamepadV268 {
  axes: readonly number[];
  buttons: readonly {pressed: boolean; value: number}[];
}

/** Standard-controller controls share the saved twelve-button assignment. D-pad additions are Isles actions. */
export function islesGamepadCodesV268(pad: IslesGamepadV268 | null, settings?: HuntAccessibilityV112): Set<string> {
  const codes = new Set<string>();
  if (!pad) return codes;
  const preferences = normalizeHuntAccessibilityV112(settings);
  const pressed = (index: number) => !!pad.buttons[index] && (pad.buttons[index].pressed || pad.buttons[index].value > .5);
  const horizontal = Number.isFinite(pad.axes[0]) ? pad.axes[0] : 0;
  const vertical = Number.isFinite(pad.axes[1]) ? pad.axes[1] : 0;
  if (horizontal < -.25) codes.add("KeyA");
  if (horizontal > .25) codes.add("KeyD");
  if (vertical < -.25) codes.add("KeyW");
  if (vertical > .25) codes.add("KeyS");
  const actions = {jump:"Space",melee:"KeyE",weapon:"KeyF",scan:"KeyN",cloak:"KeyC",heal:"KeyH",
    interact:"KeyG",weaponNext:"KeyU",gearOne:"Digit9",gearTwo:"Digit0",pause:"Escape",aim:"KeyK"} as const;
  for (const [action, code] of Object.entries(actions)) if (pressed(preferences.gamepadButtons[action as keyof typeof actions])) codes.add(code);
  for (const [index, code] of [[12,"KeyB"],[13,"KeyX"],[14,"KeyO"],[15,"KeyL"]] as const) if (pressed(index)) codes.add(code);
  return codes;
}
