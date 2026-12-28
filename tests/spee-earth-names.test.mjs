import test from 'node:test';
import assert from 'node:assert/strict';
import {marksAhead,namesAt,placeName} from '../app/game/spee/planetNames.ts';
import {streamedRegions} from '../app/game/spee/planetObstacles.ts';

const lat=10,lon=20,m=1/111320,region=extra=>({id:'mvt-names',name:'OSM · 14/1/1',date:'',bounds:[lon-.05,lat-.05,lon+.05,lat+.05],origin:[lon,lat],buildings:[],parks:[],water:[],roads:[],trees:[],...extra});
const at=(east,north)=>({lon:lon+east*m/Math.cos(lat*Math.PI/180),lat:lat+north*m});
const place=(kind,name,east,north,fame=5)=>({kind,name,fame,...at(east,north)});
const within=(data,run)=>{streamedRegions.set('names',data);try{run();}finally{streamedRegions.delete('names');}};

test('the street underfoot, the quarter and the town are read from the tiles',()=>within(region({
  places:[place('city','Grande',6000,0),place('village','Hameau',2300,0),place('quarter','Port',400,100),place('quarter','Loin',1400,0),place('landmark','Musée',10,10)],
  streets:[{name:'Rue Haute',line:[[at(-80,8).lon,at(0,8).lat],[at(80,8).lon,at(0,8).lat]]},{name:'Rue Basse',line:[[at(-80,-15).lon,at(0,-15).lat],[at(80,-15).lon,at(0,-15).lat]]}],
}),()=>{
  assert.deepEqual(namesAt(lat,lon,true),{town:'Grande',quarter:'Port',street:'Rue Haute'});
  assert.equal(namesAt(lat,lon,false).street,undefined,'no street name from the air');
  assert.equal(namesAt(at(0,-50).lat,lon,true).street,undefined,'nor away from the streets');
  assert.equal(placeName(lat,lon),'Port');
}));

test('a tile without names gives no technical address',()=>within(region(),()=>{assert.equal(placeName(lat,lon),null);assert.deepEqual(marksAhead(lat,lon,0,2),[]);}));

test('the heading band shows the famous places ahead, on their side, without overlap',()=>within(region({places:[
  place('landmark','Palais',300,900,60),place('landmark','Chapelle voisine du palais',310,900,3),place('landmark','Tour',-400,900,30),
  place('landmark','Derrière',0,-300,60),place('landmark','Petite église',0,1200,2),place('peak','Mont',0,8000,10),place('city','Ici',0,3000,90)]}),()=>{
  const marks=marksAhead(lat,lon,0,2),names=marks.map(x=>x.name);
  assert.deepEqual(names,['Tour','Mont','Palais']);
  assert.ok(marks[0].offset<0&&Math.abs(marks[1].offset)<.01&&marks[2].offset>0);
  assert.ok(Math.abs(marks[2].distance-Math.hypot(300,900))<1);
  assert.deepEqual(marksAhead(lat,lon,Math.PI,2).map(x=>x.name),['Derrière']);
  assert.deepEqual(marksAhead(lat,lon,2*Math.PI,2).map(x=>x.name),names,'a full turn changes nothing');
}));
