import { shipForId, type ShipId, type ShipRole } from "../shipCatalogue";
import type { GalaxyFlightMapLevel } from "../galaxyFlight";

/**
 * Symbolic tactical sizes, NOT astronomical scale. Fighter ≠ clan carrier.
 * Keep even mothership/fleet models below prominent planetary nodes.
 */
const SIZE_BY_ROLE: Readonly<Record<ShipRole,number>> = Object.freeze({
  "escape-pod":22,"glider":27,"fighter":32,"shuttle":33,
  "drop-ship":36,"scout":39,"recon":40,"raider":42,
  "carrier":54,"mothership":62,"fleet":69,
});
const VIEW_SCALE:Readonly<Record<GalaxyFlightMapLevel,number>>=Object.freeze({
  galaxy:.79,sector:.90,system:1,planet:1,mission:1,
});
export interface GalaxyShipScreenScaleV4 {
  role:ShipRole;
  widthPx:number;
  contactWidthPx:number;
  label:string;
}
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
export function galaxyShipScreenScaleV4(
  shipId:ShipId,
  level:GalaxyFlightMapLevel,
  zoom:number,
  viewportWidth:number,
):GalaxyShipScreenScaleV4 {
  const role=shipForId(shipId).role;
  const mobile=Number.isFinite(viewportWidth)&&viewportWidth<680;
  const factor=VIEW_SCALE[level]*(mobile?.79:1)*
    Math.sqrt(clamp(Number.isFinite(zoom)?zoom:1,1,1.75));
  const widthPx=Math.round(clamp(SIZE_BY_ROLE[role]*factor,mobile?17:20,mobile?60:75));
  return {
    role,widthPx,
    contactWidthPx:Math.round(clamp(widthPx*.76,mobile?17:20,mobile?49:61)),
    label:["mothership","carrier","fleet"].includes(role)?"Grande coque":
      role==="escape-pod"?"Capsule":"Coque tactique",
  };
}
export function auditGalaxyShipScaleV4(ids:readonly ShipId[]):string[]{
  const errors:string[]=[];
  for(const id of ids)for(const level of ["galaxy","sector","system"] as const){
    for(const width of [390,768,1440]){
      const v=galaxyShipScreenScaleV4(id,level,1.15,width);
      if(!Number.isFinite(v.widthPx)||v.widthPx<17||v.widthPx>75||
        v.contactWidthPx>61||v.contactWidthPx<17)
        errors.push(id+"@"+level+"/"+width);
    }
  }
  return errors;
}
