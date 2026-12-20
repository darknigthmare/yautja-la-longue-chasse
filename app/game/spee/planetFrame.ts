/** Global flight is geodetic. Three uses a floating tangent frame at lat/lon.
 * Positive X east, Y up, Z south. Heights in metres MSL, degrees on WGS84.
 * Heading clockwise from north, pitch positive up, both radians. */
export type PlanetFrame={
  lat:number;lon:number;heading:number;pitch:number;
  altitude:number;agl:number;jd:number;speed:number;dt:number;
  thermal:boolean;onFoot:boolean;third:boolean;
  ship:{lat:number;lon:number;heading:number}|null;
  cloak:boolean;time:number;
  recall?:RecallVisual;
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
