/** Visual profiles only: they never change perception, collisions or energy costs. */
export type YautjaCloakStyleV267 = "classic-1987" | "surface-2010" | "upgrade-2018" | "feral-2022";
export type YautjaCloakRupture = "manual" | "damage" | "water" | "energy";
export const YAUTJA_CLOAK_PROFILES_V267 = {
  "classic-1987": { label: "1987 · lentilles concentriques", duration: .64, shimmer: .07, refractionPx: 3.2, edge: .34, edgeColor: "#b0d7ef" },
  "surface-2010": { label: "2010 · déformation de surface", duration: .85, shimmer: .1, refractionPx: 5.2, edge: .52, edgeColor: "#c5ecff" },
  "upgrade-2018": { label: "2018 · propagation cellulaire", duration: .43, shimmer: .045, refractionPx: 2.4, edge: .7, edgeColor: "#8cceeb" },
  "feral-2022": { label: "2022 · membrane extérieure", duration: .92, shimmer: .13, refractionPx: 5.8, edge: .64, edgeColor: "#e45c47" },
} as const;
const clamp = (x: number) => Math.min(1, Math.max(0, Number.isFinite(x) ? x : 0));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export interface YautjaEffectsPreferences {
  cloakProfile: YautjaCloakStyleV267 | "auto";
  automaticEyeFlash: boolean;
  eyeFlashIntensity: number;
}
export function normalizeYautjaEffectsPreferences(value: unknown): YautjaEffectsPreferences {
  const data = value && typeof value === "object" ? value as Record<string,unknown> : {};
  return {
    cloakProfile: typeof data.cloakProfile === "string" && Object.hasOwn(YAUTJA_CLOAK_PROFILES_V267,data.cloakProfile) ? data.cloakProfile as YautjaCloakStyleV267 : "auto",
    automaticEyeFlash: typeof data.automaticEyeFlash === "boolean" ? data.automaticEyeFlash : true,
    eyeFlashIntensity: typeof data.eyeFlashIntensity === "number" && Number.isFinite(data.eyeFlashIntensity) ? clamp(data.eyeFlashIntensity) : .85,
  };
}
export function yautjaCloakStyleForMaskV267(maskId: string | null | undefined): YautjaCloakStyleV267 {
  if (maskId === "feral") return "feral-2022";
  if (maskId === "falconer" || maskId === "berserker") return "surface-2010";
  // The cellular treatment belongs to the Upgrade, not automatically to every 2018 mask.
  return "classic-1987";
}
export function sampleYautjaCloakV267(args: {
  profile: YautjaCloakStyleV267; cloaked: boolean; now: number; changedAt?: number; fromAmount?: number;
  reduceMotion?: boolean; rupture?: boolean | YautjaCloakRupture;
}) {
  const cfg = YAUTJA_CLOAK_PROFILES_V267[args.profile];
  const now=Number.isFinite(args.now)?args.now:0;
  const changedAt=Number.isFinite(args.changedAt)?args.changedAt!:-100;
  const age = Math.max(0,now-changedAt);
  const rupture = args.rupture === true ? "damage" : args.rupture || "manual";
  const duration = cfg.duration * (rupture === "damage" ? .5 : rupture === "energy" ? 1.22 : rupture === "water" ? .72 : 1);
  const transition = args.reduceMotion ? 1 : ease(age / duration);
  const target = args.cloaked ? 1 : 0;
  const from = args.fromAmount === undefined ? 1-target : clamp(args.fromAmount);
  const cloakAmount = from + (target-from)*transition;
  return { ...sampleYautjaCloakAppearanceV270({...args,now,amount:cloakAmount,rupture}), transition };
}
/** Appearance of an already resolved amount; renderers must not restart its transition. */
export function sampleYautjaCloakAppearanceV270(args:{
  profile:YautjaCloakStyleV267;amount:number;now:number;reduceMotion?:boolean;rupture?:boolean|YautjaCloakRupture;
}) {
  const cfg=YAUTJA_CLOAK_PROFILES_V267[args.profile],cloakAmount=clamp(args.amount),now=Number.isFinite(args.now)?args.now:0;
  const rupture=args.rupture===true?"damage":args.rupture||"manual";
  const ripple = args.reduceMotion ? 0 : Math.sin(now * (args.profile === "upgrade-2018" ? 14 : 8))*cfg.shimmer;
  return {
    alpha: clamp(1-cloakAmount*.84+ripple*cloakAmount*.3), cloakAmount,
    refractionPx: args.reduceMotion ? 0 : cfg.refractionPx*cloakAmount,
    edgePulse: args.reduceMotion ? 0 : cfg.edge*cloakAmount*(rupture === "manual" ? .45 : 1),
    edgeColor: rupture === "water" ? "#bddcf4" : cfg.edgeColor,
    cellPattern: args.profile === "upgrade-2018", surfaceWave: args.profile !== "upgrade-2018", rupture,
  };
}
/** Local normalized coordinates remain stable when the body is clipped by the viewport. */
export function yautjaCloakCoverageAt(profile: YautjaCloakStyleV267, amount: number, x: number, y: number): number {
  const a=clamp(amount);if(a===0||a===1)return a;
  let threshold: number;
  if(profile==="upgrade-2018") {
    const col=Math.floor(x*11),row=Math.floor(y*19);
    const hash=((Math.imul(col+17,73856093)^Math.imul(row+53,19349663))>>>0)/4294967296;
    threshold=.7*y+.3*hash;
  } else if(profile==="classic-1987") threshold=clamp(Math.hypot((x-.5)*1.3,(y-.46)*1.65));
  else if(profile==="feral-2022") threshold=clamp(y+.075*Math.sin(x*17));
  else threshold=clamp(y+.07*Math.sin(x*10+y*8));
  return ease((a-threshold+.12)/.24);
}
export const YAUTJA_OPTICAL_MASKS_V267 = ["jungle","city","scar","celtic","chopper","wolf","boar","snake","falconer","berserker","fugitive","dek","enforcer"] as const;
export function yautjaMaskHasLensesV267(maskId: string | null | undefined): boolean {
  return !!maskId && (YAUTJA_OPTICAL_MASKS_V267 as readonly string[]).includes(maskId);
}
export const YAUTJA_MASK_FLASH_DURATION_V267=.56;
export function yautjaMaskFlashV267(args: {
  maskId: string | null | undefined; now: number; firedAt?: number | null;
  aiming?: boolean; scanning?: boolean; reducedFlashes?: boolean; intensity?: number; automatic?: boolean;
}) {
  if (!yautjaMaskHasLensesV267(args.maskId)) return 0;
  const age=args.now-(args.firedAt??-100);
  const pulse=age>=0&&age<YAUTJA_MASK_FLASH_DURATION_V267?Math.sin(age/YAUTJA_MASK_FLASH_DURATION_V267*Math.PI)**1.2:0;
  const automatic=args.automatic===false?0:args.aiming?.10:args.scanning?.18:0;
  const value=(pulse*.92+automatic)*(args.intensity===undefined?.85:clamp(args.intensity));
  return clamp(Math.min(args.reducedFlashes?.28:1,value));
}

export function selectedYautjaCloakProfile(appearance:{biomaskId?:string|null;effectsV267?:unknown}):YautjaCloakStyleV267 {
  const preference=normalizeYautjaEffectsPreferences(appearance.effectsV267).cloakProfile;
  return preference==="auto"?yautjaCloakStyleForMaskV267(appearance.biomaskId):preference;
}
