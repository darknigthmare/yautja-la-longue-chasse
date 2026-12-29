#!/usr/bin/env -S node --experimental-strip-types
/**
 * Random access to the unchanged Natural Earth delta streams and ETOPO5
 * gamma codes. No downloads or redrawing. Run from any directory.
 */
import {writeFileSync} from 'node:fs';
import {createWaterIndex} from '../app/game/spee/planetWater.ts';
import coast from '../app/game/spee/data/planetShore.json' with {type:'json'};
import rivers from '../app/game/spee/data/planetRivers.json' with {type:'json'};
import water from '../app/game/spee/data/planetLakes.json' with {type:'json'};
import lows from '../app/game/spee/data/etopoBasins.json' with {type:'json'};
import planet from '../app/game/spee/data/planetRelief.json' with {type:'json'};

function write(name,record){
  const file=new URL('../app/game/spee/data/'+name+'.json',import.meta.url);
  const bytes=JSON.stringify(record)+'\n';
  writeFileSync(file,bytes);
  console.log(name,bytes.length);
}
function natural(out,n){
  if(!Number.isSafeInteger(n)||n<0)throw RangeError('Entier hors plage');
  do{const c=n&127;n>>>=7;out.push(c+(n?128:0));}while(n);
}
function jumpList(data,river){
  const blob=Buffer.from(data.data,'base64');
  let offset=0;
  function integer(){
    let n=0,s=0;
    for(;;){
      const b=blob[offset++];
      n|=(b&127)<<s;
      if(!(b&128))return n;
      s+=7;
    }
  }
  function delta(){
    const n=integer();
    return n>>>1^-(n&1);
  }
  const ends=[new Set(),new Set()];
  const slices=[],records=[];
  const unit=river?1e5:1e6;
  let edges=0;
  const widths=[600,600,390,250,150,108,76,54,38,28,20];
  for(let f=0;f<(river?data.features.length:data.polygons);f++){
    const count=river?data.features[f][2]:integer();
    for(let i=0;i<count;i++){
      const n=integer();
      let x=delta(),y=delta();
      const last=[x,y];
      for(let j=1;j<n;){
        const length=Math.min(n-j,32);
        const id=records.length;
        const entry=Buffer.alloc(river?14:12);
        entry.writeInt32LE(x,0);entry.writeInt32LE(y,4);
        entry.writeUIntLE(offset,8,3);entry[11]=length;
        if(river)entry.writeUInt16LE(f,12);
        records.push(entry);
        let w=x,e=x,s=y,h=y;
        const first=[x,y];
        for(let k=0;k<length;k++){
          const dx=delta(),dy=delta();
          if(!river&&Math.abs(x)===180e6&&dx===0){
            const set=ends[Number(x>0)];
            for(const v of [y,y+dy])if(!set.delete(v))set.add(v);
          }
          x+=dx;y+=dy;
          w=Math.min(w,x);e=Math.max(e,x);s=Math.min(s,y);h=Math.max(h,y);
        }
        edges+=length;j+=length;
        // The extra 0.002° covers the shared dateline correction in both
        // directions. The bucket itself is filtered at native precision.
        const margin=river?(widths[data.features[f][1]]*.5+350)/110000+.00001:.0541;
        const rad=Math.PI/180;
        const pad=margin/Math.max(river?.05:.15,Math.cos((Math.max(-s,h)/unit+margin)*rad));
        slices.push({w:w/unit-pad,e:e/unit+pad,s:s/unit-margin,h:h/unit+margin,first,last:[x,y],id});
      }
      if(!river&&(last[0]!==x||last[1]!==y))throw Error('Anneau ouvert');
    }
  }
  if(edges!==data.segments||offset!==blob.length)throw Error('Décodage incomplet');
  const repair=new Map();
  if(!river){
    const [west,east]=ends.map(side=>[...side].sort((a,b)=>a-b));
    if(west.length!==east.length)throw Error('Bords non appariés');
    for(let i=0;i<west.length;i++){
      if(Math.abs(west[i]-east[i])>2000)throw Error('Décalage excessif à 180°');
      const mean=(west[i]+east[i])/2;
      repair.set(west[i],mean);repair.set(east[i],mean);
    }
  }
  const corrected=([x,y])=>Math.abs(x)===180e6?(repair.get(y)??y):y;
  const rows=[];
  for(let y=-90;y<90;y++){
    const stripe=slices.filter(p=>p.s<=y+1&&p.h>=y);
    const out=[];
    for(let x=-180;x<180;x++){
      const ids=[],crossings=new Set();
      let hit=false;
      for(const p of stripe){
        const overlap=(w,e)=>p.w<=e&&p.e>=w;
        if(overlap(x,x+1)||overlap(x-360,x-359)||overlap(x+360,x+361)){
          ids.push(p.id);continue;
        }
        if(river||p.e<x)continue;
        // A ray to the east crosses a whole omitted chain an odd
        // number of times iff its endpoints straddle the latitude.
        // Paired endpoints cancel. Store only the remaining switches.
        for(const z of [corrected(p.first),corrected(p.last)]){
          if(z>y*unit)hit=!hit;
          if(z>y*unit&&z<(y+1)*unit&&!crossings.delete(z))crossings.add(z);
        }
      }
      natural(out,ids.length*2+Number(hit));
      let before=0;
      for(const id of ids){natural(out,id-before);before=id;}
      if(!river){
        natural(out,crossings.size);
        let at=y*unit;
        for(const z of [...crossings].sort((a,b)=>a-b)){
          natural(out,2*(z-at));at=z;
        }
      }
    }
    rows.push(Buffer.from(out).toString('base64'));
  }
  return {source:data.sha256,records:Buffer.concat(records).toString('base64'),rows,repair:[...repair]};
}

