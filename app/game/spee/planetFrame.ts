/** Global flight is geodetic. Three uses a floating tangent frame at lat/lon.
 * Positive X east, Y up, Z south. Heights in metres MSL, degrees on WGS84.
 * Heading clockwise from north, pitch positive up, both radians. */
export type PlanetFrame={
  lat:number;lon:number;heading:number;pitch:number;
  altitude:number;agl:number;jd:number;speed:number;dt:number;
  thermal:boolean;onFoot:boolean;third:boolean;
  ship:{lat:number;lon:number;heading:number}|null;
  cloak:boolean;time:number;
  /** Shared, non-serialised snapshot of the streamed railway for this flight. */
  passenger?:{service:number;index:number;doors:number};
  railway?:import('./planetRail.ts').Railway;
  passage?:import('./planetPassage.ts').Underground;
  deck?:import('./planetWalk.ts').Deck;
  manual?:boolean;roll?:number;course?:number;
  recall?:RecallVisual;
  /** Render snapshot of the load and its sky escort. */
  spear?:import('./orbitalSpear.ts').SpearSite;
  payload?:import('./planetInsertion.ts').DeliveryVisual;
  mask?:boolean;charge?:number;vertical?:number;scan?:boolean;entryHeat?:number;
};

export const WINCH_GRIP=1.51,WINCH_ANCHOR=.64,WINCH_CLEARANCE=2.35,WINCH_HOVER=16;
export const WINCH_LINE=WINCH_HOVER+WINCH_ANCHOR-WINCH_GRIP;
export type RecallPhase='relocate'|'launch'|'inbound'|'hover'|'lower'|'hoist'|'stow'|'abort'|'returning'|'park';
export type RecallVisual={
  phase:RecallPhase;altitude:number;speed:number;vertical:number;
  cable:number;lift:number;progress:number;approach:number;
  drop:number;swayX:number;swayZ:number;swayVX:number;swayVZ:number;
  tension:number;angle:number;emergency:boolean;seat:number;
};

export const WELL_Z=2.19;
export function winchTravel(lift:number){
  const u=Math.max(0,Math.min(1,(lift-10.38)/(13.55-10.38)));
  return WELL_Z*u*u*(3-2*u);
}

export const ATMOSPHERE=120000;
export const MAX_BANK=1.28;
export const MAX_PITCH=1.57;
export const SKIFF_LIMIT=11500;
/** Positive bank lowers the right wing. Both renderers see the same attitude.
 * Banking is steered in real seconds, even with a compressed navigation clock. */
export function bankAngle(roll:number,c:{roll?:number;yaw:number;right:number},seconds:number){
  const stick=c.roll??0;
  const target=Math.max(-MAX_BANK,Math.min(MAX_BANK,stick*MAX_BANK+c.yaw*.21+c.right*.22));
  const result=target+(roll-target)*Math.exp(-4.4*seconds);
  return Math.abs(result)<1e-6?0:result;
}
