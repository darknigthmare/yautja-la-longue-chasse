import assert from 'node:assert/strict';
import test from 'node:test';
import {tangent} from '../app/game/spee/planetGrid.ts';
import type {Survey} from '../app/game/spee/planetObstacles.ts';
import {stationYards} from '../app/game/spee/stationYards.ts';
import {shedGeometry} from '../app/game/spee/ShedView.ts';
import {vaults} from '../app/game/spee/trainSheds.ts';

const yard=(home:{lat:number;lon:number},rails:number[],halls:[number,number,number,number,number][],bend=0)=>{
  const chart=tangent(home.lat,home.lon),at=(x:number,z:number)=>{const {lon,lat}=chart.foot(x,z);return [lon,lat] as [number,number];};
  const s={id:'gare',name:'gare',date:'',bounds:[...at(-400,400),...at(400,-400)],origin:[home.lon,home.lat],parks:[],water:[],trees:[],squares:[],
    roads:rails.map((z,i)=>({id:'voie/'+i,line:[at(-300,z),at(0,z+bend),at(300,z)],width:3,kind:'rail'})),
    buildings:halls.map(([a,b,c,d,height],i)=>({id:'halle/'+i,ring:[at(a,d),at(b,d),at(b,c),at(a,c)],height}))} as unknown as Survey;
  for(const step=stationYards(s);!step.next().done;);
  return s;
};
const lyon={lat:45.76,lon:4.86};

test('une longue halle d’Europe reçoit des nefs voûtées de verre dans l’axe des voies',()=>{
  const [one]=yard(lyon,[0,6],[[-90,90,-14,20,9]]).buildings;
  assert.equal(one.shed?.spans,1);assert.ok(Math.abs(Math.sin(one.shed!.axis))<.01);
  assert.ok(one.height>18&&one.height<22,'une hauteur non relevée suit la portée');
  assert.equal(yard(lyon,[0,6],[[-90,90,-14,20,24]]).buildings[0].height,24,'une hauteur relevée est gardée');
  const wide=yard(lyon,[-50,0,50],[[-90,90,-60,60,9]]),posts=wide.buildings.slice(1);
  assert.equal(wide.buildings[0].shed?.spans,3);assert.ok(posts.some(p=>Math.abs((p.ring[0][1]-lyon.lat)*111320-20)<1),'des colonnes entre deux nefs');
});

test('une halle courte, courbe ou d’un autre pays garde son toit plat',()=>{
  assert.ok(!yard(lyon,[0],[[-15,15,-14,20,9]]).buildings[0].shed);
  assert.ok(!yard(lyon,[0],[[-90,90,-60,60,9]],160).buildings[0].shed);
  const abroad=yard({lat:24.3,lon:9.5},[0],[[-90,90,-14,20,18]]).buildings[0];assert.ok(!abroad.shed&&abroad.minHeight!>6);
});

test('la voûte dessinée, celle qui porte et son contour coïncident',()=>{
  const ring=[{x:-90,z:20},{x:90,z:20},{x:90,z:-14},{x:-90,z:-14}],shed={axis:0,spans:1,foot:6.4,glass:.5,iron:'#5f6f73',clad:'#6c7074'};
  const v=vaults(ring,shed,20);
  assert.ok(Math.abs(v.at(0,3).height-13.6)<1e-6);assert.equal(v.at(0,20).height,0);assert.ok(v.at(0,-10).grade>v.at(0,2).grade);
  const bump=[{x:-90,z:20},{x:-20,z:20},{x:-20,z:25},{x:0,z:25},{x:0,z:20},{x:90,z:20},{x:90,z:-14},{x:-90,z:-14}];
  assert.ok(Math.abs(vaults(bump,shed,20).nave-34)<.6,'une avancée de vingt mètres n’élargit pas la nef');
  const house={ring,shed,height:20,roof:120},draw=(seams?:number[])=>shedGeometry({buildings:[{record:{shed}}]} as never,{building:()=>({...house,shed:{...shed,seams}})} as never,2);
  const {iron,glass}=draw(),p=glass!.attributes.position,pane=glass!.attributes.pane;let roof=0;
  for(let i=0;i<p.count;i++)if(pane.getX(i)===2){roof++;assert.ok(Math.abs(p.getY(i)-106.4-v.at(p.getX(i),p.getZ(i)).height)<.02);}
  assert.ok(roof>30);assert.ok([...iron!.attributes.position.array].every(Number.isFinite));
  const screens=(g:typeof glass)=>Array.from({length:g!.attributes.pane.count},(_,i)=>g!.attributes.pane.getX(i)).filter(k=>k===3).length;
  assert.equal(screens(draw([1]).glass)*2,screens(glass),'aucun pignon à la couture de deux tuiles');
});
