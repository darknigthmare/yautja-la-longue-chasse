/** Global flight is geodetic. Three uses a floating tangent frame at lat/lon.
 * Positive X east, Y up, Z south. Heights in metres MSL, degrees on WGS84.
 * Heading clockwise from north, pitch positive up, both radians. */
export type PlanetFrame={
  lat:number;lon:number;heading:number;pitch:number;
  altitude:number;agl:number;jd:number;speed:number;dt:number;
  thermal:boolean;onFoot:boolean;third:boolean;
  ship:{lat:number;lon:number;heading:number}|null;
  cloak:boolean;time:number;
  mask?:boolean;charge?:number;vertical?:number;scan?:boolean;entryHeat?:number;
};
