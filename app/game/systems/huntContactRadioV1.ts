/** Contact radio for ordinary hunt actors. Original gameplay tuning, not a
 * universal Yautja sense. Discovery-of-corpses keeps its separate V112 ledger. */
export interface HuntRadioPointV1 { x:number; y:number }
export interface HuntRadioActorV1 extends HuntRadioPointV1 {
  id:string; factionId:string; alive:boolean; active:boolean; radio:boolean;
}
export interface HuntRadioObservationV1 {
  id:string; observerId:string; observedAt:number;
  position:HuntRadioPointV1; uncertainty:number;
}
export interface HuntRadioMessageV1 {
  id:string; origin:string; recipient:string; revision:1;
  /** origin is the immediate sender. The original witness stays in the
   * observation. Missing on pre-relay saves, which remain direct only. */
  relayHops?:number;
  observation:HuntRadioObservationV1; sentAt:number; dueAt:number;
  receivedAt:number|null; ackDueAt:number|null; acknowledgedAt:number|null;
}
export interface HuntContactRadioV1 {
  version:1; runId:string; sceneId:string; elapsed:number;
  messages:HuntRadioMessageV1[];
}
export interface HuntRadioAckV1 {
  messageId:string;origin:string;recipient:string;revision:1;receivedAt:number;
}
export const HUNT_CONTACT_RADIO_V1=Object.freeze({delaySeconds:.8,ackDelaySeconds:.4,radius:540,maxMessages:64,maxRelayHops:4});
export function createHuntContactRadioV1(runId:string,sceneId:string):HuntContactRadioV1 {
  return {version:1,runId,sceneId,elapsed:0,messages:[]};
}
export function cloneHuntContactRadioV1(state:HuntContactRadioV1):HuntContactRadioV1 {
  return {...state,messages:state.messages.map(m=>({...m,observation:{...m.observation,position:{...m.observation.position}}}))};
}
const finite=(n:unknown):n is number=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=1e9;
const identifier=(v:unknown):v is string=>typeof v==="string"&&v.length>0&&v.length<=512;
const point=(p:unknown):p is HuntRadioPointV1=>!!p&&typeof p==="object"&&
  Object.keys(p).sort().join()==="x,y"&&["x","y"].every(k=>typeof (p as Record<string,unknown>)[k]==="number"&&
    Number.isFinite((p as Record<string,number>)[k])&&Math.abs((p as Record<string,number>)[k])<=1e6);
function linked(actors:readonly HuntRadioActorV1[],origin:string,recipient:string):boolean {
  return connected(actors.find(a=>a.id===origin),actors.find(a=>a.id===recipient));
}
function connected(source:HuntRadioActorV1|undefined,target:HuntRadioActorV1|undefined):boolean {
  return !!source&&!!target&&source.id!==target.id&&source.alive&&source.active&&source.radio&&
    target.alive&&target.active&&target.radio&&source.factionId===target.factionId&&
    Math.hypot(source.x-target.x,source.y-target.y)<=HUNT_CONTACT_RADIO_V1.radius;
}
function sameObservation(a:HuntRadioObservationV1,b:HuntRadioObservationV1):boolean {
  return a.id===b.id&&a.observerId===b.observerId&&a.observedAt===b.observedAt&&
    a.uncertainty===b.uncertainty&&a.position.x===b.position.x&&a.position.y===b.position.y;
}
/** Only the first live delivery can forward. Each subsequent link has its
 * own sender, preparation and acknowledgement. A checkpoint already carrying
 * a receipt cannot originate a second wave. */
function forwardReceipt(state:HuntContactRadioV1,receipt:HuntRadioMessageV1,actors:readonly HuntRadioActorV1[]):void {
  const {observation,recipient:origin,relayHops}=receipt;
  if(relayHops===undefined||relayHops>=HUNT_CONTACT_RADIO_V1.maxRelayHops||
    state.messages.length>=HUNT_CONTACT_RADIO_V1.maxMessages)return;
  const source=actors.find(a=>a.id===origin);
  for(const target of actors){
    const recipient=target.id;
    if(state.messages.length>=HUNT_CONTACT_RADIO_V1.maxMessages)break;
    const id=observation.id+":"+recipient;
    if(recipient===observation.observerId||!identifier(recipient)||!identifier(id)||
      !connected(source,target)||state.messages.some(m=>m.id===id))continue;
    state.messages.push({id,origin,recipient,revision:1,relayHops:relayHops+1,
      observation:{...observation,position:{...observation.position}},sentAt:state.elapsed,
      dueAt:state.elapsed+HUNT_CONTACT_RADIO_V1.delaySeconds,
      receivedAt:null,ackDueAt:null,acknowledgedAt:null});
  }
}
/** Snapshot an observed point once. Duplicate coordination/retry IDs do not
 * create fresh evidence, improve precision or reset the receiver's search. */
