/** Original-game garage paints for a REAL owned mobility row. No model is
 * granted, no 1:1 vehicle art claimed and no terrain/combat stats affected. */
export const VEHICLE_LIVERY_COST_V20 = 18 as const;
export type VehicleLiveryZoneV20 = "body" | "trim" | "signal";
export type VehicleLiveryV20 = Readonly<Record<VehicleLiveryZoneV20, string | null>>;
export const VEHICLE_LIVERY_ZONES_V20 = ["body", "trim", "signal"] as const;
export const DEFAULT_VEHICLE_LIVERY_V20: VehicleLiveryV20 = Object.freeze({
  body: null, trim: null, signal: null,
});
export const VEHICLE_LIVERY_PRESETS_V20: readonly {
  id:string; label:string; paint:VehicleLiveryV20;
}[] = [
  {id:"original",label:"Peinture d'origine",paint:DEFAULT_VEHICLE_LIVERY_V20},
  {id:"cinder",label:"Cendres du clan",paint:{body:"#5B514B",trim:"#A37751",signal:"#D8A76F"}},
  {id:"forest",label:"Traque forestière",paint:{body:"#4D6658",trim:"#91785F",signal:"#93C6B4"}},
  {id:"night",label:"Piste nocturne",paint:{body:"#354752",trim:"#777E88",signal:"#69B9D2"}},
  {id:"sand",label:"Dunes anciennes",paint:{body:"#B49A70",trim:"#725847",signal:"#E0BC73"}},
  {id:"ice",label:"Givre de Nivalis",paint:{body:"#809BA6",trim:"#485B68",signal:"#B2DBE6"}},
] as const;

const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v)&&
  (Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const hex=(v:unknown):v is string=>typeof v==="string"&&/^#[a-f0-9]{6}$/i.test(v);

/** A forged/malformed paint is rejected, not silently mapped to free default. */
export function normalizeVehicleLiveryV20(raw:unknown):VehicleLiveryV20|null {
  if(!plain(raw)||Object.keys(raw).length!==3||
      !VEHICLE_LIVERY_ZONES_V20.every(zone=>Object.hasOwn(raw,zone)&&
        (raw[zone]===null||hex(raw[zone]))))return null;
  return {body:typeof raw.body==="string"?raw.body.toLowerCase():null,
    trim:typeof raw.trim==="string"?raw.trim.toLowerCase():null,
    signal:typeof raw.signal==="string"?raw.signal.toLowerCase():null};
}
export function vehicleLiveryMatchesV20(a:VehicleLiveryV20,b:VehicleLiveryV20):boolean {
  return VEHICLE_LIVERY_ZONES_V20.every(zone=>
    (a[zone]?.toLowerCase()??null)===(b[zone]?.toLowerCase()??null));
}
export function vehicleLiveryForV20(record:{liveryV20?:VehicleLiveryV20}|null|undefined):VehicleLiveryV20 {
  return record?.liveryV20??DEFAULT_VEHICLE_LIVERY_V20;
}
