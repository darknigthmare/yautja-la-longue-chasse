"use client";
import { useEffect, type RefObject } from "react";

/**
 * V206 — Warp jouable au clavier comme un jeu : marche continue tant que la touche est tenue
 * (A/D, Q/D ou ←/→), E pour agir au repère, C pour s'accroupir. Les règles restent celles des
 * scènes : le hook ne fait qu'actionner leurs commandes existantes (mêmes validations, même
 * sauvegarde), au rythme d'un pas toutes les 170 ms.
 */
const STEP_MS = 170;
const byAttr = (root: HTMLElement, suffix: string, value?: string) =>
  [...root.querySelectorAll<HTMLButtonElement>("button")].find(button => !button.disabled &&
    [...button.attributes].some(attr => attr.name.startsWith("data-") && attr.name.endsWith(suffix) && (value === undefined || attr.value === value)));

export function warpKeyDirectionV206(key: string): -1 | 1 | 0 {
  const k = key.toLowerCase();
  return k === "a" || k === "q" || k === "arrowleft" ? -1 : k === "d" || k === "arrowright" ? 1 : 0;
}

export function useWarpPlayableV206(rootRef: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    let held: -1 | 1 | 0 = 0, timer: number | null = null;
    const stop = () => { held = 0; if (timer !== null) window.clearInterval(timer); timer = null; };
    const step = () => {
      const root = rootRef.current;
      if (!root || !held || document.activeElement?.closest('dialog:modal')) { stop(); return; }
      byAttr(root, "-walk", held < 0 ? "left" : "right")?.click();
    };
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
    const down = (event: KeyboardEvent) => {
      const root = rootRef.current;
      if (!root || document.activeElement?.closest('dialog:modal') || typing(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      const k = event.key.toLowerCase();
      const dir = warpKeyDirectionV206(k);
      if (dir) {
        // Le minuteur possède la répétition : le système d'exploitation ne doit
        // pas déclencher aussi le gestionnaire de déplacement de la scène.
        if (event.repeat) { event.preventDefault(); event.stopPropagation(); return; }
        // Les flèches sur un terrain focalisé sont déjà gérées par la scène : on ne double pas le pas.
        const native = k.startsWith("arrow") && event.target instanceof HTMLElement && root.contains(event.target) && event.target.tabIndex >= 0 && event.target.tagName !== "BUTTON";
        event.preventDefault();
        if (held === dir) return;
        stop(); held = dir; if (!native) step();
        timer = window.setInterval(step, STEP_MS);
      } else if (k === "e" && !event.repeat) { const b = byAttr(root, "-action"); if (b) { event.preventDefault(); b.click(); } }
      else if (k === "c" && !event.repeat) { const b = byAttr(root, "-crouch"); if (b) { event.preventDefault(); b.click(); } }
    };
    const up = (event: KeyboardEvent) => { if (warpKeyDirectionV206(event.key) === held) stop(); };
    window.addEventListener("keydown", down, true); window.addEventListener("keyup", up); window.addEventListener("blur", stop);
    return () => { stop(); window.removeEventListener("keydown", down, true); window.removeEventListener("keyup", up); window.removeEventListener("blur", stop); };
  }, [rootRef, enabled]);
}