export function queueHuntContactRadioV1(state:HuntContactRadioV1,observation:HuntRadioObservationV1,
  recipientIds:readonly string[],actors:readonly HuntRadioActorV1[]):HuntContactRadioV1 {
  if(!identifier(observation.id)||!identifier(observation.observerId)||!finite(observation.observedAt)||
    observation.observedAt>state.elapsed||!point(observation.position)||!finite(observation.uncertainty))return state;
  const first=state.messages.find(m=>m.observation.id===observation.id);
  if(first&&!sameObservation(first.observation,observation))return state;
  const next=cloneHuntContactRadioV1(state);
  for(const recipient of [...new Set(recipientIds)]){
    const id=observation.id+":"+recipient;
    if(!identifier(id)||!identifier(recipient)||next.messages.length>=HUNT_CONTACT_RADIO_V1.maxMessages||next.messages.some(m=>m.id===id)||
      !linked(actors,observation.observerId,recipient))continue;
    next.messages.push({id,origin:observation.observerId,recipient,revision:1,relayHops:0,
      observation:{...observation,position:{...observation.position}},sentAt:state.elapsed,
      dueAt:state.elapsed+HUNT_CONTACT_RADIO_V1.delaySeconds,
      receivedAt:null,ackDueAt:null,acknowledgedAt:null});
  }
  return next;
}
export function acknowledgeHuntContactRadioV1(state:HuntContactRadioV1,ack:HuntRadioAckV1):HuntContactRadioV1 {
  const index=state.messages.findIndex(m=>m.id===ack.messageId&&m.origin===ack.origin&&
    m.recipient===ack.recipient&&m.revision===ack.revision&&m.receivedAt===ack.receivedAt&&
    m.receivedAt!==null&&m.ackDueAt!==null&&m.ackDueAt<=state.elapsed+1e-9&&m.acknowledgedAt===null);
  if(index<0)return state;
  const next=cloneHuntContactRadioV1(state);next.messages[index].acknowledgedAt=state.elapsed;return next;
}
/** Actual endpoints must remain equipped/available/in local range for the full
 * preparation delay. An interruption restarts that delay with the same ID.
 * A received report survives either endpoint's later death or departure. */
export function stepHuntContactRadioV1(previous:HuntContactRadioV1,now:number,
  actors:readonly HuntRadioActorV1[]):{state:HuntContactRadioV1;deliveries:HuntRadioMessageV1[]} {
  if(!finite(now)||now<previous.elapsed)return {state:previous,deliveries:[]};
  const state=cloneHuntContactRadioV1(previous);state.elapsed=now;
  const deliveries:HuntRadioMessageV1[]=[];
  for(let index=0;index<state.messages.length;index++){
    const m=state.messages[index];
    if(m.receivedAt!==null)continue;
    if(!linked(actors,m.origin,m.recipient)){
      m.dueAt=now+HUNT_CONTACT_RADIO_V1.delaySeconds;continue;
    }
    if(now+1e-9<m.dueAt)continue;
    m.receivedAt=now;m.ackDueAt=now+HUNT_CONTACT_RADIO_V1.ackDelaySeconds;
    deliveries.push({...m,observation:{...m.observation,position:{...m.observation.position}}});
  }
  for(const receipt of deliveries)forwardReceipt(state,receipt,actors);
  for(const m of state.messages){
    if(m.receivedAt===null||m.acknowledgedAt!==null||m.ackDueAt===null)continue;
    if(!linked(actors,m.recipient,m.origin)){m.ackDueAt=now+HUNT_CONTACT_RADIO_V1.ackDelaySeconds;continue;}
    // This loop owns the exact receipt and a detached state. Replacing the
    // array here would lose subsequent interrupted return links in this tick.
    if(now+1e-9>=m.ackDueAt)m.acknowledgedAt=now;
  }
  return {state,deliveries};
}
/** Validate against the same run, scene and real saved actors. Legacy absence
 * starts empty. Historical received content may outlive either endpoint; only
 * pending transmission requires currently known equipped endpoints. No receipt
 * creates actors, restores equipment or delivers a second time. */
