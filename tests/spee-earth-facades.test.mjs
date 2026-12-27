import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../app/game/spee/data/earthFacades.json' with {type:'json'};
import {craftOf,geometrySteps,quarterOf} from '../app/game/spee/cityArchitecture.ts';
import {facadeCell,facadeColumns,facadeRows,manners,paintFacades} from '../app/game/spee/facadePaint.ts';
import {estimateHeights} from '../app/game/spee/storeys.ts';

const run=job=>{for(;;){const s=job.next();if(s.done)return s.value;}};
const crafts=(lat,lon,levels=5,material)=>{const q=quarterOf(lat,lon),n={};for(let i=0;i<4000;i++){const c=craftOf(q,Math.imul(i+1,2654435761)>>>0,levels,material)??'region';n[c]=(n[c]??0)+1/4000;}return n;};

test('every manner of building is painted, fits the sheet and has its limits',()=>{
  assert.ok(manners.length<=facadeRows/4*2);
  for(const [name,[low,high]] of Object.entries(data.limits)){assert.ok(manners.includes(name),name);assert.ok(low<high);assert.ok(data.bays[name]>=1.8);}
  // The shader counts them from 8, in the order of the sheet.
  assert.deepEqual(manners.slice(4,12),Object.keys(data.limits).sort((a,b)=>manners.indexOf(a)-manners.indexOf(b)));
  for(const p of data.places){
    assert.ok(Object.values(p.styles).reduce((a,b)=>a+b,0)<=1,p.name);
    assert.ok(p.storeys[0]>=1&&p.storeys[1]>p.storeys[0],p.name);assert.ok(p.box[0]<p.box[2]&&p.box[1]<p.box[3],p.name);
  }
});

test('a town is built in its own manner',()=>{
  assert.ok(crafts(48.87,2.33).haussmann>.65);
  assert.ok(crafts(52.37,4.89,4).canal>.55);
  assert.ok(crafts(40.727,-73.986).tenement>.65);
  assert.ok(crafts(55.65,37.53,9).panel>.5);
  assert.ok(crafts(35.69,139.7).tiled>.6);
  assert.ok(crafts(31.63,-7.98,2).medina>.5);
  assert.equal(crafts(48.87,2.33,2).haussmann,undefined,'no stone block of two floors');
  assert.deepEqual(Object.keys(crafts(48.87,2.33,5,'glass')),['region'],'a surveyed material wins');
  assert.equal(quarterOf(0,-150),undefined);
});

test('the sheet keeps glass, painted wood and masonry apart',()=>{
  const {width,height,paint,light,lightWidth,lightHeight}=run(paintFacades(.5));
  assert.deepEqual([width,height],[facadeColumns*facadeCell/2,facadeRows*facadeCell/2]);
  assert.equal(light.length,lightWidth*lightHeight*4);
  for(let f=0;f<manners.length;f++){
    let wall=0,wood=0,glass=0;
    for(let y=0;y<facadeCell;y++)for(let x=0;x<facadeCell*4;x++){
      const a=paint[(((Math.floor(f/2)*4*facadeCell/2)+y)*width+f%2*facadeCell*4+x)*4+3];
      if(a<16)wall++;else if(a<160)wood++;else glass++;
    }
    assert.ok(glass>800&&wood>200,manners[f]);if(!['office','shops'].includes(manners[f]))assert.ok(wall>glass,manners[f]);
  }
});

test('a stone block of Paris wears its zinc floor, and a church never does',()=>{
  const block=i=>({id:'b'+i,ring:[{x:0,z:0},{x:20,z:0},{x:20,z:12},{x:0,z:12}],holes:[],roof:20,base:0,height:20});
  const town={id:'t',streamed:true,lat:48.87,lon:2.33};let crowns=0,shops=0;
  for(let i=0;i<60;i++){
    const g=run(geometrySteps(town,[block(i)],'shell')),d=g.attributes.district.array,p=g.attributes.position;
    if(d.includes(16)){crowns++;assert.ok([...d].every((k,j)=>k!==16||p.getY(j)>16));}
    if([...d].some(k=>k>=32&&k<48))shops++;
    assert.ok(!run(geometrySteps(town,[{...block(i),sacred:true}],'shell')).attributes.district.array.includes(16));
  }
  assert.ok(crowns>30&&crowns<60);assert.ok(shops>25&&shops<60);
});

test('unmeasured houses rise with the density of their quarter, always to the same height',()=>{
  const town=(step,known=0)=>{
    const buildings=[];
    for(let i=0;i<60;i++)for(let j=0;j<60;j++){const x=105.84+i*step,y=21.03+j*step;buildings.push({id:'h'+i+'-'+j,height:(i*60+j)%100<known?12:5,ring:[[x,y],[x+.00009,y],[x+.00009,y+.00009],[x,y+.00009]]});}
    return {bounds:[105.84,21.03,105.862,21.051],buildings};
  };
  const mean=s=>{run(estimateHeights(s));return s.buildings.reduce((a,b)=>a+b.height,0)/s.buildings.length;};
  const loose=mean(town(.00036)),tight=mean(town(.00012));
  assert.ok(loose<8.2&&tight>12&&tight<19,loose+' '+tight);
  assert.equal(mean(town(.00012)),tight);
  const careful=town(.00012,50);run(estimateHeights(careful));
  assert.ok(careful.buildings.some(b=>b.height===5),'the annexes of a measured quarter stay low');
});
