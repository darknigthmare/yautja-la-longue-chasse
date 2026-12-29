import type {HerdBody,Step} from './EarthHerd.ts';
import {measured} from './regionalMeasures.ts';
import {mammals,type RegionalKind} from './regionalSpecies.ts';

const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(x,hi));
const {sin,cos,PI}=Math;
export type Motion={
  time:number;cycle:number;graze:number;alert:number;run:number;stalk:number;display:number;seen:boolean;
};
type Floor=(x:number,z:number)=>number;

/** Compute the foot targets in the local, unscaled frame. The right pair
 * of legs is on positive X after the skin's half turn. The two hind feet
 * of macropods land together, with the body in free flight in between. */
export function regionalPose(kind:RegionalKind,body:HerdBody|null,p:Motion,steps:Step[],floor:Floor,
  dt:number,speed:number,scale:number,wave:number,breath:number,snooze:boolean,hunt:boolean){
  const m=measured[kind],{hip,trunk:h}=m;
  const print=mammals[kind].print;
  const bound=print==='bound',rabbit=print==='hare',elephant=print==='round';
  const heavy=elephant||kind==='hippopotame'||kind==='rhinoceros';
  const {run,alert,stalk,display}=p;
  const moving=clamp(speed*3,0,1);
  const trot=clamp((speed-1.6)/2.8,0,1)*(1-run);
  const duty=bound?.42-.18*run:heavy?.67-.17*run:.59-.36*run-.125*trot+.08*stalk;
  const reach=h*(bound?.19+.19*run:heavy?.158+.112*run:.215+.2*run);
  const freq=bound?Math.min(3.1,1.21+speed*.185):Math.min(4.5,speed*duty/(2*reach*scale));
  p.cycle=(p.cycle+dt*freq*moving)%1;
  const t=p.cycle,cycle=2*PI*t;
  const flight=clamp((t-duty)/(1-duty),0,1);
  const leap=bound?moving*4*flight*(1-flight)*h*(.136+.377*run):0;
  let front=0,rear=0;
  for(let i=0;i<4;i++){
    const hind=i%2===1,side=i<2?1:-1;
    const quarter=hind?0:.25+.2*run+.25*trot;
    const step=bound?t:rabbit?(t+(hind?0:.4))%1:(t+(i<2?.5-.39*run:0)+quarter)%1;
    const air=clamp((step-duty)/(1-duty),0,1);
    const ahead=reach*moving*(step<duty?1-2*step/duty:-cos(PI*air));
    const x=body?-body.legs[i].hip.position.x:Math.abs(hip[0])*side;
    const z=body?body.legs[i].z:hip[hind?4:2];
    const y=floor(x,-z-ahead);
    const lift=h*sin(PI*air)*moving*(heavy?.076:bound?.139:.119+.163*run-.063*stalk);
    const contact=steps[i];
    contact.ahead=ahead;
    contact.height=y+lift+leap;
    if(hind)rear+=y*.5;else front+=y*.5;
  }
  const slope=clamp(Math.atan2(front-rear,m.span),-.39,.39);
  const bob=moving*(heavy?.012*cos(2*cycle):bound?-.04*cos(cycle):.019*cos(2*cycle)+run*.047*cos(cycle));
  const bow=bound?.36*p.graze+.23*run:0;
  const tilt=slope-bow+.014*display;
  const rise=(bound?rear:(front+rear)*.5)+leap+h*(.0075*breath+bob+.026*display-
    (snooze?.036:0)-(hunt?.091*stalk:0));
  const browse=kind==='girafe'||kind==='kinkajou'||kind.startsWith('maki-');
  const graze=clamp(p.graze*(bound?.21:elephant?.035:browse?.11:heavy?.81:.94),0,1);
  return {rise,tilt,graze,run,wave,steps,bound:bound?moving:undefined,
    neck:(heavy?.093:.219)*alert+.286*display-.199*run+.022*breath-.218*stalk,
    head:(heavy?.085:.282)*alert+.331*display-.122*run+.026*sin(wave*1.71)};
}