export function restoreHuntContactRadioV1(raw:unknown,runId:string,sceneId:string,
  actors:readonly HuntRadioActorV1[],elapsed:number):HuntContactRadioV1|null {
  if(!identifier(runId)||!identifier(sceneId)||!finite(elapsed))return null;
  if(raw===undefined)return {...createHuntContactRadioV1(runId,sceneId),elapsed};
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
  const s=raw as HuntContactRadioV1;
  if(Object.keys(s).sort().join()!=="elapsed,messages,runId,sceneId,version"||s.version!==1||
    s.runId!==runId||s.sceneId!==sceneId||!finite(s.elapsed)||s.elapsed>elapsed+1e-6||
    !Array.isArray(s.messages)||s.messages.length>HUNT_CONTACT_RADIO_V1.maxMessages)return null;
  const received=new Map<string,HuntRadioMessageV1>();
  const observations=new Map<string,HuntRadioObservationV1>();
  for(const m of s.messages){
    if(!m||typeof m!=="object"||Array.isArray(m)||
      Object.keys(m).sort().join()!==(m.relayHops===undefined
        ?"ackDueAt,acknowledgedAt,dueAt,id,observation,origin,receivedAt,recipient,revision,sentAt"
        :"ackDueAt,acknowledgedAt,dueAt,id,observation,origin,receivedAt,recipient,relayHops,revision,sentAt")||
      m.relayHops!==undefined&&(!Number.isInteger(m.relayHops)||m.relayHops<0||m.relayHops>HUNT_CONTACT_RADIO_V1.maxRelayHops)||
      !identifier(m.id)||!identifier(m.origin)||!identifier(m.recipient)||m.origin===m.recipient||m.revision!==1||
      received.has(m.id)||!finite(m.sentAt)||m.sentAt>s.elapsed||!finite(m.dueAt)||
      m.dueAt<m.sentAt+HUNT_CONTACT_RADIO_V1.delaySeconds-1e-6||m.dueAt>s.elapsed+HUNT_CONTACT_RADIO_V1.delaySeconds+1e-6)return null;
    const o=m.observation,source=actors.find(a=>a.id===m.origin),target=actors.find(a=>a.id===m.recipient);
    if(m.receivedAt===null&&(!source?.radio||!target?.radio||source.factionId!==target.factionId)||
      !o||typeof o!=="object"||Array.isArray(o)||
      Object.keys(o).sort().join()!=="id,observedAt,observerId,position,uncertainty"||
      !identifier(o.id)||!identifier(o.observerId)||o.observerId===m.recipient||m.id!==o.id+":"+m.recipient||
      !finite(o.observedAt)||o.observedAt>m.sentAt||!point(o.position)||!finite(o.uncertainty))return null;
    if(m.receivedAt===null){if(m.ackDueAt!==null||m.acknowledgedAt!==null)return null;}
    else if(!finite(m.receivedAt)||m.receivedAt>s.elapsed||m.receivedAt+1e-6<m.dueAt||
      !finite(m.ackDueAt)||m.ackDueAt<m.receivedAt+HUNT_CONTACT_RADIO_V1.ackDelaySeconds-1e-6||
      m.ackDueAt>s.elapsed+HUNT_CONTACT_RADIO_V1.ackDelaySeconds+1e-6||
      m.acknowledgedAt!==null&&(!finite(m.acknowledgedAt)||m.acknowledgedAt>s.elapsed||
        m.acknowledgedAt+1e-6<m.ackDueAt))return null;
    const first=observations.get(o.id);
    if(first&&!sameObservation(first,o))return null;
    if(m.relayHops){
      // A chain can only cite an earlier, complete receipt on this run. A
      // missing hop, a changed witness or a freshened time invalidates it.
      const parent=received.get(o.id+":"+m.origin);
      if(!parent||parent.recipient!==m.origin||parent.relayHops!==m.relayHops-1||
        parent.receivedAt!==m.sentAt||!sameObservation(parent.observation,o))return null;
    }else if(o.observerId!==m.origin)return null;
    received.set(m.id,m);
    observations.set(o.id,o);
  }
  return cloneHuntContactRadioV1(s);
}
