import type {EarthFieldContract,EarthFieldView} from '../systems/earthFieldContracts';
import {
  earthHuntCueKindV208,earthHuntCue,type EarthHuntAction,type EarthFieldHunt,type EarthFieldHuntView,
} from '../systems/earthFieldHunts';
import {surfaceHeight} from './planetSurface';
import {inverseGeo} from './planetGeodesy';
import {reaction} from './earthTempo';
import {dutyPoint,type Chart} from './earthTraverse';
import type {PlanetFlight} from './planetFlight';

/** See TERRE_FICHES_MISSIONS_20261122, 01B, 13B, 17A. A hidden approach
 * outside a duel stays possible. The challenge itself is fought in the open. */
export function openChallenge(c:EarthFieldContract){
  return ['T-CT-01B','T-CT-13B','T-CT-17A'].includes(c.hunt?.sourceId??'');
}
export function jammer(c:EarthFieldContract,v:EarthFieldView){
  // The breached district in Norilsk and immersion during the final roll.
  return c.id==='T-CT-19A'&&v.x>=9&&v.x<=12||c.hunt?.sourceId==='T-CT-04B'&&v.x>=7;
}
const ease=(t:number)=>t*t*(3-2*t);
export function late(h:EarthFieldHuntView):EarthHuntAction{
  // On a miss, the native reducer takes away the opening or resolves the
  // incoming blow. Time alone cannot cause a successful strike or a decision.
  return h.opening?'dodge':'strike';
}
export const cueLabel={charge:'Charge',guard:'Garde',danger:'Danger',escape:'Fuite'};

function movement(hunt:EarthFieldHunt,h:EarthFieldHuntView,seconds:number){
  const limit=reaction(h),t=limit?Math.min(1,seconds/limit):0;
  const cue=earthHuntCueKindV208(hunt,h);
  const warning=h.phase==='duel'&&!h.opening;
  const side=h.exchange%2===0?1:-1;
  const front=warning?ease(Math.min(1,t*3)):0;
  const back=warning?ease(Math.max(0,t*3-2)):0;
  const factor=front*(1-back);
  const extension=cue==='escape'?2.15:cue==='charge'?1.5:cue==='danger'?1.02:.38;
  const range=1.48+extension*factor;
  const crossing=side*factor*(cue==='guard'?.52:cue==='danger'?.7:.28);
  return {cue,t,limit,warning,side,along:range,right:crossing,attack:warning&&cue!=='escape'?back:0};
}

/** One and the same WGS84 position for the mesh, distance ribbon and melee gate. */
export function duelContact(chart:Chart,c:EarthFieldContract,v:EarthFieldView,seconds:number){
  const h=v.hunt,hunt=c.hunt;
  if(!hunt||!h)return;
  const pose=movement(hunt,h,seconds);
  const at=dutyPoint(chart,c.goals.at(-1)!.at,pose.along,pose.right);
  return {...pose,at,h,hunt,line:pose.limit?earthHuntCue(hunt,h):h.lastEvent};
}
export function reachContact(g:Chart,c:EarthFieldContract,v:EarthFieldView,seconds:number,s:PlanetFlight){
  const pose=duelContact(g,c,v,seconds);
  if(!pose)return;
  const {at}=pose;
  const {metres,heading}=inverseGeo(s,at);
  const vertical=surfaceHeight(at.lat,at.lon)-s.altitude;
  const range=Math.hypot(metres,vertical);
  const off=Math.atan2(Math.sin(heading-s.heading),Math.cos(heading-s.heading));
  return {...pose,off,range};
}
export function meleeBlock(p:NonNullable<ReturnType<typeof reachContact>>,act:EarthHuntAction){
  const {range,off,h,hunt}=p;
  if(h.phase==='decision'&&act==='spare')return '';
  const net=hunt.captureMethod==='net';
  const narrow=act==='strike'||act==='parry'||act==='pursue'||act==='feint'||act==='finish';
  const reach=act==='dodge'?6:act==='pursue'?5.4:act==='strike'&&net?6.5:act==='parry'||act==='feint'?4:2.55;
  if(range>reach)return 'Approchez à '+reach.toLocaleString('fr-FR')+' m.';
  if(narrow&&Math.abs(off)>1.24&&range>.65)return off<0?'Pivotez à gauche.':'Pivotez à droite.';
  return '';
}
