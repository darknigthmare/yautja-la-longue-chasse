import assert from 'node:assert/strict';
import test from 'node:test';
import {geometrySteps} from '../app/game/spee/cityArchitecture.ts';
import {monuments,raiseMonuments} from '../app/game/spee/monumentPlaces.ts';
import {monumentModel} from '../app/game/spee/monumentModels.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import type {Survey} from '../app/game/spee/streamedRegions.ts';

const place=(id:string)=>monuments.find(m=>m.id===id)!;
const square=(lat:number,lon:number,half:number)=>{const y=half/111320,x=y/Math.cos(lat*Math.PI/180);return [[lon-x,lat-y],[lon+x,lat-y],[lon+x,lat+y],[lon-x,lat+y]] as [number,number][];};
const survey=(id:string,...houses:[number,number,number][])=>{
  const {lat,lon}=place(id),kx=111320*Math.cos(lat*Math.PI/180);
  return {bounds:[lon-.01,lat-.01,lon+.01,lat+.01],roads:[],parks:[],water:[],trees:[],buildings:houses.map(([east,north,height],i)=>({id:'maison/'+i,height,ring:square(lat+north/111320,lon+east/kx,5)}))} as unknown as Survey;
};

test('chaque monument a sa taille réelle, de près comme de loin',()=>{
  // Height, then width and depth where published (metres).
  const sizes:Record<string,[number,number?,number?]>={eiffel:[330,125.2],obelisk:[33.37],arch:[49.54],louvre:[21.6],bigBen:[96.3],kheops:[138.5],khafre:[136.4],menkaure:[61,102.2,104.6],sphinx:[20],tokyo:[333],taj:[73],brandenburg:[26],liberty:[92.99],colosseum:[48,189,156]};
  for(const {id,height} of monuments)for(const fine of [true,false]){
    const g=monumentModel(id,fine),b=g.boundingBox!,p=g.getAttribute('position'),n=g.getAttribute('normal');
    for(let i=0;i<p.array.length;i++)assert.ok(Number.isFinite(p.array[i])&&Number.isFinite(n.array[i]),id);
    const size=sizes[id];
    if(size){assert.ok(Math.abs(b.max.y-size[0])<1,`${id} : ${b.max.y} m de haut`);if(size[1])assert.ok(Math.abs(b.max.x-b.min.x-size[1])<5,`${id} : ${b.max.x-b.min.x} m de large`);if(size[2]&&id==='menkaure')assert.ok(Math.abs(b.max.z-b.min.z-size[2])<2);}
    if(id!=='eye')assert.ok(b.max.y>height*.97&&b.max.y<height*1.03,id);
    assert.ok(p.count/3<(fine?60_000:26_000),`${id} : ${p.count/3} triangles`);g.dispose();
  }
});

test('un monument remplace ses murs relevés et garde des volumes solides, jamais dessinés',()=>{
  const s=survey('eiffel',[0,0,300],[50,-40,57],[200,0,20]);raiseMonuments(s);
  assert.deepEqual(s.buildings.filter(b=>!b.hidden).map(b=>b.id),['maison/2'],'la maison voisine reste, les morceaux de la tour partent');
  const solid=s.buildings.filter(b=>b.hidden);assert.equal(solid.length,place('eiffel').solid.length);assert.ok(solid.every(b=>b.closed));
  const house={...solid[0],ring:[{x:0,z:0},{x:5,z:0},{x:5,z:5},{x:0,z:5}],holes:[],base:0,roof:9} as never;
  const steps=geometrySteps({id:'x',streamed:true,lat:48,lon:2} as never,[house],'all');let last=steps.next();while(!last.done)last=steps.next();
  assert.equal((last.value as {getAttribute?:(n:string)=>{count:number}}|undefined)?.getAttribute?.('position')?.count??0,0);
});

test('les volumes solides suivent l’orientation du monument',()=>{
  // The Sphinx looks east: its paws reach further that way than its back.
  const s=survey('sphinx');raiseMonuments(s);
  const {lat,lon}=place('sphinx'),kx=111320*Math.cos(lat*Math.PI/180),mine=s.buildings.filter(b=>String(b.id).startsWith('monument/sphinx')),east=mine.flatMap(b=>b.ring.map(p=>(p[0]-lon)*kx)),north=mine.flatMap(b=>b.ring.map(p=>(p[1]-lat)*111320));
  assert.ok(Math.abs(Math.max(...east)-37)<1&&Math.abs(Math.min(...east)+36)<1);assert.ok(Math.max(...north)<9&&Math.min(...north)>-9);
  // Those of the great pyramid narrow as they rise.
  const k=survey('kheops');raiseMonuments(k);const width=k.buildings.filter(b=>String(b.id).startsWith('monument/kheops')).map(b=>Math.abs(b.ring[1][0]-b.ring[0][0]));
  assert.ok(width.every((w,i)=>!i||w<width[i-1]));
});

test('les tombes de Gizeh restent de la pierre, sans vitrines',()=>{
  const s=survey('khafre',[300,60,12]);raiseMonuments(s);const tomb=s.buildings.find(b=>b.id==='maison/0')!;
  assert.ok(tomb.ruin&&tomb.closed&&tomb.height<=6);
});

test('un relevé qui coupe un monument ne le garde pas en double',()=>{
  const {lat,lon}=place('taj'),s=survey('taj',[-40,0,30]);s.bounds=[lon-.01,lat-.01,lon-.0002,lat+.01] as never;raiseMonuments(s);
  assert.equal(s.buildings.length,0,'les volumes appartiennent au relevé qui tient le centre');
});

test('le sommet du Corcovado porte la statue',()=>{
  const {lat,lon}=place('redeemer'),top=surfaceHeight(lat,lon);
  assert.ok(top<=704.1);assert.ok(top>=surfaceHeight(lat,lon-.0016));
});
