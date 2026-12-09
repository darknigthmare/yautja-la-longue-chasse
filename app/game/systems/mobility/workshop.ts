import { mobilityStats, type MobilityModule } from './catalogue.ts';
import { mobilityServiceQuote, type MobilityLedger } from './ledger.ts';
import { ownedChassisV21 } from './chassisV21';

/** Informational preview only. The campaign transaction still recomputes the quote. */
export function mobilityUpgradePreview(state: MobilityLedger, id:string, module:MobilityModule,chassisIdV21?:string) {
  if (state.recoveryDebt>0) return null;
  const owned=ownedChassisV21(state,id,chassisIdV21);
  const cost=mobilityServiceQuote(state,id,'upgrade',module,chassisIdV21);
  if (!owned || cost===null) return null;
  const current=mobilityStats(id,owned.upgrades,owned.condition,0);
  const next=mobilityStats(id,{...owned.upgrades,[module]:owned.upgrades[module]+1},owned.condition,0);
  return {cost,level:owned.upgrades[module]+1,condition:owned.condition,current,next};
}

export const MOBILITY_STAT_LABELS = [
  {key:'speed',label:'Vitesse',unit:'u/s',decimals:1},
  {key:'acceleration',label:'Accélération',unit:'u/s²',decimals:1},
  {key:'turn',label:'Rotation',unit:'rad/s',decimals:2},
  {key:'collisionResistance',label:'Résistance aux chocs',unit:'%',decimals:0,scale:100},
  {key:'capacity',label:'Charge utile',unit:'kg',decimals:0},
  {key:'cooling',label:'Refroidissement',unit:'points/s',decimals:1},
  {key:'energyUse',label:'Consommation',unit:'points/s',decimals:3},
] as const;

/** Forges V1 — targets are upgrade plans, not hidden full-kit purchases.
 * Each press buys exactly ONE module through the original mobility ledger.
 * Any faction/non-pilotable model remains subject to existing ownership rules.
 */
export const MOBILITY_BUILD_PLANS_V1 = [
  { id: 'scout', label: 'Éclaireur', target: { drive: 2, armor: 0, cargo: 0, cooling: 1 }, priority: ['drive','cooling','armor','cargo'] },
  { id: 'convoy', label: 'Convoi', target: { drive: 1, armor: 1, cargo: 2, cooling: 0 }, priority: ['cargo','armor','drive','cooling'] },
  { id: 'bastion', label: 'Rempart', target: { drive: 0, armor: 3, cargo: 0, cooling: 1 }, priority: ['armor','cooling','cargo','drive'] },
  { id: 'volcanic', label: 'Chaleur extrême', target: { drive: 1, armor: 1, cargo: 0, cooling: 3 }, priority: ['cooling','armor','drive','cargo'] },
] as const;

/** Non-mutating quote of the NEXT real upgrade; never claims a preset installed. */
export function mobilityBuildNextV1(state: MobilityLedger, modelId: string, planId: string,chassisIdV21?:string) {
  const owned = ownedChassisV21(state,modelId,chassisIdV21);
  const plan = MOBILITY_BUILD_PLANS_V1.find(item => item.id === planId);
  if (!owned || !plan) return null;
  for (const module of plan.priority) {
    if (owned.upgrades[module] >= plan.target[module]) continue;
    const cost = mobilityServiceQuote(state, modelId, 'upgrade', module,chassisIdV21);
    if (cost === null) return { plan, next: null, blocked: true };
    return { plan, next: { module, cost }, blocked: false };
  }
  return { plan, next: null, blocked: false };
}
