"use client";

import { useEffect, useRef, type RefObject } from "react";
import { freshMenuPadState, menuFocusIndex, menuPadStep, type MenuDirection } from "./systems/menuNavigation";
import { sceneOwnsGamepadV1 } from "./systems/gamepadActionsV1";

const FOCUSABLE = 'button:not(:disabled),a[href],input:not(:disabled):not([type="hidden"]),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]';

function adjustControl(element: HTMLElement | null, direction: MenuDirection): boolean {
  if (direction !== "left" && direction !== "right") return false;
  if (!element || element.matches(":disabled") ||
      element.closest('[inert],[aria-hidden="true"],[aria-disabled="true"],[hidden]')) return false;
  const sign = direction === "left" ? -1 : 1;
  if (element instanceof HTMLInputElement && element.type === "range") {
    const minimum = Number(element.min || 0);
    const maximum = Number(element.max || 100);
    const step = element.step === "any" ? (maximum - minimum) / 100 : Number(element.step || 1);
    const value = String(Math.min(maximum, Math.max(minimum, Number(element.value) + sign * step)));
    if (value === element.value) return true;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(element, value);
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }
  if (element instanceof HTMLSelectElement) {
    const options = Array.from(element.options).filter(option => !option.matches(":disabled") && !option.closest("[hidden]"));
    const index = options.findIndex(option => option.value === element.value);
    const next = options[Math.min(options.length - 1, Math.max(0, index + sign))];
    if (next && next.value !== element.value) {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set?.call(element, next.value);
      element.dispatchEvent(new Event("change", { bubbles: true }));
    }
    return true;
  }
  return false;
}

