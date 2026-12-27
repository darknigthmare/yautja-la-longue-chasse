import assert from 'node:assert/strict';
import test from 'node:test';
import {PlanetCity} from '../app/game/spee/PlanetCity.ts';
import {START_JD} from '../app/game/spee/physics.ts';
import {newFlight,stepFlight,flightAction,flightFrame,isPlanetFlight} from '../app/game/spee/planetFlight.ts';
import {inverseGeo} from '../app/game/spee/planetGeodesy.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import {cityPaving,platformHeight,type Survey} from '../app/game/spee/planetObstacles.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {footing} from '../app/game/spee/planetWalk.ts';
import {stationYards} from '../app/game/spee/stationYards.ts';
import {streamedRegions} from '../app/game/spee/streamedRegions.ts';

// Flat open ground, x east and z south of it (metres).
const home={lat:24.3,lon:9.5},chart=tangent(home.lat,home.lon);
const at=(x:number,z:number)=>{const {lon,lat}=chart.foot(x,z);return [lon,lat] as [number,number];};
const box=(x0:number,x1:number,z0:number,z1:number)=>[at(x0,z1),at(x1,z1),at(x1,z0),at(x0,z0)];
type Extra={rails?:number[];squares?:[number,number,number,number][];houses?:[number,number,number,number,number][]};
const yard=({rails=[],squares=[],houses=[]}:Extra)=>{
  const s={id:'gare',name:'gare',date:'',bounds:[...at(-400,400),...at(400,-400)],origin:[home.lon,home.lat],parks:[],water:[],trees:[],
    roads:rails.map((z,i)=>({id:'voie/'+i,line:[at(-300,z),at(300,z)],width:3,kind:'rail'})),
    squares:squares.map(b=>({kind:'platform',ring:box(...b)})),
    buildings:houses.map(([a,b,c,d,height],i)=>({id:'maison/'+i,ring:box(a,b,c,d),height,levels:2}))} as unknown as Survey;
  for(const step=stationYards(s);!step.next().done;);
  return s;
};

test('seul un quai au bord d’une voie est haut : celui d’un autobus reste du trottoir',()=>{
  const s=yard({rails:[0],squares:[[-80,80,3,9],[-10,10,60,63]]});
  assert.deepEqual(s.squares!.map(a=>a.kind),['platform','square']);
  assert.deepEqual(yard({squares:[[-80,80,3,9]]}).squares!.map(a=>a.kind),['square'],'sans rail, pas de quai');
});

test('l’abri d’un quai est un toit sur poteaux, le bâtiment voisin reste une maison',()=>{
  const s=yard({rails:[0],squares:[[-80,80,3,9]],houses:[[-60,60,4,8,3.5],[-30,30,20,34,12],[-3,3,4,7,3]]});
  const [roof,house,kiosk]=s.buildings;
  assert.ok(roof.ruin&&roof.minHeight!>3.5&&roof.height>roof.minHeight!);
  assert.ok(!house.minHeight&&!house.ruin);assert.ok(!kiosk.minHeight,'un kiosque posé sur le quai garde ses murs');
  const posts=s.buildings.slice(3);assert.ok(posts.length>=10&&posts.every(p=>p.height===roof.minHeight));
  // They stand along the middle of the roof.
  const middle=(at(0,6))[1];assert.ok(posts.every(p=>Math.abs((p.ring[0][1]+p.ring[2][1])/2-middle)*111320<.6));
});

test('les trains passent sous une halle, sans poteau sur la voie',()=>{
  const s=yard({rails:[0,6],houses:[[-90,90,-14,20,18],[-90,90,40,60,18]]}),[hall,other]=s.buildings,posts=s.buildings.slice(2);
  assert.ok(hall.minHeight!>=6&&hall.height===18);assert.ok(!other.minHeight);assert.ok(posts.length>10);
  for(const p of posts){const z=-(p.ring[0][1]-home.lat)*111320;assert.ok(Math.abs(z)>2.7&&Math.abs(z-6)>2.7,`poteau à ${z.toFixed(1)} m`);}
});

test('le chasseur monte sur le quai, y marche et en redescend',t=>{
  const s=yard({rails:[30],squares:[[-20,20,10,28]]});assert.equal(s.squares![0].kind,'platform');
  streamedRegions.set('gare',s);t.after(()=>streamedRegions.delete('gare'));
  const point=(z:number)=>({lat:at(0,z)[1],lon:at(0,z)[0]}),ground=(z:number)=>surfaceHeight(point(z).lat,point(z).lon);
  const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,sprint:false};
  const f=newFlight({...home,altitude:surfaceHeight(home.lat,home.lon)},START_JD,surfaceHeight(home.lat,home.lon)+3);flightAction(f,'interact');
  for(let i=0;i<100&&!f.onFoot;i++)stepFlight(f,idle,.05);
  assert.ok(f.onFoot);
  let high=false;
  for(let i=0;i<900&&inverseGeo(home,f).metres<18;i++){stepFlight(f,{...idle,forward:1},.05);high||=f.deck==='quay';}
  assert.ok(high&&f.deck==='quay','sur le quai');assert.ok(Math.abs(f.altitude-surfaceHeight(f.lat,f.lon)-platformHeight)<.06);assert.ok(isPlanetFlight(f));
  for(let i=0;i<900&&f.deck==='quay';i++)stepFlight(f,{...idle,forward:-1},.05);
  assert.equal(f.deck,undefined,'redescendu');
  assert.ok(footing(point(15),ground(15)+platformHeight,.1,true));
  assert.ok(cityPaving(point(15).lat,point(15).lon)&&!cityPaving(point(5).lat,point(5).lon));
});

test('une place se dessine sur le relief, un quai au-dessus, tournés vers le ciel',t=>{
  const s=yard({rails:[-30],squares:[[-20,20,-28,-10]]});s.squares!.push({kind:'square',ring:box(-40,40,10,60),holes:[box(-10,10,20,40)]});
  streamedRegions.set('gare',s);const city=new PlanetCity();t.after(()=>{city.dispose();streamedRegions.delete('gare');});
  const f=newFlight({...home,altitude:surfaceHeight(home.lat,home.lon)},START_JD,surfaceHeight(home.lat,home.lon)+3);
  for(let i=0;i<900;i++){city.update(flightFrame(f,1/60));if(!city.stats.queued)break;}
  let paved=0,up=0,hole=0,above=0;
  city.root.traverse(o=>{
    if(o.name!=='OSM · voirie')return;const g=(o as unknown as {geometry:import('three').BufferGeometry}).geometry,p=g.getAttribute('position'),n=g.getAttribute('normal'),span=g.getAttribute('span');
    for(let i=0;i<p.count;i++)if(span.getX(i)===-1){
      paved++;assert.ok(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))>.9,'une face a sa lumière');if(n.getY(i)>.9)up++;
      const x=p.getX(i),z=p.getZ(i),h=p.getY(i)-chart.project(x,z).y;if(Math.abs(x)<9.5&&z>20.5&&z<39.5)hole++;if(h>platformHeight)above++;
    }
  });
  assert.ok(paved>400&&up>paved*.6);assert.equal(hole,0,'le bassin au milieu reste ouvert');assert.ok(above>40);
});
