import type { PitInput } from "./pitCombat";

const EMPTY_INPUT: PitInput = Object.freeze({});

export function mergeInputs(primary: PitInput, secondary: PitInput): PitInput {
  return {
    left: primary.left || secondary.left,
    right: primary.right || secondary.right,
    down: primary.down || secondary.down,
    jump: primary.jump || secondary.jump,
    guardHigh: primary.guardHigh || secondary.guardHigh,
    guardLow: primary.guardLow || secondary.guardLow,
    attack: primary.attack ?? secondary.attack,
    workbookAction: primary.workbookAction ?? secondary.workbookAction,
    throw: primary.throw || secondary.throw,
    resource: primary.resource || secondary.resource,
  };
}

export function readGamepad(gamepad: Gamepad | null): PitInput {
  if (!gamepad) return EMPTY_INPUT;
  const axisX = gamepad.axes[0] ?? 0;
  const axisY = gamepad.axes[1] ?? 0;
  const pressed = (index: number) => Boolean(gamepad.buttons[index]?.pressed);
  return {
    left: axisX < -0.32 || pressed(14),
    right: axisX > 0.32 || pressed(15),
    down: axisY > 0.45 || pressed(13),
    jump: pressed(0),
    attack: pressed(2)
      ? "light"
      : pressed(3)
        ? "medium"
        : pressed(1)
          ? "heavy"
          : pressed(5)
            ? "technique"
            : undefined,
    guardHigh: pressed(4),
    guardLow: pressed(6),
    throw: pressed(7),
    resource: pressed(8),
  };
}
