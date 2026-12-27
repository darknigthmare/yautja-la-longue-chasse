// The satellite and vector loaders share their network/decode slots. A
// blocked provider must not starve the other, including on slow connections.
type Layer='photo'|'streets';
type Outcome='ok'|'failed'|'cancelled';
const lane=()=>({busy:0,due:0,failures:0,cooldown:0});

export class EarthBudget {
  private photo=lane();
  private streets=lane();
  private low=false;
  private running=0;
  private peak=0;
  private suspended=false;

  quality(eco:boolean){this.low=eco;}
  pause(paused:boolean){this.suspended=paused;}
  get offline(){return typeof navigator!=='undefined'&&navigator.onLine===false;}
  get limited(){
    const nav=globalThis.navigator as Navigator & {deviceMemory?:number;connection?:{saveData?:boolean;effectiveType?:string}};
    return this.low||!!nav?.connection?.saveData||(nav?.deviceMemory??8)<=4||
      ['slow-2g','2g','3g'].includes(nav?.connection?.effectiveType??'');
  }
  get metrics(){return {active:this.running,peak:this.peak,limit:this.limited?2:3,offline:this.offline};}

  take(layer:Layer,time:number){
    const l=this[layer];
    if(this.offline||this.suspended||globalThis.document?.hidden||time<l.due||time<l.cooldown)return;
    const slow=this.limited;
    if(this.running>=(slow?2:3)||l.busy>=(slow||l.failures>=3?1:2))return;
    l.due=time+(layer==='photo'?slow?240:95:slow?400:220);
    l.busy++;this.running++;
    this.peak=Math.max(this.peak,this.running);
    let done=false;
    return (outcome:Outcome,now:number)=>{
      if(done)return;
      done=true;l.busy--;this.running--;
      if(outcome==='ok'){l.failures=0;l.cooldown=0;}
      if(outcome==='failed'&&++l.failures>=3)
        l.cooldown=now+Math.min(120000,10000*2**Math.min(4,l.failures-3));
    };
  }
}
export type ReleaseMapSlot=NonNullable<ReturnType<EarthBudget['take']>>;
export const earthBudget=new EarthBudget();
