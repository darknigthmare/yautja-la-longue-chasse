"use client";
/**
 * Last input family of the viewer (ISLES-HUD-BIOMASK-V2): keyboard and mouse,
 * touch, or gamepad. The Bio-mask HUD shows the ability bar on touch and
 * gamepad, and only on a held key with a keyboard. Reads input events and the
 * Gamepad API; never writes game state.
 */
import {useSyncExternalStore} from "react";
import type {IslesHudDeviceV2} from "./islesHudLayoutV2";

/** Milliseconds between two reads of the gamepads (cheap poll, no frame loop). */
const PAD_POLL_MS = 400;

let current: IslesHudDeviceV2 | null = null;
const listeners = new Set<() => void>();
let stop: (() => void) | null = null;

/** First guess before any input: a coarse pointer without hover is a touch screen. */
function read(): IslesHudDeviceV2 {
  if (current) return current;
  try { current = window.matchMedia("(pointer: coarse) and (hover: none)").matches ? "touch" : "keyboard"; } catch { current = "keyboard"; }
  return current;
}

function set(next: IslesHudDeviceV2): void {
  if (next === read()) return;
  current = next;
  for (const listener of listeners) listener();
}

function start(): () => void {
  const pointer = (event: PointerEvent) => set(event.pointerType === "touch" || event.pointerType === "pen" ? "touch" : "keyboard");
  const key = () => set("keyboard");
  const poll = window.setInterval(() => {
    let pads: (Gamepad | null)[] = [];
    try { pads = Array.from(navigator.getGamepads?.() ?? []); } catch { return; }
    if (pads.some(pad => pad?.connected && (pad.buttons.some(button => button.pressed) || pad.axes.some(axis => Math.abs(axis) > 0.4)))) set("gamepad");
  }, PAD_POLL_MS);
  window.addEventListener("pointerdown", pointer, true);
  window.addEventListener("keydown", key, true);
  return () => { window.clearInterval(poll); window.removeEventListener("pointerdown", pointer, true); window.removeEventListener("keydown", key, true); };
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  if (!stop) stop = start();
  return () => { listeners.delete(listener); if (!listeners.size && stop) { stop(); stop = null; } };
};

/** The input family used last, shared by every HUD view. */
export function useIslesHudDeviceV2(): IslesHudDeviceV2 {
  return useSyncExternalStore(subscribe, read, () => "keyboard");
}
