import tuning from './data/exoRelief.json';
import exoIdentityData from './data/exoIdentity.json';

const {province:provinces,stream:waters}=exoIdentityData;

/** Large forms of the distant worlds: ranges, stepped cliffs, gorges with a flat floor, stone
 * needles and craters. A slow mask keeps plains between them, where camps and hamlets settle. */
export function spatialHash(x:number,y:number,z:number,seed:number){
  let h=seed^Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791);
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return ((h^(h>>>16))>>>0)/4294967296;
}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const smooth=(n:number)=>n*n*(3-2*n);
const step=(n:number,a:number,b:number)=>{const t=(n-a)/(b-a);return t<=0?0:t>=1?1:smooth(t);};

/** Value noise in -.5 to +.5. Neighbouring samples share a cell, so its eight corners are kept. */
export function octave(seed:number,scale:number){
  let pi=NaN,pj=NaN,pk=NaN,a0=0,a1=0,b0=0,b1=0,c0=0,c1=0,d0=0,d1=0;
  return (x:number,y:number,z:number)=>{
    x/=scale;y/=scale;z/=scale;
    const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
    if(i!==pi||j!==pj||k!==pk){
      pi=i;pj=j;pk=k;
      a0=spatialHash(i,j,k,seed);a1=spatialHash(i+1,j,k,seed);
      b0=spatialHash(i,j+1,k,seed);b1=spatialHash(i+1,j+1,k,seed);
      c0=spatialHash(i,j,k+1,seed);c1=spatialHash(i+1,j,k+1,seed);
      d0=spatialHash(i,j+1,k+1,seed);d1=spatialHash(i+1,j+1,k+1,seed);
    }
    const a=smooth(x-i),b=smooth(y-j),c=smooth(z-k);
    return mix(mix(mix(a0,a1,a),mix(b0,b1,a),b),mix(mix(c0,c1,a),mix(d0,d1,a),b),c)-.5;
  };
}

type Form={at:boolean;x:number;y:number;z:number;r:number;h:number;lean:number};
/** One form at most per cell, wholly inside it: a single cell answers for any point. */
function scatter(cell:number,share:number,low:number,high:number,small:number,wide:number,seed:number,margin:number){
  let pi=NaN,pj=NaN,pk=NaN;
  const form:Form={at:false,x:0,y:0,z:0,r:0,h:0,lean:0};
  return (x:number,y:number,z:number)=>{
    const i=Math.floor(x/cell),j=Math.floor(y/cell),k=Math.floor(z/cell);
    if(i!==pi||j!==pj||k!==pk){
      pi=i;pj=j;pk=k;
      form.at=spatialHash(i,j,k,seed)<share;
      if(form.at){
        const u=spatialHash(i,j,k,seed+1),v=spatialHash(i,j,k,seed+2),w=spatialHash(i,j,k,seed+3),s=spatialHash(i,j,k,seed+4);
        form.r=mix(small,wide,s);form.h=mix(low,high,spatialHash(i,j,k,seed+5));form.lean=u;
        const room=Math.max(0,cell-2*form.r*margin),edge=form.r*margin;
        form.x=i*cell+edge+u*room;form.y=j*cell+edge+v*room;form.z=k*cell+edge+w*room;
      }
    }
    return form;
  };
}

/** Depth of a river bed at a distance counted in half widths. */
export const riverBed=(s:number)=>{const d=Math.abs(s);return d<waters.bank?waters.depth*(1-step(d,.55,waters.bank)):0;};