/** Active only on menus without their own controller loop. No synthetic gameplay keys. */
export interface MenuGamepadButtons { confirmButton: number; backButton: number }
export interface MenuPadField {
  element: RefObject<HTMLElement | null>;
  move(direction: MenuDirection): void;
  confirm(): void;
}
export function useMenuGamepad(rootRef: RefObject<HTMLElement | null>, enabled: boolean, contextKey: string, onBack: () => void, buttons?: MenuGamepadButtons, field?: MenuPadField) {
  const validButtons=Number.isInteger(buttons?.confirmButton)&&Number.isInteger(buttons?.backButton)&&
    buttons!.confirmButton>=0&&buttons!.confirmButton<12&&buttons!.backButton>=0&&buttons!.backButton<12&&
    buttons!.confirmButton!==buttons!.backButton;
  const confirmButton=validButtons?buttons!.confirmButton:0;
  const backButton=validButtons?buttons!.backButton:1;
  // A changed callback is not a new menu. Keep repeat/edge state through ordinary
  // parent renders, but use the latest committed action when Back is pressed.
  const fieldRef = useRef(field);
  useEffect(() => { fieldRef.current = field; }, [field]);
  const onBackRef = useRef(onBack);
  useEffect(() => { onBackRef.current = onBack; }, [onBack]);
  useEffect(() => {
    if (!enabled) return;
    let frameId = 0;
    let padIdentity = "";
    let state = freshMenuPadState();
    const tick = (now: number) => {
      frameId = window.requestAnimationFrame(tick);
      if (document.hidden || !document.hasFocus()) { state = freshMenuPadState(); return; }
      // A modal can make this menu inert while its controller loop is still mounted.
      // Ignore every action, including Back, so gameplay cannot resume behind it.
      const root = rootRef.current;
      if (!root || root.closest('[inert],[aria-hidden="true"],[aria-disabled="true"],[hidden]')) { state = freshMenuPadState(); return; }
      // An action scene (hunt, space battle, boarding, clan-war real-time layer) owns the pad while
      // mounted, even portalled outside this root: B must not run this menu's Back behind it.
      if (sceneOwnsGamepadV1(document, root)) { state = freshMenuPadState(); return; }
      let pad: Gamepad | null | undefined;
      try { pad = Array.from(navigator.getGamepads?.() ?? []).find(candidate => candidate?.connected); }
      catch { padIdentity = ""; state = freshMenuPadState(); return; }
      if (!pad) { padIdentity = ""; state = freshMenuPadState(); return; }
      const identity = `${pad.index}:${pad.id}`;
      if (identity !== padIdentity) { padIdentity = identity; state = freshMenuPadState(); }
      const pressed = (index: number) => pad.buttons[index]?.pressed ?? false;
      const x = Number.isFinite(pad.axes[0]) ? pad.axes[0] : 0;
      const y = Number.isFinite(pad.axes[1]) ? pad.axes[1] : 0;
      const direction = pressed(12) ? "up" : pressed(13) ? "down" : pressed(14) ? "left" : pressed(15) ? "right"
        : Math.max(Math.abs(x), Math.abs(y)) < 0.55 ? null
        : Math.abs(x) > Math.abs(y) ? (x < 0 ? "left" : "right") : (y < 0 ? "up" : "down");
      const newDirection = direction !== state.direction;
      const result = menuPadStep(state, { direction, confirm: pressed(confirmButton), back: pressed(backButton) }, now);
      state = result.state;
      if (!result.direction && !result.confirm && !result.back) return;
      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const nativeDialogs = Array.from(root.querySelectorAll<HTMLDialogElement>('dialog[open]'))
        .filter(element => element.matches(":modal") && element.getClientRects().length > 0);
      // Opening order can differ from DOM order. Native modal focus identifies
      // the top layer, including a nested dialog opened from an earlier sibling.
      const nativeDialog = nativeDialogs.filter(element => active && element.contains(active)).at(-1)
        ?? nativeDialogs.at(-1);
      const dialogs = Array.from(root.querySelectorAll<HTMLElement>(
        '[role="dialog"][aria-modal="true"],[role="alertdialog"][aria-modal="true"]'))
        .filter(element => !element.closest('[inert]') && element.getClientRects().length > 0);
      const scope = nativeDialog ?? dialogs.at(-1) ?? root;
      // A disabled modal still owns input; never send Back to the menu behind it.
      // A native modal can escape an inert ancestor, so check its owner too.
      if (scope.closest('[inert],[aria-disabled="true"],[aria-hidden="true"],[hidden]')) { state = freshMenuPadState(); return; }
      const controls = Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE))
        .filter(element => !element.matches(":disabled") &&
          !element.closest('[inert],[aria-hidden="true"],[aria-disabled="true"],[hidden]') && element.getClientRects().length > 0);
      const surface = fieldRef.current;
      if (scope === root && surface && active && active === surface.element.current && root.contains(active)) {
        if (result.back) onBackRef.current();
        else if (result.direction && newDirection) surface.move(result.direction);
        else if (result.confirm && !direction) surface.confirm();
        return;
      }
      if (result.back) {
        if (nativeDialog) {
          // requestClose preserves cancel vetoes and React's onCancel owner.
          // Older dialog implementations still receive a cancellable close request.
          if (typeof nativeDialog.requestClose === "function") nativeDialog.requestClose();
          else if (nativeDialog.dispatchEvent(new Event("cancel", { cancelable: true }))) nativeDialog.close();
        } else onBackRef.current();
        return;
      }
      if (result.direction && !adjustControl(active && controls.includes(active) ? active : null, result.direction)) {
        const index = menuFocusIndex(controls.map(element => {
          const rect = element.getBoundingClientRect();
          return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
        }), controls.indexOf(active as HTMLElement), result.direction);
        controls[index]?.focus({ preventScroll: true });
        controls[index]?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "auto" });
      }
      if (result.confirm) {
        const current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        if (current && controls.includes(current)) current.click();
        else controls[0]?.focus({ preventScroll: true });
      }
    };
    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [enabled, contextKey, rootRef, confirmButton, backButton]);
}
