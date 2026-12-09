import type { ShipEscapeCrewDoctrineV10 } from "./shipEscapeCrewV10";

/**
 * SPACE-14 / original Yautja wrist cloaking while evacuating an enemy ship.
 * A local 100-point optical-cell budget, not free infinite invisibility.
 * The campaign's main HuntCanvas cloak and upgrades remain authoritative
 * there; the evacuation is a separate, temporary game scene.
 */
export interface ShipEscapeCloakStateV14 {
  cloakedV14: boolean;
  cloakChargeV14: number;
  cloakButtonHeldV14: boolean;
}
export interface ShipEscapeCloakFrameV14 {
  state: ShipEscapeCloakStateV14;
  event: "activated" | "deactivated" | "depleted" | null;
}

export const SHIP_ESCAPE_CLOAK_DRAIN_V14 = 14;
export const SHIP_ESCAPE_CLOAK_RECHARGE_V14 = 9;
export const SHIP_ESCAPE_CLOAK_MIN_ACTIVATION_V14 = 10;
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));

export const createShipEscapeCloakV14=(
  initialCharge=100,initialActive=false,
):ShipEscapeCloakStateV14=>{
  const charge=Number.isFinite(initialCharge)?clamp(initialCharge,0,100):0;
  return {cloakedV14:initialActive===true&&charge>0,
    cloakChargeV14:charge,cloakButtonHeldV14:false};
};

/**
 * Button edge semantics are identical for keyboard, gamepad and touch:
 * holding the button never toggles the cloak 60 times a second.
 */
export function stepShipEscapeCloakV14(
  previous:ShipEscapeCloakStateV14,
  buttonHeld:boolean,
  deltaSeconds:number,
  sprinting:boolean,
):ShipEscapeCloakFrameV14 {
  if(typeof buttonHeld!=="boolean"||typeof sprinting!=="boolean"||
      !Number.isFinite(deltaSeconds)||deltaSeconds<0||deltaSeconds>.25)
    return {state:previous,event:null};
  const dt=Math.min(.08,deltaSeconds);
  const pressed=buttonHeld&&!previous.cloakButtonHeldV14;
  let active=previous.cloakedV14;
  let charge=Number.isFinite(previous.cloakChargeV14)
    ?clamp(previous.cloakChargeV14,0,100):0;
  let event:ShipEscapeCloakFrameV14["event"]=null;
  if(pressed){
    if(active){active=false;event="deactivated";}
    else if(charge>=SHIP_ESCAPE_CLOAK_MIN_ACTIVATION_V14){
      active=true;event="activated";
    }
  }
  if(active){
    charge=clamp(charge-(SHIP_ESCAPE_CLOAK_DRAIN_V14+(sprinting?8:0))*dt,0,100);
    if(charge<=0){active=false;event="depleted";}
  }else{
    charge=clamp(charge+SHIP_ESCAPE_CLOAK_RECHARGE_V14*dt,0,100);
  }
  return {
    state:{cloakedV14:active,cloakChargeV14:charge,
      cloakButtonHeldV14:buttonHeld},
    event,
  };
}

/**
 * Relative detection/attack range, before actual sealed-bulkhead LOS.
 * Synthetics retain better thermal acquisition; Bad Blood hunters can
 * recognise optical shimmer; colonial marines mostly rely on sight.
 * Running under cloak visibly disturbs the field.
 */
export function shipEscapeCloakDetectionFactorV14(
  doctrine:ShipEscapeCrewDoctrineV10,
  cloaked:boolean,
  sprinting:boolean,
  crouching:boolean,
):number {
  if(!cloaked)return 1;
  const baseline:Readonly<Record<ShipEscapeCrewDoctrineV10,number>>={
    colonial:.34,synthetic:.69,"bad-blood":.77,generic:.43,
  };
  return clamp(baseline[doctrine]+(sprinting ? 0.28 : 0)-(crouching ? 0.08 : 0),.18,1);
}
