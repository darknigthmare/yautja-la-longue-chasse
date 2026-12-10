import type { HunterLayerPlacement } from "./hunterHeadArtV62";

export type HunterEyePoint = readonly [number, number];
export interface HunterMaskEyeRegistration { source: string; sourceSize: readonly [1254, 1254]; lenses: readonly (readonly HunterEyePoint[])[]; note?: string }
const register = (id: string, lenses: HunterMaskEyeRegistration["lenses"], note?: string): HunterMaskEyeRegistration => ({ source: `/game/sprites/v62/masks/${id}.png`, sourceSize: [1254,1254], lenses, ...(note ? {note} : {}) });
/** Conservative contours measured inside each native V62 lens, never the three laser ports. */
export const HUNTER_MASK_EYE_SOCKETS = {
  jungle: register("jungle", [
    [[.329,.517],[.409,.548],[.573,.603],[.559,.629],[.507,.641],[.425,.610],[.363,.574]],
    [[.789,.600],[.847,.529],[.860,.517],[.854,.565],[.820,.615],[.789,.628]],
  ]),
  city: register("city", [
    [[.402,.555],[.453,.582],[.576,.622],[.572,.643],[.535,.657],[.480,.646],[.416,.604]],
    [[.702,.622],[.750,.585],[.778,.565],[.769,.617],[.736,.645],[.701,.648]],
  ]),
  scar: register("scar", [
    [[.367,.548],[.423,.555],[.590,.631],[.580,.650],[.526,.653],[.452,.624],[.395,.591]],
    [[.731,.630],[.780,.579],[.794,.564],[.785,.617],[.758,.642],[.731,.645]],
  ]),
  celtic: register("celtic", [
    [[.411,.550],[.482,.570],[.595,.616],[.587,.637],[.541,.639],[.476,.615],[.430,.583]],
    [[.725,.620],[.775,.583],[.799,.562],[.787,.611],[.762,.633],[.728,.636]],
  ]),
  chopper: register("chopper", [
    [[.407,.509],[.481,.532],[.641,.574],[.714,.573],[.807,.544],[.813,.567],[.787,.596],[.744,.609],[.692,.595],[.643,.597],[.591,.620],[.521,.605],[.450,.571],[.416,.541]],
  ], "Continuous visor, not two invented eye dots."),
  wolf: register("wolf", [
    [[.421,.551],[.476,.581],[.573,.646],[.561,.667],[.524,.677],[.462,.653],[.435,.614]],
    [[.707,.659],[.754,.633],[.780,.615],[.777,.657],[.749,.675],[.707,.677]],
  ]),
  boar: register("boar", [
    [[.405,.619],[.472,.644],[.591,.682],[.584,.692],[.534,.692],[.474,.680],[.428,.654]],
    [[.730,.674],[.780,.650],[.805,.627],[.797,.666],[.776,.685],[.733,.690]],
  ]),
  snake: register("snake", [
    [[.381,.496],[.446,.510],[.552,.559],[.556,.582],[.527,.591],[.455,.566],[.402,.539]],
    [[.706,.567],[.753,.541],[.808,.511],[.808,.549],[.765,.581],[.707,.594]],
  ]),
  falconer: register("falconer", [
    [[.380,.544],[.438,.557],[.506,.603],[.511,.614],[.468,.619],[.411,.600],[.392,.577]],
    [[.706,.576],[.744,.521],[.761,.510],[.767,.539],[.746,.580],[.713,.597],[.702,.593]],
  ]),
  berserker: register("berserker", [
    [[.408,.538],[.477,.567],[.574,.607],[.574,.628],[.535,.638],[.479,.615],[.425,.582]],
    [[.710,.606],[.756,.576],[.794,.553],[.791,.599],[.759,.631],[.712,.636]],
  ]),
  fugitive: register("fugitive", [
    [[.357,.559],[.418,.579],[.533,.615],[.545,.630],[.529,.646],[.476,.647],[.411,.613],[.375,.584]],
    [[.663,.619],[.718,.589],[.756,.565],[.748,.612],[.716,.644],[.669,.648],[.659,.639]],
  ]),
  dek: register("dek", [
    [[.347,.457],[.414,.481],[.558,.525],[.557,.539],[.531,.552],[.453,.537],[.395,.505]],
    [[.642,.528],[.699,.517],[.763,.475],[.763,.510],[.735,.538],[.685,.553],[.644,.548]],
  ]),
  enforcer: register("enforcer", [
    [[.363,.654],[.414,.672],[.489,.717],[.495,.737],[.461,.743],[.414,.723],[.377,.688]],
    [[.618,.735],[.673,.705],[.741,.675],[.728,.710],[.689,.740],[.636,.751]],
  ]),
} as const satisfies Record<string,HunterMaskEyeRegistration>;

export function hunterMaskEyeRegistration(maskId: string | null | undefined): HunterMaskEyeRegistration | null {
  return maskId && Object.hasOwn(HUNTER_MASK_EYE_SOCKETS,maskId) ? HUNTER_MASK_EYE_SOCKETS[maskId as keyof typeof HUNTER_MASK_EYE_SOCKETS] : null;
}
export function hunterMaskEyePolygons(maskId: string | null | undefined, placement: HunterLayerPlacement) {
  return hunterMaskEyeRegistration(maskId)?.lenses.map(lens => lens.map(([x,y]) => ({ x: placement.x+x*placement.width, y: placement.y+y*placement.height }))) ?? [];
}
export function drawHunterMaskEyes(context: CanvasRenderingContext2D, options: {
  maskId: string | null | undefined; placement: HunterLayerPlacement; intensity: number;
  color?: string; reduceFlashes?: boolean; registeredSource?: string | null;
}): boolean {
  const registration = hunterMaskEyeRegistration(options.maskId);
  if (!registration || (options.registeredSource != null && options.registeredSource !== registration.source)) return false;
  const intensity = Math.min(options.reduceFlashes ? .28 : 1, Math.max(0,Number.isFinite(options.intensity)?options.intensity:0));
  if (!intensity) return false;
  context.save();context.globalAlpha*=intensity;
  context.fillStyle=options.color??"#ffe0a2";
  // Glow is a single soft halo, so the lens interior still follows its authored contour.
  context.shadowColor=options.color??"#ffe0a2";context.shadowBlur=options.reduceFlashes?0:Math.min(5,options.placement.width*.045)*intensity;
  for(const lens of hunterMaskEyePolygons(options.maskId,options.placement)){
    context.beginPath();context.moveTo(lens[0].x,lens[0].y);
    for(let i=1;i<lens.length;i++)context.lineTo(lens[i].x,lens[i].y);
    context.closePath();context.fill();
  }
  context.restore();return true;
}