type Biome=keyof typeof tuning.biomes;
/** What one world changes to the forms of its biome: factors, and a river when it has one. */
export type Character={relief?:Partial<Record<'peaks'|'cliffs'|'gorges'|'spires'|'needle'|'craters'|'strata',number>>;stream?:{width:number}};
function shaped(t:(typeof tuning.biomes)[Biome],own:Character['relief']={}){
  const f=(k:keyof NonNullable<Character['relief']>)=>own[k]??1,[share,low,high,small,wide]=t.spires;
  return {peaks:t.peaks*f('peaks'),strata:[t.strata[0]*f('strata'),t.strata[1]],cliffs:[t.cliffs[0],t.cliffs[1]*f('cliffs')],
    gorges:[t.gorges[0]*Math.min(1.6,f('gorges')),t.gorges[1]*Math.sqrt(f('gorges')),t.gorges[2]*Math.sqrt(f('gorges'))],
    spires:[Math.min(.8,share*f('spires')),low*f('needle'),high*f('needle'),small,wide],craters:[Math.min(.7,t.craters[0]*f('craters')),...t.craters.slice(1)]};
}
/** Height added to the rolling ground, in metres. `wild` says how broken the country is, 0 to 1. */
export function makeRelief(biome:string,seed:number,own?:Character){
  const t=shaped(tuning.biomes[(biome in tuning.biomes?biome:'ruins') as Biome],own?.relief);
  const [levels,rise]=t.cliffs,[deep,bed,wall]=t.gorges,[needles,...needle]=t.spires,[bowls,pit,...bowl]=t.craters;
  const country=octave(seed+11,tuning.wild.scale),crest=octave(seed+12,tuning.peaks.scale),rib=octave(seed+13,tuning.peaks.detail);
  const shelf=octave(seed+14,tuning.cliffs.scale),bend=octave(seed+15,tuning.gorges.bend),river=octave(seed+16,tuning.gorges.scale);
  const needleAt=scatter(tuning.spires.cell,needles,needle[0],needle[1],needle[2],needle[3],seed+20,1.7);
  const craterAt=scatter(tuning.craters.cell,bowls,pit*.6,pit*1.2,bowl[0],bowl[1],seed+30,1.6);
  const {from,to}=tuning.wild,{edge}=tuning.cliffs,{sharp}=tuning.peaks;
  const wild=(x:number,y:number,z:number)=>step(country(x,y,z),from,to);
  const fold=octave(seed+17,tuning.strata.bend),[band,firm]=t.strata,{from:low,to:high}=tuning.strata;
  const course=octave(seed+18,waters.scale),reach=octave(seed+19,waters.bend),width=own?.stream?.width??0;
  /** Signed distance to the middle of the river, in half widths. Large where there is none. */
  const stream=(x:number,y:number,z:number)=>{
    if(!width)return 9;
    // It keeps to the low country and dries at the foot of the ranges.
    const v=(course(x,y,z)+waters.sway*reach(x,y,z))/(width*Math.max(.02,1-1.5*wild(x,y,z)));
    return v>9?9:v<-9?-9:v;
  };
  const area=octave(seed+21,provinces.scale),{edges:[west,east],blend}=provinces;
  /** Which of the three provinces: 0, 1 or 2, with a short passage from one to the next. */
  const province=(x:number,y:number,z:number)=>{const v=area(x,y,z);return step(v,west-blend,west+blend)+step(v,east-blend,east+blend);};
  /** `ground` is the rolling country under it all. Beds of hard rock break every slope into ledges. */
  function height(x:number,y:number,z:number,ground=0){
    let h=ground;
    const open=wild(x,y,z);
    // Gorges cross the plains too: a way in, and shelter from the wind.
    const line=Math.abs(river(x,y,z)+.05*bend(x,y,z));
    const cut=1-step(line,bed,wall);
    if(open>0){
      // Folded noise gives crests; ribs run down from them and fade towards the foot.
      const ridge=1-Math.min(1,2.6*Math.abs(crest(x,y,z))),r=Math.pow(ridge,sharp);
      h+=t.peaks*open*r*(.8+.5*(1-3*Math.abs(rib(x,y,z)))*r);
      // Benches: long flat treads, short and nearly vertical risers.
      const v=(shelf(x,y,z)+.5)*levels*1.35,n=Math.floor(v);
      h+=open*rise*(n+step(v-n,.5-edge*levels,.5+edge*levels));
      const s=needleAt(x,y,z);
      if(s.at){
        const d=Math.hypot(x-s.x,y-s.y,z-s.z)/s.r;
        if(d<1.7)h+=open*s.h*(.86*(1-step(d,.5,1))+.14*(1-step(d,.8,1.7)));
      }
    }
    if(bowls){
      const c=craterAt(x,y,z);
      if(c.at){
        const d=Math.hypot(x-c.x,y-c.y,z-c.z)/c.r;
        if(d<1.6)h+=c.h*(d<1?-.75+1.2*step(d,.45,1):.45*(1-step(d,1,1.6)));
      }
    }
    h-=deep*cut;
    if(width){const s=Math.abs(stream(x,y,z));if(s<waters.bank)h-=waters.depth*(1-step(s,.55,waters.bank));}
    const keep=firm*Math.max(open,cut);
    if(keep<=0)return h;
    const v=h/band+1.3*fold(x,y,z),n=Math.floor(v);
    return h+keep*band*(n+step(v-n,low,high)-v);
  }
  return {height,wild,stream,province};
}
