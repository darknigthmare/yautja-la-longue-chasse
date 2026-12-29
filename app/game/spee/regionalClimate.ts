import type {ExoWeather,Fall} from './exoWeather';
import {byRegion,towns,outerM,type RegionId,type Town} from './regionalLand';
import {districtAt} from './regionalRelief';
import {stations} from './regionalStations';

type Band={ground:number;air:number;cover:number;fog:number;wet:number;fall:number;type:Fall};
const bands:Record<RegionId,Band>={
  'cold-crown':{ground:0xc2dfef,air:0x65bcff,cover:.47,fog:.34,wet:.19,fall:.32,type:'snow'},
  'storm-chain':{ground:0x566879,air:0x829cc6,cover:.79,fog:.46,wet:.85,fall:.32,type:'rain'},
  'ash-marches':{ground:0x7d4834,air:0xf59966,cover:.22,fog:.22,wet:0,fall:.19,type:'ash'},
  'glass-desert':{ground:0xd19a5e,air:0xffbb75,cover:.09,fog:.08,wet:0,fall:.11,type:'sand'},
  'first-city-ruins':{ground:0x998365,air:0xe9bc89,cover:.28,fog:.23,wet:0,fall:.03,type:'ash'},
  'forbidden-reserve':{ground:0x60456b,air:0xbe8bdd,cover:.41,fog:.42,wet:.45,fall:.12,type:'spore'},
  'leviathan-coast':{ground:0x46656c,air:0x56b0dc,cover:.45,fog:.33,wet:.71,fall:.05,type:'rain'},
  'luminous-marshes':{ground:0x346655,air:0x65cec5,cover:.56,fog:.49,wet:.95,fall:.122,type:'spore'},
  'pillar-jungle':{ground:0x414832,air:0x85d7aa,cover:.51,fog:.44,wet:.61,fall:.136,type:'rain'},
  'thermal-caves':{ground:0x834c3a,air:0xff976c,cover:.43,fog:.48,wet:.45,fall:.076,type:'ash'},
};
const smooth=(n:number)=>{
  const t=Math.max(0,Math.min(1,n));
  return t*t*(3-2*t);
};
const linear=(c:number)=>((c/255+.055)/1.055)**2.4;
const channel=(color:number,i:number)=>color>>(i*8)&255;
function pigment(t:Town){
  const b=bands[t.id],s=parseInt(t.r.groundColor.slice(1),16);
  const component=(i:number)=>.862*linear(channel(b.ground,i))+.138*linear(channel(s,i));
  return {...b,r:component(2),g:component(1),b:component(0)};
}
const colours=new Map([...byRegion.values()].map(t=>[t,pigment(t)]));

/** The V68 exit continues beyond the V231 sheet. Each V232 station also
 * belongs to its authored district, including inside the outer city walls.
 * Between these landmarks the nearest gates own the watershed. */
const pitch=16,key=(x:number,z:number)=>x*512+z;
const posts=new Map<number,typeof stations>();
for(const s of stations){
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
    const code=key(Math.floor(s.at.x/pitch)+i,Math.floor(s.at.z/pitch)+j);
    const list=posts.get(code);
    if(list)list.push(s);
    else posts.set(code,[s]);
  }
}
function at(i:number,j:number){
  const x=i*pitch,z=j*pitch,d=Math.hypot(x,z);
  if(d<155||d>outerM+112)return null;
  let land=districtAt(x,z),weight=land?smooth((d-427)/204):0;
  let best=174;
  for(const t of towns){
    const u=t.axis(x,z),v=t.side(x,z);
    const off=Math.max(-u,u-t.length-206,-v-52,v-38);
    if(off<best){best=off;land=t;weight=Math.max(weight,1-smooth((off-39)/127));}
  }
  let near=78;
  const list=posts.get(key(i,j));
  if(list)for(const p of list){
    const dist=Math.hypot(x-p.at.x,z-p.at.z);
    if(dist>=near)continue;
    near=dist;
    const strength=1-smooth((near-28)/50);
    if(strength>.24||!land)land=byRegion.get(p.site.region);
    weight=Math.max(weight,strength);
  }
  weight*=1-smooth((d-outerM+138)/222);
  return land&&weight>0?{land,weight,shade:colours.get(land)!}:null;
}
type Knot=NonNullable<ReturnType<typeof at>>;
const memo=new Map<number,Knot|null>();
function knot(i:number,j:number){
  const code=key(i,j),entry=memo.get(code);
  if(entry!==undefined)return entry;
  const made=at(i,j);
  memo.set(code,made);
  return made;
}
/** Four static samples per vertex, shared by the distant disc and the
 * walkable mesh. The memory bound is the area of the country, not time. */
