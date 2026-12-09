import type {WarAssaultWaveV140} from "./clanWarOpenBacklogV140";

interface QueueInput {
 plan:readonly WarAssaultWaveV140[];
 spawnedWaves:readonly Pick<WarAssaultWaveV140,"id">[];
 actors:readonly {side:"ally"|"rival";x:number;hp:number}[];
 tick:number;notBeforeTick:number;wavesIssued:number;maximumWaves:number;
}

/** A scheduled source detachment waits for an actual entrance and a free army
 * slot. It retains its original source ID, PC and scheduled turn when delayed.
 * The admission floor is persisted by the caller: loading an older battle
 * never retrospectively resurrects source waves already lost in its history. */
export function nextWarAssaultWaveV115({
 plan,spawnedWaves,actors,tick,notBeforeTick,wavesIssued,maximumWaves,
}:QueueInput):WarAssaultWaveV140|null{
 if(!Number.isSafeInteger(tick)||!Number.isSafeInteger(notBeforeTick)||
  notBeforeTick<1||notBeforeTick>tick||wavesIssued>=maximumWaves)return null;
 const alive=actors.filter(actor=>actor.hp>0);
 if(alive.filter(actor=>actor.side==="rival").length>=7||
  alive.some(actor=>actor.x>=95))return null;
 const issued=new Set(spawnedWaves.map(wave=>wave.id));
 return [...plan].sort((a,b)=>a.turn-b.turn||a.id.localeCompare(b.id))
  .find(wave=>wave.turn>=notBeforeTick&&wave.turn<=tick&&!issued.has(wave.id))??null;
}