function checkpoints(){
  const raw=Buffer.from(planet.gamma,'base64');
  let word=0,bits=0,offset=0;
  const {width,height}=planet;
  const columns=new Int16Array(width),stride=48,rows=[];
  for(let y=0;y<height;y++) {
    if(y%stride===0){
      const history=[];
      let last=0;
      for(const q of columns){
        const d=q-last;natural(history,(d<<1)^(d>>31));last=q;
      }
      rows.push([offset*8-bits,Buffer.from(history).toString('base64')]);
    }
    let delta=0;
    for(let x=0;x<width;x++){
      while(bits<24){word=(word<<8)|raw[offset++];bits+=8;}
      const prefix=Math.clz32(word<<(32-bits));
      if(prefix>11)throw Error('Code gamma invalide');
      bits-=2*prefix+1;
      const code=(word>>>bits)&((2<<prefix)-1);
      delta+=(code&1?1:-1)*(code>>>1);
      columns[x]+=delta;
    }
  }
  return {source:planet.sourceSha256,stride,rows};
}

// The dry, sub-zero correction is extremely sparse. A degree bitmap
// rejects empty requests before any elevation deltas are touched.
function depressionRows(){
  const raw=Buffer.from(lows.data,'base64');
  let at=0,offset=0;
  function read(){
    let n=0,s=0;
    for(;;){
      const b=raw[offset++];n|=(b&127)<<s;
      if(!(b&128))return n;
      s+=7;
    }
  }
  const rows=Array.from({length:180},()=>[]),mask=Buffer.alloc(8100);
  for(let i=0;i<lows.posts;i++){
    const first=offset,base=at;
    at+=read();read();
    const col=at%21600,row=Math.floor(at/21600);
    for(let b=Math.max(0,Math.floor((row-1)/60));b<=Math.min(179,Math.floor((row+1)/60));b++){
      const window=rows[b];
      if(!window.length)window.push(first,base,0,0);
      window[2]=offset;window[3]++;
      for(let j=Math.floor((col-1)/60);j<=Math.floor((col+1)/60);j++){
        const cell=b*360+(j+360)%360;
        mask[cell>>3]|=1<<(cell&7);
      }
    }
  }
  if(offset!==raw.length)throw Error('Correction incomplète');
  return {source:lows.sha256,rows,mask:mask.toString('base64')};
}

write('basinDirectory',depressionRows());

const lakes=createWaterIndex(water.lakes).polygons.map(p=>[p.level,...p.bbox]);
write('waterDirectory',{lakes});
write('coastDirectory',jumpList(coast,false));
write('riverDirectory',jumpList(rivers,true));
write('elevationDirectory',checkpoints());