type RGB={r:number;g:number;b:number};
function mix(c:RGB,n:Knot|null,t:number){
  if(!n)return 0;
  const a=n.weight*t;
  c.r+=n.shade.r*a;c.g+=n.shade.g*a;c.b+=n.shade.b*a;
  return a;
}
export function tintCountry(x:number,z:number,color:RGB,noise:number){
  const i=Math.floor(x/pitch),j=Math.floor(z/pitch),a=x/pitch-i,b=z/pitch-j;
  const r=color.r,g=color.g,blue=color.b;
  color.r=color.g=color.b=0;
  const weight=mix(color,knot(i,j),(1-a)*(1-b))+mix(color,knot(i+1,j),a*(1-b))
    +mix(color,knot(i,j+1),(1-a)*b)+mix(color,knot(i+1,j+1),a*b);
  const base=1-.96*weight,grit=.96*(.884+.232*noise);
  color.r=color.r*grit+r*base;color.g=color.g*grit+g*base;color.b=color.b*grit+blue*base;
}
const plus=(a:number,b:number,t:number)=>a+(b-a)*t;
const blend=(a:number,b:number,w:number)=>{
  const c=(i:number)=>Math.round(plus(channel(a,i),channel(b,i),w));
  return c(2)<<16|c(1)<<8|c(0);
};
export function localAir(x:number,z:number,w:ExoWeather,time:number){
  if(Math.abs(x)>outerM+100||Math.abs(z)>outerM+100)return w;
  const i=Math.floor(x/pitch),j=Math.floor(z/pitch),a=x/pitch-i,b=z/pitch-j;
  const originalCover=w.cover,originalFog=w.fog;
  const map=new Map<Knot['shade'],number>();
  const part=(n:Knot|null,t:number)=>{
    if(n)map.set(n.shade,(map.get(n.shade)??0)+n.weight*t);
  };
  part(knot(i,j),(1-a)*(1-b));part(knot(i+1,j),a*(1-b));
  part(knot(i,j+1),(1-a)*b);part(knot(i+1,j+1),a*b);
  let largest=.0001,sky=0,sum=0;
  for(const [band,p] of map){
    sky=blend(sky,band.air,p/(sum+p));sum+=p;
    w.cover+=p*band.cover;w.wet+=p*band.wet;w.fog+=p*band.fog;
    if(p>largest){largest=p;w.falling=band.type;}
  }
  if(!sum)return w;
  w.cover-=sum*originalCover;w.fog-=sum*originalFog;
  const cloud=.71+.29*Math.sin(time*.057+x*.006+z*.007);
  for(const [band,p] of map){
    if(w.falling===band.type)w.fall+=band.fall*p*cloud;
    if(band.type==='ash'||band.type==='sand')w.grit+=p*band.fall*.53*cloud;
    if(band.type==='snow')w.snow=(w.snow??0)+p;
  }
  w.slopeTint=sky;w.slopeBlend=Math.min(1,sum);
  return w;
}
export function skyHue(w:ExoWeather,base:number,h:number){
  return w.slopeTint===undefined?base:blend(base,w.slopeTint,(w.slopeBlend??0)*(1-smooth((h-24)/630)));
}
