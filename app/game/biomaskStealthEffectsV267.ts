/** Cosmetic profiles for observed screen-space cloak styles; not gameplay stealth multipliers. */
export type YautjaCloakStyleV267 = "classic-1987" | "surface-2010" | "upgrade-2018" | "feral-2022";
export const YAUTJA_CLOAK_PROFILES_V267 = {
  "classic-1987": { label: "1987 · réfraction par bandes", duration: 0.64, shimmer: 0.07, refractionPx: 3.2, edge: .34 },
  "surface-2010": { label: "2010 · déformation de surface", duration: 0.85, shimmer: 0.1, refractionPx: 5.2, edge: .52 },
  "upgrade-2018": { label: "2018 · propagation cellulaire", duration: 0.43, shimmer: 0.045, refractionPx: 2.4, edge: .7 },
  "feral-2022": { label: "2022 · membrane extérieure", duration: 0.92, shimmer: 0.13, refractionPx: 5.8, edge: .64 },
} as const;
const clamp = (x: number) => Math.min(1, Math.max(0, Number.isFinite(x) ? x : 0));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };

export function yautjaCloakStyleForMaskV267(maskId: string | null | undefined): YautjaCloakStyleV267 {
  if (maskId === "feral") return "feral-2022";
  if (maskId === "falconer" || maskId === "berserker") return "surface-2010";
  if (maskId === "fugitive") return "upgrade-2018";
  return "classic-1987";
}
export function sampleYautjaCloakV267(args: {
  profile: YautjaCloakStyleV267; cloaked: boolean; now: number; changedAt?: number;
  reduceMotion?: boolean; rupture?: boolean;
}) {
  const cfg = YAUTJA_CLOAK_PROFILES_V267[args.profile];
  const elapsed = Math.max(0, args.now - (args.changedAt ?? -100));
  const transition = args.reduceMotion ? 1 : ease(elapsed / cfg.duration);
  const cloakAmount = args.cloaked ? transition : 1 - transition;
  const ripple = args.reduceMotion ? 0 : Math.sin(args.now * (args.profile === "upgrade-2018" ? 14 : 8)) * cfg.shimmer;
  const alpha = 1 - cloakAmount * (args.profile === "feral-2022" ? .79 : .82);
  return {
    alpha: clamp(alpha + ripple * cloakAmount),
    cloakAmount: clamp(cloakAmount),
    transition,
    refractionPx: args.reduceMotion ? 0 : cfg.refractionPx * cloakAmount,
    edgePulse: args.reduceMotion ? 0 : cfg.edge * cloakAmount * (args.rupture ? 1 : .45),
    /** 2018 transitions by cells; others by progressive wave membrane. */
    cellPattern: args.profile === "upgrade-2018",
    surfaceWave: args.profile !== "upgrade-2018",
  };
}

export const YAUTJA_OPTICAL_MASKS_V267 = [
  "jungle", "city", "scar", "celtic", "chopper", "wolf", "boar", "snake",
  "falconer", "berserker", "fugitive", "dek", "enforcer",
] as const;

/** Feral's uncovered bone mask has no fictitious eye lenses. */
export function yautjaMaskHasLensesV267(maskId: string | null | undefined): boolean {
  return !!maskId && maskId !== "feral";
}

export function yautjaMaskFlashV267(args: {
  maskId: string | null | undefined; now: number; firedAt?: number | null;
  aiming?: boolean; scanning?: boolean; reducedFlashes?: boolean;
}) {
  if (!yautjaMaskHasLensesV267(args.maskId)) return 0;
  const age = Math.max(0, args.now - (args.firedAt ?? -100));
  const manual = age < .56 ? Math.pow(Math.sin((age / .56) * Math.PI), 1.2) : 0;
  const persistent = args.maskId === "chopper" ? .23 : .07;
  const automatic = args.aiming ? .23 : args.scanning ? .32 : 0;
  return clamp(persistent + automatic + manual * (args.reducedFlashes ? .2 : .76));
}
